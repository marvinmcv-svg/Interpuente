import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { withUser } from "@/db";
import { notePads } from "@/db/schema";
import { aiErrorCode, aiErrorStatus } from "@/lib/ai/errors";
import { runAiJob } from "@/lib/ai/jobs";
import { getScorer } from "@/lib/ai/score";
import { getTranscriber } from "@/lib/ai/transcribe";
import { getSessionUser } from "@/lib/auth";
import { drillById, isDrillUnlocked } from "@/lib/drills/catalog";
import { resolveItem } from "@/lib/drills/items";
import { PadSchema } from "@/lib/notes/pad-schema";
import { feedWeakSpots, recordAttempt, termsInText, unlockedLevel } from "@/lib/progress";
import { audioType, ownFileUrl, uploadOwnFile } from "@/lib/storage";

/** Spoken drills: which item keys each accepts and whether it is scored as interpreting or repeating. */
const SPEECH_DRILLS: Record<string, { items: RegExp; modes: ("interpret" | "repeat")[] }> = {
  shadowing: { items: /^example:/, modes: ["repeat"] },
  "memory-span": { items: /^content:memory-span:/, modes: ["repeat", "interpret"] },
  "sight-translation": { items: /^scenario:[^:]+:all$/, modes: ["interpret"] },
  "record-replay": { items: /^scenario:[^:]+:\d+$/, modes: ["interpret"] },
  "read-back": { items: /^(content:growing:|scenario:[^:]+:\d+$)/, modes: ["interpret"] },
  "growing-segments": { items: /^content:growing:/, modes: ["interpret"] },
  "notes-vs-memory-memory": { items: /^content:growing:/, modes: ["interpret"] },
  "notes-vs-memory-notes": { items: /^content:growing:/, modes: ["interpret"] },
  // Oral mock exam: consecutive lines and whole sight-translation forms.
  "oral-mock": { items: /^scenario:[^:]+:\d+$/, modes: ["interpret"] },
  "oral-mock-sight": { items: /^scenario:[^:]+:all$/, modes: ["interpret"] },
};

const MAX_AUDIO_BYTES = 10 * 1024 * 1024;

/**
 * POST /api/attempts (multipart): audio, drill, item, mode, optional pad (JSON).
 * Stores the recording, transcribes it, scores it against the reference,
 * saves the attempt (and pad), feeds weak spots to the flashcard queue.
 */
export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const form = await req.formData().catch(() => null);
  const audio = form?.get("audio");
  const drill = String(form?.get("drill") ?? "");
  const key = String(form?.get("item") ?? "");
  const mode = String(form?.get("mode") ?? "interpret") as "interpret" | "repeat";
  const rule = SPEECH_DRILLS[drill];
  if (!form || !(audio instanceof Blob) || !rule || !rule.items.test(key) || !rule.modes.includes(mode)) {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  const def = drillById(drill);
  if (def && !isDrillUnlocked(def, unlockedLevel(user.profile))) {
    return NextResponse.json({ error: "locked" }, { status: 403 });
  }
  const type = audioType(audio.type || "audio/webm");
  if (!type || audio.size > MAX_AUDIO_BYTES) return NextResponse.json({ error: "bad_audio" }, { status: 400 });

  let pad = null;
  const rawPad = form.get("pad");
  if (typeof rawPad === "string" && rawPad) {
    const parsed = PadSchema.safeParse(JSON.parse(rawPad));
    if (!parsed.success) return NextResponse.json({ error: "bad_pad" }, { status: 400 });
    pad = parsed.data;
  }

  const item = await withUser(user.id, (tx) => resolveItem(tx, key));
  if (!item) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const bytes = new Uint8Array(await audio.arrayBuffer());
  try {
    const recordingPath = await uploadOwnFile("recordings", user.id, `${randomUUID()}.${type.ext}`, bytes, type.mime);
    const spokenLang = mode === "repeat" ? item.sourceLang : item.targetLang;
    const expected = mode === "repeat" ? item.source : item.reference;

    const transcriber = getTranscriber();
    const transcript = await runAiJob(user.id, "transcribe", transcriber.paid, async () => {
      const r = await transcriber.transcribe({
        audio: bytes,
        mimeType: type.mime,
        language: spokenLang,
        ...(transcriber.isMock ? { mockScript: expected } : {}),
      });
      return { value: r.text, costUsd: r.costUsd };
    });

    const scorer = getScorer();
    const result = await runAiJob(user.id, "score", scorer.paid, async () => {
      const r = await scorer.score({
        mode,
        source: item.source,
        sourceLang: item.sourceLang,
        reference: item.reference,
        targetLang: item.targetLang,
        transcript,
      });
      return { value: r, costUsd: r.costUsd };
    });

    const saved = await withUser(user.id, async (tx) => {
      const attempt = await recordAttempt(tx, user.id, {
        drillType: drill,
        itemKey: item.key,
        scenarioId: item.scenarioId,
        sourceText: item.source,
        referenceText: expected,
        sourceLang: item.sourceLang,
        targetLang: spokenLang,
        recordingPath,
        transcript,
        errors: result.errors,
        score: result.score,
      });
      let padId: string | null = null;
      if (pad) {
        const [row] = await tx
          .insert(notePads)
          .values({ userId: user.id, attemptId: attempt.id, ...pad, drillType: drill, itemKey: item.key })
          .returning({ id: notePads.id });
        padId = row!.id;
      }
      const weakTerms = await feedWeakSpots(tx, user.id, result.errors);
      const sourceTerms = await termsInText(tx, `${item.source}\n${item.reference}`);
      return { attempt, padId, weakTerms, sourceTerms };
    });

    return NextResponse.json({
      attemptId: saved.attempt.id,
      padId: saved.padId,
      xp: saved.attempt.xp,
      score: result.score,
      errors: result.errors,
      transcript,
      source: item.source,
      sourceLang: item.sourceLang,
      expected,
      expectedLang: spokenLang,
      recordingUrl: recordingPath && (await ownFileUrl("recordings", recordingPath)),
      weakTerms: saved.weakTerms,
      sourceTerms: saved.sourceTerms,
    });
  } catch (err) {
    const code = aiErrorCode(err);
    if (code === "ai_failed") console.error("attempt failed", err);
    return NextResponse.json({ error: code }, { status: aiErrorStatus(code) });
  }
}
