/*
 * components/gatoraid/Demographics.js
 *
 * The Attendee demographics card on Your events (/host/events): one bar chart
 * per detail (academic year, major), from the host_demographics function.
 * Rows are { dimension, label, count }. Only students with public profiles are
 * broken down; a "Private" row counts the attendees left out, shown as a note.
 * Percentages are of the students who filled in that detail. Academic years keep school order; majors are sorted
 * by count.
 */

import { BarChart3, FlaskConical, Lock } from "lucide-react";
import { ACADEMIC_YEARS } from "@/lib/student/profile";

// Sample rows for previewing the card locally (/host/events?preview=demographics).
export const SAMPLE_DEMOGRAPHICS = [
  { dimension: "Academic year", label: "Freshman", count: 4 },
  { dimension: "Academic year", label: "Sophomore", count: 6 },
  { dimension: "Academic year", label: "Junior", count: 9 },
  { dimension: "Academic year", label: "Senior", count: 7 },
  { dimension: "Academic year", label: "Graduate", count: 2 },
  { dimension: "Major", label: "Computer Science", count: 11 },
  { dimension: "Major", label: "Business", count: 6 },
  { dimension: "Major", label: "Biology", count: 4 },
  { dimension: "Major", label: "Cinema", count: 3 },
  { dimension: "Major", label: "Psychology", count: 2 },
  { dimension: "Private", label: "Private profiles", count: 3 },
];

const DIMENSIONS = [
  { id: "Academic year", order: (a, b) => ACADEMIC_YEARS.indexOf(a.label) - ACADEMIC_YEARS.indexOf(b.label) },
  { id: "Major", order: (a, b) => b.count - a.count || a.label.localeCompare(b.label) },
];

// scope "all": every event the host runs (Your events). "event": one event (its attendees page).
export default function Demographics({ rows = [], sample = false, scope = "all", error = null }) {
  const forEvent = scope === "event";
  const privateCount = Number(rows.find((row) => row.dimension === "Private")?.count ?? 0);
  const groups = DIMENSIONS.map(({ id, order }) => {
    const list = rows
      .filter((row) => row.dimension === id)
      .map((row) => ({ ...row, count: Number(row.count) }))
      .sort(order);
    const total = list.reduce((sum, row) => sum + row.count, 0);
    return { id, list, total };
  }).filter((group) => group.list.length);

  return (
    <section className="ga-card ga-demographics" aria-labelledby="demographics-heading">
      <div className="ga-demographics-head">
        <h2 id="demographics-heading">
          <BarChart3 size={20} aria-hidden="true" /> {forEvent ? "Demographics for this event" : "Attendee demographics"}
        </h2>
        {sample && (
          <span className="ga-badge draft">
            <FlaskConical size={13} aria-hidden="true" /> Sample data preview
          </span>
        )}
      </div>
      <p className="ga-muted">
        Based on {forEvent ? "students RSVP\u2019d attending this event" : "unique students RSVP\u2019d attending any of your events"} who made their profile public, and the
        optional details on it. Percentages cover students who filled in that detail. Interests and saves stay
        private. Only attendance is shared with hosts.
      </p>
      {privateCount > 0 && (
        <p className="ga-demographics-note">
          <Lock size={15} aria-hidden="true" />
          {privateCount} attending {privateCount === 1 ? "student has" : "students have"} a private profile, so{" "}
          they aren&apos;t included below. They still count toward {forEvent ? "this event\u2019s" : "your"} RSVPs.
        </p>
      )}
      {error ? (
        <p role="alert" className="ga-notice">
          {/* PGRST202: the database function doesn't exist yet (migration not applied). */}
          {error.code === "PGRST202"
            ? "Demographics need a database update that hasn't been applied yet."
            : "Could not load demographics right now. Refresh to try again."}
        </p>
      ) : groups.length ? (
        <div className="ga-demographics-grid">
          {groups.map(({ id, list, total }) => (
            <div key={id} className="ga-demographics-group">
              <h3>
                {id} <span>{total} {total === 1 ? "student" : "students"}</span>
              </h3>
              <ul>
                {list.map((row) => {
                  const percent = Math.round((row.count / total) * 100);
                  return (
                    <li key={row.label}>
                      <div className="ga-demographics-label">
                        <span>{row.label}</span>
                        <span>
                          {percent}% <small>({row.count})</small>
                        </span>
                      </div>
                      <div className="ga-demographics-track" aria-hidden="true">
                        <div className="ga-demographics-bar" style={{ width: `${percent}%` }} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      ) : (
        <p>
          {privateCount > 0
            ? "No breakdown yet: your attending students keep their profile details private."
            : `No demographic groups are available yet. They appear once students RSVP attending ${forEvent ? "this event" : "your events"}.`}
        </p>
      )}
    </section>
  );
}
