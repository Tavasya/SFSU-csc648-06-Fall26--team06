/*
 * components/student/YourPlans.js
 *
 * PURPOSE:
 * The Your plans page (/saved): the events the student saved or RSVP'd to,
 * with tabs for Going, Interested, Saved, Attended, Not going and RSVP
 * history. Which event goes in which tab is defined in lib/student/plans.js;
 * events the student hosts are left out.
 * Data: GET /api/users/me/saved-events, /api/users/me/rsvps and
 * /api/users/me/attended-events.
 * The cards are the Explore cards (components/gatoraid/EventSearch.js), which
 * show each event's plan_labels as tags.
 */

"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import EventSearch from "@/components/gatoraid/EventSearch";
import { createClient } from "@/lib/supabase/client";
import { PLAN_TABS, buildPlans, planLabels } from "@/lib/student/plans";
import DataState from "./DataState";
import { useStudentData } from "./useStudentData";

const EMPTY_HINTS = {
  attending: "Open an upcoming event and choose Going to add it here.",
  interested: "Open an upcoming event and choose Interested to add it here.",
  saved: "Open an event and choose Save to bookmark it here.",
  attended: "Events you RSVP'd Going to show up here after they end. You can also mark a past event as attended.",
  not_attending: "Upcoming events you chose Not going for show up here.",
  history: "Events you RSVP'd to show up here once they end or are cancelled.",
};

export default function YourPlans() {
  const saved = useStudentData("/api/users/me/saved-events");
  const rsvps = useStudentData("/api/users/me/rsvps");
  const attended = useStudentData("/api/users/me/attended-events");
  const [tab, setTab] = useState("attending");
  // Captured once per visit so tabs don't shift while the page is open.
  const [now] = useState(() => Date.now());
  // undefined while loading; null if it can't be read (then nothing is filtered).
  const [userId, setUserId] = useState(undefined);

  useEffect(() => {
    createClient().auth.getUser()
      .then(({ data }) => setUserId(data.user?.id ?? null))
      .catch(() => setUserId(null));
  }, []);

  const plans = useMemo(() => {
    if (!saved.data || !rsvps.data || !attended.data || userId === undefined) return [];
    return buildPlans(saved.data.events, rsvps.data.rsvps, attended.data.events, userId);
  }, [saved.data, rsvps.data, attended.data, userId]);

  const loading = saved.loading || rsvps.loading || attended.loading || userId === undefined;
  const error = saved.error || rsvps.error || attended.error;
  const active = PLAN_TABS.find((t) => t.id === tab);
  const shown = plans.filter((p) => active.test(p, now)).map((p) => ({ ...p.event, plan_labels: planLabels(p, tab) }));

  return (
    <>
      <div className="ga-heading">
        <div>
          <h1>Your plans</h1>
          <p className="ga-muted">
            Everything you saved or RSVP&apos;d to, in one place. Saving an event doesn&apos;t change your RSVP.
          </p>
        </div>
        <Link className="ga-button secondary" href="/events">
          Explore events
        </Link>
      </div>

      {loading || error ? (
        <DataState
          loading={loading}
          error={error}
          retry={() => {
            saved.retry();
            rsvps.retry();
            attended.retry();
          }}
        />
      ) : (
        <>
          <div className="ga-tabs" role="tablist" aria-label="Filter your events">
            {PLAN_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                className={tab === t.id ? "active" : ""}
                onClick={() => setTab(t.id)}
              >
                {t.label} <span>{plans.filter((p) => t.test(p, now)).length}</span>
              </button>
            ))}
          </div>

          {shown.length ? (
            <EventSearch key={tab} events={shown} categories={saved.data.categories ?? []} />
          ) : (
            <section className="ga-card ga-empty">
              <h2>No “{active.label}” events</h2>
              <p className="ga-muted">{EMPTY_HINTS[tab]}</p>
              <Link className="ga-button" href="/events">
                Explore events
              </Link>
            </section>
          )}
        </>
      )}
    </>
  );
}
