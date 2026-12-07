/**
 * Public interfaces supporting R2.2.
 * @module lib/events/sort
 */
/*
 * lib/events/sort.js
 *
 * Sort orders for the event lists on Explore and For you
 * (components/gatoraid/EventSearch.js). No imports, so it can be tested on
 * its own. Events only store free or paid (no price), so "cost" sorts put
 * free or paid events first. Ties fall back to date order: upcoming events
 * first (soonest at the top), then past events (most recent first), so lists
 * that mix both, like Your plans, keep old events at the bottom.
 * sortNote() explains when a sort can't change the order (say, "Cost: paid
 * first" when every event is free), so the list doesn't look broken.
 */

// Options shown in the Sort menu. "match" and "fits" only appear when the list
// knows the student's interests or schedule.
export const SORT_OPTIONS = [
  { id: "match", label: "Best match for your interests", needs: "interests" },
  { id: "fits", label: "Fits your schedule first", needs: "schedule" },
  { id: "soonest", label: "Date: soonest first" },
  { id: "latest", label: "Date: latest first" },
  { id: "az", label: "Title: A to Z" },
  { id: "za", label: "Title: Z to A" },
  { id: "free", label: "Cost: free first" },
  { id: "paid", label: "Cost: paid first" },
  { id: "newest", label: "Recently added" },
  { id: "popular", label: "Most popular", needs: "popularity" },
];

const time = (value) => new Date(value).getTime() || 0;
const sharedCount = (event, interests) => (event.category_ids ?? []).filter((id) => interests.has(id)).length;

/**
 * The share of the student's interests an event matches, as a whole percent.
 * @function matchPercent
 * @memberof module:lib/events/sort
 * @static
 * @param {Object} event - Event with category_ids.
 * @param {Array<string>} interestIds - The student's interest category IDs.
 * @returns {number} 0 to 100.
 */
export function matchPercent(event, interestIds = []) {
  if (!interestIds.length) return 0;
  return Math.round((sharedCount(event, new Set(interestIds)) / interestIds.length) * 100);
}
const bySoonest = (a, b) => time(a.start_date_time) - time(b.start_date_time);
const isPast = (event, now) => time(event.end_date_time ?? event.start_date_time) < now;
// Upcoming events soonest first, then past events most recent first.
const byDate = (now) => (a, b) => {
  const pastA = isPast(a, now);
  const pastB = isPast(b, now);
  if (pastA !== pastB) return pastA ? 1 : -1;
  return pastA ? -bySoonest(a, b) : bySoonest(a, b);
};
const title = (event) => String(event.title ?? "");
const isFree = (event) => (event.admission_type === "free" ? 0 : 1);

// options.interestIds: the student's interest category ids (for "match")
// options.fits(event): true when the event fits the student's schedule (for "fits")
// options.now: the current time in ms, which splits upcoming from past events
/**
 * Return a sorted copy of events using the requested order, breaking ties by soonest start.
 * @function sortEvents
 * @memberof module:lib/events/sort
 * @static
 * @param {Array<Object>} events - Events to transform or display.
 * @param {string} sort - Requested sort option ID.
 * @param {Object} [options] - Grouped function options.
 * @param {*} [options.interestIds] - Selected interest category IDs.
 * @param {function} [options.fits] - Callback checking whether an event fits the schedule.
 * @param {number} [options.now] - Current time in ms; past events sort after upcoming ones.
 * @returns {Array<Object>} A newly sorted event array; the input array is not mutated.
 */
export function sortEvents(events, sort, { interestIds = [], fits = () => false, now = Date.now() } = {}) {
  const interests = new Set(interestIds);
  const shared = (event) => sharedCount(event, interests);

  const compare = {
    match: (a, b) => shared(b) - shared(a),
    fits: (a, b) => Number(fits(b)) - Number(fits(a)),
    soonest: () => 0,
    latest: (a, b) => -bySoonest(a, b),
    az: (a, b) => title(a).localeCompare(title(b), undefined, { sensitivity: "base" }),
    za: (a, b) => title(b).localeCompare(title(a), undefined, { sensitivity: "base" }),
    free: (a, b) => isFree(a) - isFree(b),
    paid: (a, b) => isFree(b) - isFree(a),
    newest: (a, b) => time(b.created_at) - time(a.created_at),
    popular: (a, b) => (b.popularity_score ?? 0) - (a.popularity_score ?? 0),
  }[sort] ?? (() => 0);

  const tiebreak = byDate(now);
  return [...events].sort((a, b) => compare(a, b) || tiebreak(a, b));
}

// A short message when every event ties on the chosen sort, or null.
/**
 * Explain when all events tie on the selected sort, or return null when no explanation is needed.
 * @function sortNote
 * @memberof module:lib/events/sort
 * @static
 * @param {Array<Object>} events - Events to transform or display.
 * @param {string} sort - Requested sort option ID.
 * @param {Object} [options] - Grouped function options.
 * @param {*} [options.interestIds] - Selected interest category IDs.
 * @param {function} [options.fits] - Callback checking whether an event fits the schedule.
 * @returns {?string} A tie explanation or null.
 */
export function sortNote(events, sort, { interestIds = [], fits = () => false } = {}) {
  if (events.length < 2) return null;
  const same = (key) => new Set(events.map(key)).size === 1;
  const fallback = ", so this sort doesn't change the order. Showing soonest first.";

  if ((sort === "free" || sort === "paid") && same(isFree)) {
    return `All of these events are ${isFree(events[0]) ? "paid" : "free"}${fallback}`;
  }
  if (sort === "fits" && same((event) => Boolean(fits(event)))) {
    return `${fits(events[0]) ? "All" : "None"} of these events fit your schedule${fallback}`;
  }
  if (sort === "match") {
    const interests = new Set(interestIds);
    if (same((event) => (event.category_ids ?? []).filter((id) => interests.has(id)).length)) {
      return `These events match your interests equally${fallback}`;
    }
  }
  return null;
}
