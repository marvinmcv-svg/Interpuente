import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { withUser } from "@/db";
import type { DrillError } from "@/db/schema";
import { aiErrorCode, aiErrorStatus } from "@/lib/ai/errors";
import { runAiJob } from "@/lib/ai/jobs";
import { getNotesReviewer, type NotesImage } from "@/lib/ai/review-notes";
import { getSessionUser } from "@/lib/auth";
import { resolveItem } from "@/lib/drills/items";
import { recordAttempt } from "@/lib/progress";
import { imageType, uploadOwnFile } from "@/lib/storage";

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

/**
 * POST /api/notes/review (multipart): images (1–4), item, source ("photo" | "pad").
 * Checks the notes against what was said: numbers, negations and links.
 * Photos of paper notes are kept in the user's private notes folder.
 */
export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const form = await req.formData().catch(() => null);
  const key = String(form?.get("item") ?? "");
  const source = String(form?.get("source") ?? "");
  const files = (form?.getAll("images") ?? []).filter((f): f is File => f instanceof Blob);
  if (!form || (source !== "photo" && source !== "pad") || files.length < 1 || files.length > 4) {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  const images: NotesImage[] = [];
  for (const f of files) {
    const type = imageType(f.type);
    if (!type || f.size > MAX_IMAGE_BYTES) return NextResponse.json({ error: "bad_image" }, { status: 400 });
    images.push({ data: new Uint8Array(await f.arrayBuffer()), mimeType: type.mime });
  }
  const item = await withUser(user.id, (tx) => resolveItem(tx, key));
  if (!item) return NextResponse.json({ error: "not_found" }, { status: 404 });

  try {
    if (source === "photo") {
      const type = imageType(files[0]!.type)!;
      await uploadOwnFile("notes", user.id, `photo-${randomUUID()}.${type.ext}`, images[0]!.data, type.mime);
    }
    const reviewer = getNotesReviewer();
    const review = await runAiJob(user.id, "review_notes", reviewer.paid, async () => {
      const r = await reviewer.review({ images, transcript: item.source, language: item.sourceLang });
      return { value: r, costUsd: r.costUsd };
    });
    const captured = review.flags.filter((f) => f.status === "captured").length;
    const score = review.flags.length ? Math.round((100 * captured) / review.flags.length) : null;
    const errors: DrillError[] = review.flags
      .filter((f) => f.status !== "captured")
      .map((f) => ({ type: "omission", category: f.category, source_span: f.source_span, learner_span: "", note: f.note }));
    const attempt = await withUser(user.id, (tx) =>
      recordAttempt(tx, user.id, {
        drillType: source === "photo" ? "photo-review" : "notes-check",
        itemKey: item.key,
        scenarioId: item.scenarioId,
        sourceText: item.source,
        sourceLang: item.sourceLang,
        errors,
        score,
      }),
    );
    return NextResponse.json({ attemptId: attempt.id, xp: attempt.xp, score, flags: review.flags, summary: review.summary });
  } catch (err) {
    const code = aiErrorCode(err);
    if (code === "ai_failed") console.error("notes review failed", err);
    return NextResponse.json({ error: code }, { status: aiErrorStatus(code) });
  }
}
