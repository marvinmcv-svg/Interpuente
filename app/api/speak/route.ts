import { NextResponse, type NextRequest } from "next/server";
import { withUser } from "@/db";
import { aiErrorCode, aiErrorStatus } from "@/lib/ai/errors";
import { runAiJob } from "@/lib/ai/jobs";
import { getSpeaker } from "@/lib/ai/speak";
import { getSessionUser } from "@/lib/auth";
import { resolveItem } from "@/lib/drills/items";

/**
 * GET /api/speak?item=<key> — audio for a practice item (text-to-speech).
 * The server resolves the text from the key, so the browser cannot ask for
 * arbitrary text. Responses are cached privately by the browser.
 */
export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const key = req.nextUrl.searchParams.get("item") ?? "";
  const item = await withUser(user.id, (tx) => resolveItem(tx, key));
  if (!item) return NextResponse.json({ error: "not_found" }, { status: 404 });
  try {
    const speaker = getSpeaker();
    const audio = await runAiJob(user.id, "speak", speaker.paid, async () => {
      const r = await speaker.synthesize({ text: item.source, language: item.sourceLang });
      return { value: r, costUsd: r.costUsd };
    });
    return new NextResponse(Buffer.from(audio.audio), {
      headers: {
        "Content-Type": audio.mimeType,
        "Cache-Control": "private, max-age=86400",
      },
    });
  } catch (err) {
    const code = aiErrorCode(err);
    if (code === "ai_failed") console.error("speak failed", err);
    return NextResponse.json({ error: code }, { status: aiErrorStatus(code) });
  }
}
