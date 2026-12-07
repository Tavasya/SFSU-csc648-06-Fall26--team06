/**
 * Public interfaces supporting R4.5.
 * @module app/platform/host/events/page
 */
import Link from "next/link";
import { Plus, CalendarDays, FileText, Users, Bookmark, ArrowRight, Check, Star } from "lucide-react";
import { pageContext } from "@/lib/events/page-data";
import { engagementTotals, withEngagement } from "@/lib/events/engagement";
import Access from "@/components/gatoraid/Access";
import EventTable from "@/components/gatoraid/EventTable";
import Demographics, { SAMPLE_DEMOGRAPHICS } from "@/components/gatoraid/Demographics";
import { buildPlans, planCounts } from "@/lib/student/plans";
/**
 * Load the current organizer's events and engagement summary, or prompt for sign-in.
 * @function Page
 * @memberof module:app/platform/host/events/page
 * @static
 * @returns {Promise<React.ReactElement>} Rendered component tree.
 */
const TABS = ["Published", "Drafts", "Past", "Cancelled"];

export default async function Page({ searchParams }) {
  const { tab, preview } = await searchParams;
  // Local preview of the demographics card with sample data; never in production.
  const previewDemographics = preview === "demographics" && process.env.NODE_ENV !== "production";
  // ?tab=Drafts (from the Drafts card) opens that tab of the events table.
  const initialTab = TABS.includes(tab) ? tab : "Published";
  const { db, user, host } = await pageContext();
  let events = [],
    error = null;
  let demographics = [];
  let demographicsError = null;
  if (host) {
    const result = await db
      .from("events")
      .select("*, locations(building_name)")
      .eq("host_id", user.id)
      .order("start_date_time");
    // Each event gets its saves and RSVP counts (counts only, never who).
    events = await withEngagement(db, result.data || []);
    error = result.error;
    const breakdown = await db.rpc("host_demographics");
    demographics = breakdown.data || [];
    demographicsError = breakdown.error;
  }
  // The organizer's own plans as a student, counted with the same rules as the
  // Your plans tabs (lib/student/plans.js): upcoming Going and Interested, all
  // saves, and never the events they host.
  let plans = null;
  if (user) {
    const [savedResult, rsvpResult] = await Promise.all([
      db.from("saved_events").select("events(*)").eq("user_id", user.id),
      db.from("event_rsvps").select("status, events(*)").eq("user_id", user.id),
    ]);
    if (!savedResult.error && !rsvpResult.error) {
      const savedEvents = savedResult.data.map((row) => row.events).filter(Boolean);
      const counts = planCounts(buildPlans(savedEvents, rsvpResult.data, [], user.id));
      plans = { going: counts.attending, interested: counts.interested, saved: counts.saved };
    }
  }
  const upcoming = events.filter(
      (e) =>
        e.publication_status === "published" &&
        new Date(e.end_date_time) > new Date(),
    ).length,
    drafts = events.filter((e) => e.publication_status === "draft").length,
    totals = engagementTotals(events);
  return (
    <>
      <div className="ga-heading">
        <div>
          <p className="ga-muted">{host?.display_name || "SFSU organizers"}</p>
          <h1>Your events</h1>
          <p className="ga-muted">
            Create, manage and track your campus events.
          </p>
        </div>
        <Link className="ga-button" href="/host/events/new">
          <Plus size={17} />
          Create event
        </Link>
      </div>
      <div className="ga-stats">
        {[
          [
            CalendarDays,
            "Upcoming events",
            upcoming,
            "Published and coming up",
            "/host/events?tab=Published#your-events",
          ],
          [FileText, "Drafts", drafts, "Your ideas in progress", "/host/events?tab=Drafts#your-events"],
          [
            Users,
            "RSVPs",
            totals ? totals.attending : "—",
            totals
              ? `Attending · ${totals.interested} interested`
              : "Could not load RSVPs right now",
            "/host/attendees",
          ],
          [
            Bookmark,
            "Saves",
            totals ? totals.saves : "—",
            totals
              ? "Students who saved your events"
              : "Could not load saves right now",
          ],
        ].map(([Icon, label, value, sub, href]) => {
          const content = (
            <>
              <div>
                {label}
                <Icon size={18} />
              </div>
              <strong>{value}</strong>
              <small>{sub}</small>
            </>
          );
          // Linked cards: Upcoming and Drafts open that tab below; RSVPs opens who's attending.
          return href ? (
            <Link className="ga-card ga-stat-link" href={href} key={label}>
              {content}
            </Link>
          ) : (
            <div className="ga-card" key={label}>
              {content}
            </div>
          );
        })}
      </div>
      {!host ? (
        <Access user={user} />
      ) : error ? (
        <p role="alert" className="ga-notice">
          Could not load your events. Refresh to try again.
        </p>
      ) : (
        <EventTable key={initialTab} initialEvents={events} initialTab={initialTab} />
      )}
      {plans && (
        <Link className="ga-card ga-plans-link" href="/saved">
          <div>
            <h2>Your plans</h2>
            <p className="ga-muted">Events you&apos;re going to, interested in or saved as a student.</p>
          </div>
          <ul>
            <li>
              <Check size={16} /> <strong>{plans.going}</strong> going
            </li>
            <li>
              <Star size={16} /> <strong>{plans.interested}</strong> interested
            </li>
            <li>
              <Bookmark size={16} /> <strong>{plans.saved}</strong> saved
            </li>
          </ul>
          <span className="ga-text-button">
            View your plans <ArrowRight size={15} />
          </span>
        </Link>
      )}
      {host && (
        <Demographics
          rows={previewDemographics ? SAMPLE_DEMOGRAPHICS : demographics}
          sample={previewDemographics}
          error={previewDemographics ? null : demographicsError}
        />
      )}
    </>
  );
}
