/**
 * Public interfaces supporting R2.1, R2.6.
 * @module app/platform/events/page
 */
import Link from "next/link";
import { CalendarDays, MapPin } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import EventSearch from "@/components/gatoraid/EventSearch";
import { loadHostNames } from "@/lib/map/page-data";
import {
  bannerFor,
  bannerStyle,
  orderedCategoryNames,
} from "@/lib/events/banner";
/**
 * Load published upcoming events and render Explore with error and empty states.
 * @function Page
 * @memberof module:app/platform/events/page
 * @static
 * @returns {Promise<React.ReactElement>} Rendered component tree.
 */
export default async function Page() {
  const db = await createClient();
  const {
    data: { user },
  } = await db.auth.getUser();

  // A signed-in host's own events are marked and hidden until they choose
  // "Show my events"; they manage them on Your events.
  const eventsQuery = db
    .from("events")
    .select("*, locations(building_name)")
    .eq("publication_status", "published")
    .eq("status", "active")
    .gte("end_date_time", new Date().toISOString())
    .order("start_date_time");

  // Category names are needed to pick each event's banner (its first category).
  const [{ data: events, error }, { data: categories }, popularity] =
    await Promise.all([
      eventsQuery,
      db.from("categories").select("id, name"),
      db.rpc("popular_events"),
    ]);
  const scores = new Map((popularity.data || []).map((row) => [row.event_id, Number(row.score)]));
  // Organizer names, so search can find events by who hosts them (R2.2).
  const hostNames = await loadHostNames(db, events ?? []);

  return (
    <>
      <div className="ga-heading">
        <div>
          <h1>Explore campus events</h1>
          <p className="ga-muted">
            Find your people. Try something new. Show up.
          </p>
        </div>
      </div>

      {error ? (
        <p role="alert">
          Could not load events. Please refresh.
        </p>
      ) : events?.length > 0 ? (
        // EventSearch handles filtering and renders the event cards.
        <EventSearch
          events={events.map((event) => ({ ...event, host_name: hostNames.get(event.host_id) ?? null, hosted_by_you: Boolean(user) && event.host_id === user.id, popularity_score: popularity.error ? null : (scores.get(event.id) ?? 0) }))}
          categories={categories ?? []}
          signedIn={Boolean(user)}
        />
      ) : (
        <div className="ga-empty ga-card">
          <CalendarDays size={40} />
          <h2>Campus possibilities, coming soon</h2>
          <p className="ga-muted">
            Published events will appear here. Hosts can start by creating a
            draft.
          </p>
          <Link className="ga-button" href="/host/events">
            Open organizer dashboard
          </Link>
        </div>
      )}
    </>
  );
}
