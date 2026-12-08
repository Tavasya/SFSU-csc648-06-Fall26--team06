import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/student/validation";
import SharedProfile from "@/components/student/SharedProfile";
import Demographics, { SAMPLE_DEMOGRAPHICS } from "@/components/gatoraid/Demographics";

export default async function Attendees({ params, searchParams }) {
  const { eventId: id } = await params;
  const { person, preview } = await searchParams;
  // Local preview of the demographics card with sample data; never in production.
  const previewDemographics = preview === "demographics" && process.env.NODE_ENV !== "production";
  if (!isUuid(id)) notFound();
  const db = await createClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) notFound();
  const { data: event } = await db.from("events").select("id,title").eq("id", id).eq("host_id", user.id).maybeSingle();
  if (!event) notFound();
  const [{ data: attendees, error }, breakdown] = await Promise.all([
    db.rpc("host_event_attendees", { p_event: id }),
    db.rpc("host_event_demographics", { p_event: id }),
  ]);
  const selectedIndex = attendees?.findIndex((attendee) => attendee.user_id === person) ?? -1;
  const selected = selectedIndex >= 0 ? attendees[selectedIndex] : null;
  // With ?person=, show just that attendee's profile and avatar.
  if (selected) {
    return <><div className="ga-heading"><div><h1>{selected.display_name || `Private attendee ${selectedIndex + 1}`}</h1><p className="ga-muted">Attending {event.title}</p></div></div>
      <Link className="ga-button secondary ga-back-button" href={`/host/events/${id}/attendees`}>Back to attendees</Link>
      <SharedProfile profile={selected} fallbackName={`Private attendee ${selectedIndex + 1}`} />
    </>;
  }
  return <><div className="ga-heading"><div><h1>Attendees</h1><p>{event.title}</p></div></div>
    <Link className="ga-button secondary ga-back-button" href="/host/attendees">Back to who&apos;s attending</Link>
    <p className="ga-muted">Only students who RSVP&apos;d attending are listed. Interests and saves stay private. Only attendance is shared with hosts.</p>
    {error ? <p role="alert">Could not load attendees. Please try again.</p> : <section className="ga-card">
      <h2>Attending ({attendees?.length ?? 0})</h2>{attendees?.length ? <ul className="ga-attendee-list">{attendees.map((attendee, index) => <li key={attendee.user_id}>
        <Link className="ga-button secondary ga-attendee-button" href={`/host/events/${id}/attendees?person=${attendee.user_id}`}>{attendee.display_name || `Private attendee ${index + 1}`}</Link>
      </li>)}</ul> : <p>No attendees yet.</p>}</section>}
    <Demographics scope="event" rows={previewDemographics ? SAMPLE_DEMOGRAPHICS : breakdown.data ?? []} sample={previewDemographics} error={previewDemographics ? null : breakdown.error} />
  </>;
}

