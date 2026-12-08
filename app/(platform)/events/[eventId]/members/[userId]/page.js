import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/student/validation";
import SharedProfile from "@/components/student/SharedProfile";

export default async function MemberProfile({ params }) {
  const { eventId, userId } = await params;
  if (!isUuid(eventId) || !isUuid(userId)) notFound();
  const db = await createClient();
  const { data: profiles, error } = await db.rpc("member_event_profile", { p_event: eventId, p_user: userId });
  if (error) return <p role="alert">Could not load this profile. Please try again.</p>;
  if (!profiles?.length) notFound();
  return <>
    <Link className="ga-back" href={`/events/${eventId}`}>← Back to event</Link>
    <div className="ga-heading"><div><p className="ga-muted">Event attendee</p><h1>Member profile</h1></div></div>
    <SharedProfile profile={profiles[0]} messageHref={`/messages?recipient=${userId}&event=${eventId}`} />
  </>;
}
