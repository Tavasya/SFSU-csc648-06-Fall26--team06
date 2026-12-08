import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays, MapPin } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/student/validation";
import { bannerFor, bannerStyle, orderedCategoryNames } from "@/lib/events/banner";
import SharedProfile from "@/components/student/SharedProfile";

const dateFormat = new Intl.DateTimeFormat("en-US", {
  weekday: "short", month: "long", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "America/Los_Angeles",
});

export default async function OrganizerProfile({ params }) {
  const { hostId } = await params;
  if (!isUuid(hostId)) notFound();
  const db = await createClient();
  // Upcoming events, soonest first.
  const [{ data: profiles }, { data: events }, { data: categories }] = await Promise.all([
    db.rpc("organizer_profile", { p_user: hostId }),
    db.from("events").select("id,title,start_date_time,admission_type,category_ids,locations(building_name)").eq("host_id", hostId)
      .eq("publication_status", "published").eq("status", "active").gt("end_date_time", new Date().toISOString()).order("start_date_time"),
    db.from("categories").select("id, name"),
  ]);
  if (!profiles?.length) notFound();
  return <><div className="ga-heading"><div><p className="ga-muted">Campus organizer</p><h1>Organizer profile</h1></div></div>
    <SharedProfile profile={profiles[0]} />
    <section aria-labelledby="organizer-events">
      <h2 id="organizer-events">Upcoming events</h2>
      {events?.length ? <div className="ga-public-grid">{events.map((event) => {
        const names = orderedCategoryNames(event.category_ids, categories ?? []);
        const banner = bannerFor(names[0]);
        return <Link href={`/events/${event.id}`} className="ga-card ga-public-card" key={event.id}>
          <div className="ga-cover" style={bannerStyle(banner)}><banner.Icon size={45} /></div>
          {names.length > 0 && <div className="ga-chip-group ga-public-card-chips">
            {names.map((name) => <span className="ga-badge" key={name}>{name}</span>)}
          </div>}
          <h2>{event.title}</h2>
          <p className="ga-muted">{dateFormat.format(new Date(event.start_date_time))}</p>
          <p><MapPin size={15} />{event.locations?.building_name ?? "Location TBA"}</p>
          <span className="ga-badge price-badge">{event.admission_type === "free" ? "Free" : "Paid"}</span>
        </Link>;
      })}</div> : <div className="ga-empty ga-card"><CalendarDays size={32} /><p>No upcoming events are currently listed.</p></div>}
    </section></>;
}
