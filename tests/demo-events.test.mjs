import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DEMO_EVENTS, nextOccurrence, parseDemoHosts, planDemoEvents, planPreviewCleanup, resolveDemoHosts, trackPreviewDrafts,
} from "../lib/demo/events.js";

test("parseDemoHosts reads emails or ids, one per line, commas or spaces", () => {
  const id = "1197ee70-ce00-4cd8-b2cf-3361e3d102a4";
  assert.deepEqual(parseDemoHosts("A@Example.com\n b@example.com, " + id + "\n\n"), [
    { email: "a@example.com" }, { email: "b@example.com" }, { id },
  ]);
  assert.deepEqual(parseDemoHosts(), []);
});

test("resolveDemoHosts keeps positions and picks personal accounts as stand-ins", () => {
  const hosts = parseDemoHosts("a@gmail.com\ngone@sfsu.edu\nb@sfsu.edu\nc@gmail.com");
  const idsByEmail = new Map([["a@gmail.com", "id-a"], ["b@sfsu.edu", "id-b"], ["c@gmail.com", "id-c"]]);
  assert.deepEqual(resolveDemoHosts(hosts, idsByEmail), {
    ids: ["id-a", null, "id-b", "id-c"],
    missing: ["gone@sfsu.edu"],
    standIns: ["id-a", "id-c"],
  });
  // With only school accounts left, they stand in.
  assert.deepEqual(resolveDemoHosts(parseDemoHosts("b@sfsu.edu\ngone@sfsu.edu"), idsByEmail).standIns, ["id-b"]);
  // User ids count as found.
  assert.deepEqual(resolveDemoHosts(parseDemoHosts("1197ee70-ce00-4cd8-b2cf-3361e3d102a4"), new Map()).ids, ["1197ee70-ce00-4cd8-b2cf-3361e3d102a4"]);
});

test("planDemoEvents gives a missing host's events to stand-ins, taking turns", () => {
  const templates = DEMO_EVENTS.slice(0, 6); // hosts 0–5
  const lookups = {
    hostIds: ["h0", null, "h2", "h3", "h4", null],
    standIns: ["h0", "h3"],
    locations: new Map(templates.map((t) => [t.location, "loc"])),
    categories: new Map(),
  };
  const rows = planDemoEvents([], lookups, new Date("2026-12-07T20:00:00Z"), templates);
  assert.deepEqual(rows.rows.map((row) => row.host_id), ["h0", "h0", "h2", "h3", "h4", "h3"]);
  assert.throws(() => planDemoEvents([], { ...lookups, hostIds: [null], standIns: [] }, new Date(), templates), /None of the demo host/);
});

const pacific = (date) =>
  new Intl.DateTimeFormat("en-US", { timeZone: "America/Los_Angeles", weekday: "short", hour: "numeric", minute: "2-digit" }).format(date);

test("nextOccurrence lands on the template's weekday and campus time", () => {
  const template = { title: "T", weekday: 2, hour: 18, minute: 30, durationMinutes: 90 };
  const now = new Date("2026-12-07T20:00:00Z"); // Monday, noon campus time
  const { start, end } = nextOccurrence(template, now);
  assert.equal(start.toISOString(), "2026-12-09T02:30:00.000Z"); // Tue 6:30 PM PST
  assert.equal(pacific(start), "Tue 6:30 PM");
  assert.equal(end - start, 90 * 60000);
});

test("nextOccurrence skips a time too soon and handles daylight saving", () => {
  const template = { title: "T", weekday: 1, hour: 17, minute: 0, durationMinutes: 60 };
  const now = new Date("2026-12-08T00:00:00Z"); // Monday 4 PM: 5 PM today is under 2 hours away
  assert.equal(pacific(nextOccurrence(template, now).start), "Mon 5:00 PM");
  assert.equal(nextOccurrence(template, now).start.toISOString(), "2026-12-15T01:00:00.000Z");
  // Earlier on Monday, the same evening still counts.
  assert.equal(nextOccurrence(template, new Date("2026-12-07T20:00:00Z")).start.toISOString(), "2026-12-08T01:00:00.000Z");
  const summer = nextOccurrence(template, new Date("2027-06-01T12:00:00Z")).start;
  assert.equal(summer.toISOString(), "2027-06-08T00:00:00.000Z"); // 5 PM PDT
  assert.throws(() => nextOccurrence({ ...template, weekday: 9 }, now), /No upcoming date/);
});

test("DEMO_EVENTS has 105 events (a full 3-column grid) across hosts and categories", () => {
  assert.equal(DEMO_EVENTS.length, 105);
  assert.equal(DEMO_EVENTS.length % 3, 0);
  assert.equal(new Set(DEMO_EVENTS.map((t) => t.title)).size, 105);
  assert.deepEqual([...new Set(DEMO_EVENTS.map((t) => t.host))].sort(), [0, 1, 2, 3, 4, 5]);
  assert.equal(new Set(DEMO_EVENTS.map((t) => t.category)).size, 7);
  // Most are in the buildings with 3D scans.
  const scanned = DEMO_EVENTS.filter((t) => ["Science", "Cesar Chavez Student Center", "Creative Arts"].includes(t.location));
  assert.ok(scanned.length > 50);
  // Every accessibility combination is represented.
  const combos = new Set(DEMO_EVENTS.map((t) => `${t.wheelchair}/${t.asl}`));
  assert.deepEqual([...combos].sort(), ["false/false", "false/true", "true/false", "true/true"]);
  for (const t of DEMO_EVENTS) {
    assert.ok(t.description.length >= 150, t.title);
    assert.ok(t.title.length <= 120 && t.description.length <= 5000, t.title);
  }
});

test("planDemoEvents creates only demo events with no upcoming date", () => {
  const lookups = {
    hostIds: ["host-1", "host-2"],
    locations: new Map(DEMO_EVENTS.filter((t) => t.location !== "Quad").map((t) => [t.location, `loc-${t.location}`])),
    categories: new Map([["Academic", "cat-academic"]]),
  };
  const { rows, skipped } = planDemoEvents([{ title: "Gator Game Night" }], lookups, new Date("2026-12-07T20:00:00Z"));
  const titles = rows.map((row) => row.title);
  assert.ok(!titles.includes("Gator Game Night"));
  const atQuad = DEMO_EVENTS.filter((t) => t.location === "Quad").map((t) => t.title);
  assert.deepEqual(skipped, atQuad);
  assert.equal(rows.length, DEMO_EVENTS.length - 1 - atQuad.length);
  const study = rows.find((row) => row.title === "Study Night at the Library");
  assert.deepEqual(study.category_ids, ["cat-academic"]);
  assert.equal(study.host_id, "host-1"); // host 0
  assert.equal(rows.find((row) => row.title === "Math Tutoring Drop-In").host_id, "host-2"); // host 1
  // Host indexes wrap around, so every event gets one of the given hosts.
  assert.ok(rows.every((row) => ["host-1", "host-2"].includes(row.host_id)));
  assert.equal(study.publication_status, "published");
  assert.equal(typeof study.wheelchair_accessible, "boolean");
  assert.equal(typeof study.asl_available, "boolean");
  assert.deepEqual(rows.find((row) => row.title === "Resume Review Drop-In").category_ids, []);
  for (const row of rows) assert.ok(new Date(row.end_date_time) > new Date(row.start_date_time));
});

test("preview cleanup only deletes drafts the script recorded, per account", () => {
  let tracked = trackPreviewDrafts({}, "Me@Example.com", ["d1", "d2"]);
  tracked = trackPreviewDrafts(tracked, "me@example.com", ["d2", "d3"]);
  tracked = trackPreviewDrafts(tracked, "friend@example.com", ["f1"]);
  assert.deepEqual(tracked, { "me@example.com": ["d1", "d2", "d3"], "friend@example.com": ["f1"] });

  // Only my recorded ids: a host's own draft (never recorded) can't be picked.
  const plan = planPreviewCleanup(tracked, "ME@example.com");
  assert.deepEqual(plan.ids, ["d1", "d2", "d3"]);
  // A dry run deletes nothing, so the record is unchanged.
  assert.deepEqual(plan.remaining, tracked);
  // After deleting some, only the rest stay recorded; when none are left the account is dropped.
  assert.deepEqual(planPreviewCleanup(tracked, "me@example.com", ["d1", "d3"]).remaining["me@example.com"], ["d2"]);
  assert.deepEqual(planPreviewCleanup(tracked, "me@example.com", ["d1", "d2", "d3"]).remaining, { "friend@example.com": ["f1"] });
  // Nothing recorded means nothing to delete.
  assert.deepEqual(planPreviewCleanup({}, "nobody@example.com").ids, []);
});

