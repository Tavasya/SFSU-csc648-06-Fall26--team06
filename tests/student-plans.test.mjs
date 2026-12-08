import { test } from "node:test";
import assert from "node:assert/strict";
import { PLAN_TABS, buildPlans, planLabels } from "../lib/student/plans.js";

const NOW = Date.parse("2026-12-10T12:00:00Z");
const ME = "me";
const event = (id, { past = false, cancelled = false, host = "someone" } = {}) => ({
  id,
  host_id: host,
  status: cancelled ? "cancelled" : "active",
  start_date_time: past ? "2026-12-01T10:00:00Z" : "2026-12-20T10:00:00Z",
  end_date_time: past ? "2026-12-01T12:00:00Z" : "2026-12-20T12:00:00Z",
});
const rsvp = (status, e) => ({ status, events: e });
const tab = (plans, id) => plans.filter((p) => PLAN_TABS.find((t) => t.id === id).test(p, NOW)).map((p) => p.event.id).sort();

test("there is no All tab", () => {
  assert.equal(PLAN_TABS.some((t) => t.id === "all"), false);
  assert.equal(PLAN_TABS[0].id, "attending");
});

test("Going, Interested and Not going only show upcoming, non-cancelled events", () => {
  const plans = buildPlans([], [
    rsvp("attending", event("going-soon")),
    rsvp("attending", event("going-past", { past: true })),
    rsvp("attending", event("going-cancelled", { cancelled: true })),
    rsvp("interested", event("interested-soon")),
    rsvp("interested", event("interested-past", { past: true })),
    rsvp("not_attending", event("no-soon")),
    rsvp("not_attending", event("no-past", { past: true })),
  ], [], ME);
  assert.deepEqual(tab(plans, "attending"), ["going-soon"]);
  assert.deepEqual(tab(plans, "interested"), ["interested-soon"]);
  assert.deepEqual(tab(plans, "not_attending"), ["no-soon"]);
});

test("Attended includes past Going RSVPs and marked events, never cancelled or upcoming ones", () => {
  const plans = buildPlans([], [
    rsvp("attending", event("went", { past: true })),
    rsvp("attending", event("upcoming")),
    rsvp("attending", event("cancelled", { past: true, cancelled: true })),
    rsvp("interested", event("only-interested", { past: true })),
    rsvp("not_attending", event("skipped", { past: true })),
  ], [event("marked", { past: true })], ME);
  assert.deepEqual(tab(plans, "attended"), ["marked", "went"]);
});

test("RSVP history includes every past or cancelled RSVP, including Not going", () => {
  const plans = buildPlans([event("saved-past", { past: true })], [
    rsvp("attending", event("went", { past: true })),
    rsvp("not_attending", event("skipped", { past: true })),
    rsvp("interested", event("cancelled", { cancelled: true })),
    rsvp("attending", event("upcoming")),
  ], [], ME);
  assert.deepEqual(tab(plans, "history"), ["cancelled", "skipped", "went"]);
});

test("events the student hosts are left out", () => {
  const mine = event("mine", { host: ME });
  const plans = buildPlans([mine, event("theirs")], [], [mine], ME);
  assert.deepEqual(plans.map((p) => p.event.id), ["theirs"]);
  assert.equal(buildPlans([mine], [], [], null).length, 1, "nothing is filtered without a user id");
});

test("only RSVP history cards are tagged, with the RSVP answer alone", () => {
  const [plan] = buildPlans([event("went", { past: true })], [rsvp("attending", event("went", { past: true }))], [event("went", { past: true })], ME);
  for (const id of ["attending", "interested", "saved", "attended", "not_attending"]) assert.deepEqual(planLabels(plan, id), [], id);
  assert.deepEqual(planLabels(plan, "history"), ["Going"]);
  const [savedOnly] = buildPlans([event("bookmark")], [], [], ME);
  assert.deepEqual(planLabels(savedOnly, "history"), []);
});
