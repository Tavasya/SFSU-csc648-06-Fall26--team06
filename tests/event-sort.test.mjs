// Tests for the Explore and For you sort orders (lib/events/sort.js).
// Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { matchPercent, sortEvents, sortNote } from "../lib/events/sort.js";

const events = [
  { id: "b", title: "bake sale", start_date_time: "2026-11-10T18:00:00Z", admission_type: "paid", category_ids: ["food"], created_at: "2026-11-01T00:00:00Z" },
  { id: "a", title: "Art walk", start_date_time: "2026-11-12T18:00:00Z", admission_type: "free", category_ids: ["art", "social"], created_at: "2026-11-05T00:00:00Z" },
  { id: "c", title: "Career fair", start_date_time: "2026-11-09T18:00:00Z", admission_type: "free", category_ids: ["career"], created_at: "2026-10-20T00:00:00Z" },
];
const ids = (list) => list.map((event) => event.id).join("");
// The fixtures are all upcoming as of this time, so ties fall back to soonest first.
const BEFORE_FIXTURES = Date.parse("2026-10-01T00:00:00Z");
const sortAt = (list, sort, options = {}) => sortEvents(list, sort, { now: BEFORE_FIXTURES, ...options });

test("sorts by date both ways", () => {
  assert.equal(ids(sortAt(events, "soonest")), "cba");
  assert.equal(ids(sortAt(events, "latest")), "abc");
});

test("sorts titles A to Z and back, ignoring case", () => {
  assert.equal(ids(sortAt(events, "az")), "abc");
  assert.equal(ids(sortAt(events, "za")), "cba");
});

test("cost sorts put free or paid first, then the soonest", () => {
  assert.equal(ids(sortAt(events, "free")), "cab");
  assert.equal(ids(sortAt(events, "paid")), "bca");
});

test("recently added puts the newest event first", () => {
  assert.equal(ids(sortAt(events, "newest")), "abc");
});

test("popularity sorts by activity and breaks ties by event date", () => {
  assert.equal(ids(sortAt(events.map((event) => ({ ...event, popularity_score: event.id === "a" ? 2 : 1 })), "popular")), "acb");
});

test("best match puts events sharing the most interests first", () => {
  assert.equal(ids(sortAt(events, "match", { interestIds: ["art", "social", "career"] })), "acb");
});

test("fits your schedule first keeps the rest by date", () => {
  assert.equal(ids(sortAt(events, "fits", { fits: (event) => event.id === "a" })), "acb");
});

test("does not change the list it was given", () => {
  const copy = [...events];
  sortAt(events, "az");
  assert.deepEqual(events, copy);
});

test("sortNote explains a cost sort when every event costs the same", () => {
  const free = events.filter((event) => event.admission_type === "free");
  assert.match(sortNote(free, "paid"), /^All of these events are free/);
  assert.equal(sortNote(events, "paid"), null);
});

test("sortNote explains schedule and interest sorts that can't reorder", () => {
  assert.match(sortNote(events, "fits"), /^None of these events fit your schedule/);
  assert.match(sortNote(events, "fits", { fits: () => true }), /^All of these events/);
  assert.match(sortNote(events, "match", { interestIds: ["sports"] }), /match your interests equally/);
  assert.equal(sortNote(events, "match", { interestIds: ["art"] }), null);
});

test("sortNote stays quiet for orders that always apply", () => {
  for (const sort of ["soonest", "latest", "az", "za", "newest"]) {
    assert.equal(sortNote(events, sort), null);
  }
});

test("upcoming events come first, soonest first, then past events most recent first", () => {
  const now = Date.parse("2026-11-11T00:00:00Z"); // after b and c, before a
  const dated = [
    { id: "old", start_date_time: "2026-11-01T18:00:00Z", end_date_time: "2026-11-01T20:00:00Z" },
    { id: "recent", start_date_time: "2026-11-10T18:00:00Z", end_date_time: "2026-11-10T20:00:00Z" },
    { id: "later", start_date_time: "2026-11-20T18:00:00Z", end_date_time: "2026-11-20T20:00:00Z" },
    { id: "next", start_date_time: "2026-11-12T18:00:00Z", end_date_time: "2026-11-12T20:00:00Z" },
  ];
  assert.deepEqual(sortEvents(dated, "soonest", { now }).map((event) => event.id), ["next", "later", "recent", "old"]);
  // An event that started but hasn't ended yet still counts as upcoming.
  const live = { id: "live", start_date_time: "2026-11-10T23:00:00Z", end_date_time: "2026-11-11T02:00:00Z" };
  assert.equal(sortEvents([...dated, live], "soonest", { now })[0].id, "live");
});

test("Best match puts every event matching over half your interests above the rest", () => {
  const interests = ["art", "career", "tech", "food"];
  const pool = [
    { id: "quarter", category_ids: ["food"], start_date_time: "2026-11-01T18:00:00Z" },
    { id: "full", category_ids: ["art", "career", "tech", "food"], start_date_time: "2026-11-30T18:00:00Z" },
    { id: "half", category_ids: ["art", "tech"], start_date_time: "2026-11-02T18:00:00Z" },
    { id: "three", category_ids: ["art", "career", "tech", "music"], start_date_time: "2026-11-20T18:00:00Z" },
  ];
  assert.deepEqual(pool.map((event) => matchPercent(event, interests)), [25, 100, 50, 75]);
  const order = sortAt(pool, "match", { interestIds: interests }).map((event) => event.id);
  assert.deepEqual(order, ["full", "three", "half", "quarter"]);
  const firstAtOrBelowHalf = order.findIndex((id) => matchPercent(pool.find((event) => event.id === id), interests) <= 50);
  assert.ok(order.slice(0, firstAtOrBelowHalf).every((id) => matchPercent(pool.find((event) => event.id === id), interests) > 50));
  assert.equal(matchPercent(pool[0], []), 0);
});
