/*
 * lib/student/plans.js
 *
 * Groups a student's saved events, RSVPs and self-reported attendance into
 * one entry per event, and defines the Your plans tabs (/saved).
 *
 *   Going / Interested / Not going  upcoming, non-cancelled events with that RSVP
 *   Saved                           every bookmarked event
 *   Attended                        past, non-cancelled events the student RSVP'd
 *                                   Going to or marked as attended
 *   RSVP history                    every RSVP'd event that has ended or was cancelled
 *
 * Events the student hosts are left out: hosts can't RSVP to their own events.
 */

import { canMarkAttended } from "./validation.js";

export const RSVP_LABELS = { attending: "Going", interested: "Interested", not_attending: "Not going" };

/** True when the event has ended or was cancelled. */
export function isPastOrCancelled(event, now = Date.now()) {
  return event.status === "cancelled" || new Date(event.end_date_time).getTime() <= now;
}

const upcomingWith = (status) => (plan, now) => plan.rsvp === status && !isPastOrCancelled(plan.event, now);

export const PLAN_TABS = [
  { id: "attending", label: "Going", test: upcomingWith("attending") },
  { id: "interested", label: "Interested", test: upcomingWith("interested") },
  { id: "saved", label: "Saved", test: (plan) => plan.saved },
  {
    id: "attended",
    label: "Attended",
    test: (plan, now) => canMarkAttended(plan.event, now) && (plan.attended || plan.rsvp === "attending"),
  },
  { id: "not_attending", label: "Not going", test: upcomingWith("not_attending") },
  { id: "history", label: "RSVP history", test: (plan, now) => Boolean(plan.rsvp) && isPastOrCancelled(plan.event, now) },
];

/**
 * One entry per event: { event, saved, rsvp, attended }, oldest first.
 * @param {object[]} savedEvents  events from GET /api/users/me/saved-events
 * @param {object[]} rsvps        rows from GET /api/users/me/rsvps ({ status, events })
 * @param {object[]} attendedEvents events from GET /api/users/me/attended-events
 * @param {string|null} userId    the signed-in student; their hosted events are dropped
 */
export function buildPlans(savedEvents = [], rsvps = [], attendedEvents = [], userId = null) {
  const byId = new Map();
  const entry = (event) => byId.get(event.id) ?? { event, saved: false, rsvp: null, attended: false };
  for (const event of savedEvents) byId.set(event.id, { ...entry(event), saved: true });
  for (const row of rsvps) if (row.events) byId.set(row.events.id, { ...entry(row.events), rsvp: row.status });
  for (const event of attendedEvents) byId.set(event.id, { ...entry(event), attended: true });
  return [...byId.values()]
    .filter((plan) => !userId || plan.event.host_id !== userId)
    .sort((a, b) => a.event.start_date_time.localeCompare(b.event.start_date_time));
}

/**
 * The tags shown on a plan's event card. Only RSVP history shows one (the
 * student's answer), since the other tabs already say what they contain.
 */
export function planLabels(plan, tabId) {
  return tabId === "history" && plan.rsvp ? [RSVP_LABELS[plan.rsvp]] : [];
}

/** How many events each tab holds, keyed by tab id (the host dashboard summary). */
export function planCounts(plans, now = Date.now()) {
  return Object.fromEntries(PLAN_TABS.map((tab) => [tab.id, plans.filter((plan) => tab.test(plan, now)).length]));
}
