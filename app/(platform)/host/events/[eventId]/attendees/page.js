import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/student/validation";
import SharedProfile from "@/components/student/SharedProfile";

export default async function Attendees({ params, searchParams }) {
  const { eventId: id } = await params;
  const { person } = await searchParams;
  if (!isUuid(id)) notFound();
  const db = await createClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) notFound();
  const { data: event } = await db.from("events").select("id,title").eq("id", id).eq("host_id", user.id).maybeSingle();
  if (!event) notFound();
  const { data: attendees, error } = await db.rpc("host_event_attendees", { p_event: id });
  const selected = attendees?.find((attendee) => attendee.user_id === person);
  return <><div className="ga-heading"><div><h1>Attendees</h1><p>{event.title}</p></div></div>
    <Link href="/host/events">Back to your events</Link>
    {error ? <p role="alert">Could not load attendees. Please try again.</p> : <section className="ga-card">
      <h2>Attending</h2>{attendees?.length ? <ul>{attendees.map((attendee, index) => <li key={attendee.user_id}>
        <Link className="ga-button secondary ga-attendee-button" href={`/host/events/${id}/attendees?person=${attendee.user_id}`}>{attendee.display_name || `Private attendee ${index + 1}`}</Link>
      </li>)}</ul> : <p>No attendees yet.</p>}</section>}
    {selected && <SharedProfile profile={selected} />}
  </>;
}

