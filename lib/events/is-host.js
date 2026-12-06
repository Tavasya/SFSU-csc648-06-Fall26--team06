import { pageContext } from "@/lib/events/page-data";
import { ownedEvent } from "@/lib/events/api";

export async function checkIsHost(eventId) {
  const { db, user } = await pageContext();
  if (!user) return false;

  try {
    await ownedEvent(db, user, eventId);
    return true;
  } catch {
    return false; // not found / not the owner / query error
  }
}