import { and, eq, sql } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { withUser } from "@/db";
import { liveSessions, type LiveLine } from "@/db/schema";
import { aiErrorCode, aiErrorStatus } from "@/lib/ai/errors";
import { runAiJob } from "@/lib/ai/jobs";
import { getCaptionTranscriber } from "@/lib/ai/stream-transcribe";
import { getTranslator } from "@/lib/ai/translate";
import { getSessionUser } from "@/lib/auth";
import { guessLanguage } from "@/lib/captions/highlight";
import { audioType } from "@/lib/storage";

const MAX_CHUNK_BYTES = 2 * 1024 * 1024;
const MAX_LINES = 600;

/**
 * POST /api/captions/chunk (multipart): session, seq, audio.
 * Transcribes one audio chunk, translates each segment into the other language,
 * appends the lines to the live session and returns them. The audio is not stored.
 */
export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const form = await req.formData().catch(() => null);
  const sessionId = z.string().uuid().safeParse(form?.get("session"));
  const seq = z.coerce.number().int().min(0).max(100_000).safeParse(form?.get("seq"));
  const audio = form?.get("audio");
  if (!sessionId.success || !seq.success || !(audio instanceof Blob)) {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  const type = audioType(audio.type || "audio/webm");
  if (!type || audio.size > MAX_CHUNK_BYTES) return NextResponse.json({ error: "bad_audio" }, { status: 400 });

  const [session] = await withUser(user.id, (tx) =>
    tx
      .select({ id: liveSessions.id, count: sql<number>`jsonb_array_length(${liveSessions.lines})` })
      .from(liveSessions)
      .where(and(eq(liveSessions.id, sessionId.data), eq(liveSessions.userId, user.id))),
  );
  if (!session) return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (Number(session.count) >= MAX_LINES) return NextResponse.json({ error: "session_full" }, { status: 409 });

  try {
    const stt = getCaptionTranscriber();
    const bytes = new Uint8Array(await audio.arrayBuffer());
    const heard = await runAiJob(user.id, "caption_transcribe", stt.paid, async () => {
      const r = await stt.transcribeChunk({ sessionId: sessionId.data, seq: seq.data, audio: bytes, mimeType: type.mime });
      return { value: r, costUsd: r.costUsd };
    });

    const translator = getTranslator();
    const lines: LiveLine[] = [];
    for (const segment of heard.segments) {
      const text = segment.text.trim();
      if (!text) continue;
      const language = segment.language ?? guessLanguage(text);
      const to = language === "en" ? "es" : "en";
      const { translation } = await runAiJob(user.id, "caption_translate", translator.paid, async () => {
        const r = await translator.translate({ text, from: language, to });
        return { value: r, costUsd: r.costUsd };
      });
      lines.push({ seq: seq.data, at: new Date().toISOString(), language, text, translation });
    }

    if (lines.length) {
      await withUser(user.id, (tx) =>
        tx
          .update(liveSessions)
          .set({ lines: sql`${liveSessions.lines} || ${JSON.stringify(lines)}::jsonb` })
          .where(and(eq(liveSessions.id, sessionId.data), eq(liveSessions.userId, user.id))),
      );
    }
    return NextResponse.json({ lines, index: Number(session.count) });
  } catch (err) {
    const code = aiErrorCode(err);
    if (code === "ai_failed") console.error("caption chunk failed", err);
    return NextResponse.json({ error: code }, { status: aiErrorStatus(code) });
  }
}
