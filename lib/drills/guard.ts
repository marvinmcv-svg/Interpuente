import "server-only";
import { redirect } from "next/navigation";
import { withUser } from "@/db";
import { requireUser } from "@/lib/auth";
import { listVisibleDecks, writableDecks } from "@/lib/decks";
import type { DeckOption } from "@/components/add-to-deck";
import { unlockedLevel } from "@/lib/progress";
import { drillById, isDrillUnlocked, type DrillId } from "./catalog";

/** For drill pages: the signed-in user, if the drill is unlocked for them. */
export async function requireDrill(id: DrillId) {
  const user = await requireUser();
  const def = drillById(id)!;
  if (!isDrillUnlocked(def, unlockedLevel(user.profile))) redirect(`/practice?locked=${id}`);
  return user;
}

/** Decks the user can add terms to (for "Add to deck" on results). */
export async function decksFor(userId: string, isAdmin: boolean): Promise<DeckOption[]> {
  const all = await withUser(userId, (tx) => listVisibleDecks(tx, userId));
  return writableDecks(all, userId, isAdmin).map((d) => ({ id: d.id, name: d.name, isPersonal: d.isPersonal }));
}
