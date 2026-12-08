/**
 * @module lib/demo/events
 *
 * Demo events that keep GatorAid from looking empty (for visitors and
 * recruiters) when no one has hosted anything recently. A scheduled GitHub
 * workflow (.github/workflows/supabase-keepalive.yml) runs
 * scripts/demo/refresh-demo-events.mjs, which uses planDemoEvents() to create
 * the next occurrence of any demo event that has no upcoming date.
 *
 * Old occurrences are never moved or edited, so students who saved or RSVP'd
 * get no "event updated" emails. Past ones simply stay in the past.
 */

import { DEMO_EVENTS } from "./catalog.js";

// The 105 weekly demo events live in lib/demo/catalog.js.
export { DEMO_EVENTS };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Split the DEMO_HOSTS secret into entries: emails or user ids, one per line
 * (commas and spaces also work). Order matters: it decides who hosts what.
 * @function parseDemoHosts
 * @memberof module:lib/demo/events
 * @param {string} value - Secret value.
 * @returns {Array<{email?: string, id?: string}>} Hosts in order.
 */
export function parseDemoHosts(value = "") {
  return value
    .split(/[\s,;]+/)
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => (UUID.test(entry) ? { id: entry } : { email: entry.toLowerCase() }));
}

/**
 * Turn host entries into user ids, using a map of account email → user id.
 * A host whose account no longer exists keeps its position (so everyone else
 * keeps their events) and gets a stand-in from the hosts that do exist,
 * preferring personal accounts over school (.edu) ones, which are the most
 * likely to be closed after graduation. Stand-ins take turns.
 * @function resolveDemoHosts
 * @memberof module:lib/demo/events
 * @param {Array<{email?: string, id?: string}>} hosts - From parseDemoHosts.
 * @param {Map<string, string>} idsByEmail - Lowercase email → user id.
 * @returns {{ids: Array<string|null>, missing: string[], standIns: string[]}}
 *   ids: user id per position (null if missing), missing: emails with no account,
 *   standIns: user ids to give a missing host's events to.
 */
export function resolveDemoHosts(hosts, idsByEmail) {
  const ids = [];
  const missing = [];
  const personal = [];
  const school = [];
  for (const host of hosts) {
    const id = host.id ?? idsByEmail.get(host.email) ?? null;
    ids.push(id);
    if (!id) missing.push(host.email);
    else if (host.email?.endsWith(".edu")) school.push(id);
    else personal.push(id);
  }
  return { ids, missing, standIns: personal.length ? personal : school };
}

const ZONE = "America/Los_Angeles";
const DAY_MS = 24 * 60 * 60 * 1000;

// Minutes that campus time is behind UTC at the given moment (420 or 480).
function pacificOffsetMinutes(date) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: ZONE, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
    }).formatToParts(date).map((p) => [p.type, p.value]),
  );
  const asUtc = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute);
  return Math.round((date.getTime() - asUtc) / 60000);
}

/**
 * The next start of a weekly demo event, at least `leadHours` from now.
 * @function nextOccurrence
 * @memberof module:lib/demo/events
 * @param {Object} template - A DEMO_EVENTS entry.
 * @param {Date} now - Reference time.
 * @param {number} leadHours - Minimum hours before the event starts.
 * @returns {{start: Date, end: Date}} Start and end, in UTC.
 */
export function nextOccurrence(template, now = new Date(), leadHours = 2) {
  const earliest = now.getTime() + leadHours * 60 * 60 * 1000;
  for (let i = 0; i < 15; i++) {
    const day = new Date(now.getTime() + i * DAY_MS);
    // The calendar date in campus time, then that wall-clock time converted to UTC.
    const [y, m, d] = new Intl.DateTimeFormat("en-CA", { timeZone: ZONE }).format(day).split("-").map(Number);
    const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    if (weekday !== template.weekday) continue;
    const guess = new Date(Date.UTC(y, m - 1, d, template.hour, template.minute));
    const start = new Date(guess.getTime() + pacificOffsetMinutes(guess) * 60000);
    if (start.getTime() >= earliest) {
      return { start, end: new Date(start.getTime() + template.durationMinutes * 60000) };
    }
  }
  throw new Error(`No upcoming date for ${template.title}`);
}

/**
 * The demo events to create: one for each template with no upcoming occurrence.
 * @function planDemoEvents
 * @memberof module:lib/demo/events
 * @param {Array<Object>} upcoming - The demo host's events that haven't ended ({ title }).
 * @param {Object} lookups - { hostIds: (string|null)[], standIns?: string[], locations: Map(name → id), categories: Map(name → id) }.
 *   A null host id (account gone) is replaced by one of standIns, taking turns.
 * @param {Date} now - Reference time.
 * @param {Array<Object>} templates - Demo event templates.
 * @returns {{rows: Array<Object>, skipped: Array<string>}} Event rows to insert, and templates skipped (unknown location).
 */
export function planDemoEvents(upcoming, { hostIds, standIns = [], locations, categories }, now = new Date(), templates = DEMO_EVENTS) {
  let turn = 0;
  const hostFor = (template) => {
    const id = hostIds[(template.host ?? 0) % hostIds.length];
    if (id) return id;
    if (!standIns.length) throw new Error("None of the demo host accounts exist.");
    return standIns[turn++ % standIns.length];
  };
  const scheduled = new Set(upcoming.map((event) => event.title));
  const rows = [];
  const skipped = [];
  for (const template of templates) {
    if (scheduled.has(template.title)) continue;
    const locationId = locations.get(template.location);
    if (!locationId) {
      skipped.push(template.title);
      continue;
    }
    const { start, end } = nextOccurrence(template, now);
    const categoryId = categories.get(template.category);
    rows.push({
      host_id: hostFor(template),
      title: template.title,
      description: template.description,
      start_date_time: start.toISOString(),
      end_date_time: end.toISOString(),
      location_id: locationId,
      room_number: template.room,
      category_ids: categoryId ? [categoryId] : [],
      capacity: template.capacity,
      admission_type: "free",
      rsvp_required: true,
      wheelchair_accessible: Boolean(template.wheelchair),
      asl_available: Boolean(template.asl),
      publication_status: "published",
      status: "active",
    });
  }
  return { rows, skipped };
}

// Preview drafts are tracked by id in a local file the script writes
// (PREVIEW_FILE, gitignored), so cleanup deletes only drafts this script made.
// The file looks like { "you@example.com": ["event-id", ...] }.
export const PREVIEW_FILE = ".demo-preview.json";

/**
 * Add newly created preview draft ids to the tracking record for one account.
 * @param {Object} tracked - Current record, keyed by lowercased email.
 * @param {string} email - The --preview-as account.
 * @param {Array<string>} ids - Ids of the drafts just created.
 * @returns {Object} A new record; the input is not changed.
 */
export function trackPreviewDrafts(tracked, email, ids) {
  const key = email.trim().toLowerCase();
  return { ...tracked, [key]: [...new Set([...(tracked[key] ?? []), ...ids])] };
}

/**
 * Plan a preview cleanup: only ids this script recorded for that account.
 * With dryRun, nothing should be deleted and the record stays as it is.
 * @param {Object} tracked - Current record, keyed by lowercased email.
 * @param {string} email - The --preview-as account.
 * @param {Array<string>} deletedIds - Ids actually deleted (empty on a dry run).
 * @returns {{ ids: Array<string>, remaining: Object }} Ids to delete, and the record after deleting them.
 */
export function planPreviewCleanup(tracked, email, deletedIds = []) {
  const key = email.trim().toLowerCase();
  const ids = tracked[key] ?? [];
  const gone = new Set(deletedIds);
  const left = ids.filter((id) => !gone.has(id));
  const remaining = { ...tracked };
  if (left.length) remaining[key] = left;
  else delete remaining[key];
  return { ids, remaining };
}

