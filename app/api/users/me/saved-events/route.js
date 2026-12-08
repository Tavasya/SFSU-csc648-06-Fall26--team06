import { respond } from "@/lib/events/api";
import { studentContext, checked } from "@/lib/student/api";
import { loadHostNames } from "@/lib/map/page-data";
export const GET = respond(async (request) => {
  const { db, user } = await studentContext(request);
  const rows = checked(await db.from("saved_events").select("saved_at, events(*, locations(building_name))")
    .eq("user_id", user.id).order("saved_at", { ascending: false }));
  const categories = checked(await db.from("categories").select("id, name").order("name"));
  const events = rows.filter((row) => row.events).map((row) => ({ ...row.events, saved_at: row.saved_at }));
  // Organizer names, so search can find events by who hosts them (R2.2).
  const hostNames = await loadHostNames(db, events);
  return { events: events.map((event) => ({ ...event, host_name: hostNames.get(event.host_id) ?? null })), categories };
});
