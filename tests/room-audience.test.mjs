import { test } from "node:test";
import assert from "node:assert/strict";
import { createDb, request, params } from "./helpers/harness.mjs";
const { GET } = await import("../app/api/rooms/[roomId]/[eventId]/route.js");
const eventId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const context = params({ roomId: "1", eventId });
function setup(user = "student", roomLocation = "location") {
  return createDb({ user: user ? { id: user } : null, tables: {
    events: [{ id: eventId, host_id: "host", publication_status: "published", location_id: "location" }],
    rooms: [{ id: 1, location_id: roomLocation, has_3d_view: true }],
  }, rpc: {
    organizer_profile: () => [],
    event_attendees: () => [{ user_id: "visible", display_name: "Shared student" }],
    host_event_attendees: () => [{ user_id: "private", display_name: null }],
  } });
}
test("room audience requires authentication and a room at the event location", async () => {
  setup(null); assert.equal((await GET(request(), context)).status, 401);
  setup("student", "other"); assert.equal((await GET(request(), context)).status, 404);
});
test("room audience uses the privacy-aware directory and always supplies default customization", async () => {
  const db = setup();
  const response = await GET(request(), context);
  assert.equal(response.status, 200);
  const { body } = await response.json();
  assert.equal(body.rsvps[0].id, "visible");
  assert.equal(body.hostData.customization.gender, "M");
  assert.equal(body.rsvps[0].customization.outfitColor, "#7858ba");
  assert.ok(db.calls.some((call) => call.rpc === "event_attendees"));
  assert.ok(!db.calls.some((call) => call.table === "event_rsvps"));
});
test("hosts get anonymous defaults for private attendees", async () => {
  setup("host"); const { body } = await (await GET(request(), context)).json();
  assert.equal(body.rsvps[0].username, "Attendee");
});
