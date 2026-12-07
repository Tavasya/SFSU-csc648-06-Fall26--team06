/*
 * app/(platform)/host/attendees/page.js  —  the /host/attendees route
 *
 * Who is attending the organizer's events, grouped by event (opened from the
 * RSVPs card on Your events). Only RSVPs marked attending are listed: the
 * host_event_attendees function never returns interested RSVPs or saves.
 * Names appear only for students who made their profile public; everyone
 * else is listed as a private attendee. Each name opens the per-event
 * attendee page, which shows their shared profile.
 */

import Link from "next/link";
import { ArrowLeft, Lock, Users } from "lucide-react";
import { pageContext } from "@/lib/events/page-data";
import Access from "@/components/gatoraid/Access";

export const metadata = { title: "Who's attending | GatorAid" };

const PACIFIC = "America/Los_Angeles";
const monthLabel = (value) => new Date(value).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: PACIFIC });
// [[month, events], ...] keeping the order the events are already in.
function byMonth(events) {
  const months = new Map();
  for (const event of events) {
    const month = monthLabel(event.start_date_time);
    months.set(month, [...(months.get(month) ?? []), event]);
  }
  return [...months];
}

const dateLabel = (value) =>
  new Date(value).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "America/Los_Angeles" });

export default async function Page() {
  const { db, user } = await pageContext();
  if (!user) return <Access user={user} />;

  const { data: rows, error } = await db
    .from("events")
    .select("id, title, start_date_time, end_date_time, status")
    .eq("host_id", user.id)
    .eq("publication_status", "published")
    .order("start_date_time", { ascending: false });
  const events = await Promise.all(
    (rows ?? []).map(async (event) => {
      const result = await db.rpc("host_event_attendees", { p_event: event.id });
      return { ...event, attendees: result.data ?? [], failed: Boolean(result.error) };
    }),
  );
  const now = new Date();
  // Upcoming events first (soonest at the top), then past events.
  const upcoming = events.filter((event) => new Date(event.end_date_time) >= now).reverse();
  const past = events.filter((event) => new Date(event.end_date_time) < now);
  const total = new Set(events.flatMap((event) => event.attendees.map((person) => person.user_id))).size;

  return (
    <>
      <div className="ga-heading">
        <div>
          <h1>Who&apos;s attending</h1>
          <p className="ga-muted">
            {total} {total === 1 ? "student has" : "students have"} RSVP&apos;d attending your published events.
          </p>
        </div>
        <Link className="ga-button secondary" href="/host/events">
          <ArrowLeft size={16} aria-hidden="true" /> Back to your events
        </Link>
      </div>

      <p className="ga-notice ga-attendee-privacy">
        <Lock size={16} aria-hidden="true" />
        Interests and saves stay private. Only attendance is shared with hosts. Students who RSVP&apos;d
        interested aren&apos;t listed, and names appear only when a student makes their profile public.
      </p>

      {error ? (
        <p role="alert" className="ga-notice">Could not load your events. Refresh to try again.</p>
      ) : events.length === 0 ? (
        <section className="ga-card ga-empty">
          <Users size={36} aria-hidden="true" />
          <h2>No published events yet</h2>
          <p className="ga-muted">Publish an event and the students attending it will show up here.</p>
          <Link className="ga-button" href="/host/events/new">Create an event</Link>
        </section>
      ) : (
        [["Upcoming", upcoming], ["Past", past]].map(([label, list]) =>
          list.length ? (
            <section key={label} className="ga-attendee-group" aria-label={`${label} events`}>
              <h2>{label}</h2>
              {byMonth(list).map(([month, monthEvents]) => (
              <section key={month} className="ga-attendee-month" aria-label={month}>
                <h3 className="ga-attendee-month-heading">
                  {month}
                  <span>
                    {monthEvents.reduce((sum, event) => sum + event.attendees.length, 0)} attending
                    {" · "}
                    {monthEvents.length} {monthEvents.length === 1 ? "event" : "events"}
                  </span>
                </h3>
              {monthEvents.map((event) => (
                <article className="ga-card ga-attendee-event" key={event.id}>
                  <header>
                    <div>
                      <h3>{event.title}</h3>
                      <p className="ga-muted">
                        {dateLabel(event.start_date_time)}
                        {event.status === "cancelled" && " · Cancelled"}
                      </p>
                    </div>
                    <strong>
                      {event.attendees.length} attending
                    </strong>
                  </header>
                  {event.failed ? (
                    <p role="alert">Could not load attendees for this event.</p>
                  ) : event.attendees.length ? (
                    <ul>
                      {event.attendees.map((person, index) => (
                        <li key={person.user_id}>
                          <Link
                            className="ga-button secondary ga-attendee-button"
                            href={`/host/events/${event.id}/attendees?person=${person.user_id}`}
                          >
                            {person.display_name || `Private attendee ${index + 1}`}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="ga-muted">No one has RSVP&apos;d attending yet.</p>
                  )}
                </article>
              ))}
              </section>
              ))}
            </section>
          ) : null,
        )
      )}
    </>
  );
}
