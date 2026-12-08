/**
 * Public interfaces supporting R9.4.
 * @module lib/schedule/conflicts
 */

const TIME_ZONE = "America/Los_Angeles";

const formatter = new Intl.DateTimeFormat("en-US", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  weekday: "short",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function localParts(date) {
  const parts = Object.fromEntries(
    formatter.formatToParts(date).map((part) => [
      part.type,
      part.value,
    ])
  );

  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    day: parts.weekday,
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
  };
}

// The next midnight in campus time after `date`. Days aren't always 24 hours:
// spring forward has 23 and fall back has 25, so a first guess of "24 hours
// minus the time so far today" can be an hour off. Correct it with the
// campus clock: if the guess is past midnight, step back to it; if it's
// still the same day, step forward to it.
function nextCampusMidnight(date) {
  const today = localParts(date);
  let guess = new Date(date.getTime() + (24 * 60 - today.minutes) * 60000);
  const landed = localParts(guess);
  if (landed.date === today.date) guess = new Date(guess.getTime() + (24 * 60 - landed.minutes) * 60000);
  else guess = new Date(guess.getTime() - landed.minutes * 60000);
  return guess;
}

// Longest event (in campus days) that is compared with the schedule.
const MAX_EVENT_DAYS = 7;

function timeToMinutes(value) {
  if (typeof value !== "string") return null;

  const match = value.match(/^(\d{2}):(\d{2})(?::\d{2})?$/);

  if (!match) return null;

  const hours = Number(match[1]);
  const minutes = Number(match[2]);

  if (hours > 23 || minutes > 59) return null;

  return hours * 60 + minutes;
}

function classDays(course) {
  if (Array.isArray(course.meeting_days)) {
    return course.meeting_days;
  }

  if (typeof course.days === "string") {
    return course.days.split(",").map((day) => day.trim());
  }

  return [];
}

/**
 * Compare an event with saved commitments in Pacific time; unreadable class entries are skipped; events past midnight are checked on each day they cover (up to a week).
 * @function getScheduleAvailability
 * @memberof module:lib/schedule/conflicts
 * @static
 * @param {Object} event - Event record with start/end timestamps and applicable display/filter fields.
 * @param {Array<Object>} classes - Saved commitments using either database fields or scanner name/days/startTime/endTime fields.
 * @returns {Object} A status of available, conflict or unknown, plus the original conflicting class entries.
 */
export function getScheduleAvailability(event, classes) {
  if (!Array.isArray(classes) || classes.length === 0) {
    return {
      status: "unknown",
      conflicts: [],
    };
  }

  if (!event?.start_date_time || !event?.end_date_time) {
    return {
      status: "unknown",
      conflicts: [],
    };
  }

  const start = new Date(event.start_date_time);
  const end = new Date(event.end_date_time);

  if (
    Number.isNaN(start.getTime()) ||
    Number.isNaN(end.getTime()) ||
    end <= start
  ) {
    return {
      status: "unknown",
      conflicts: [],
    };
  }

  // Check each campus day the event covers, so an event that runs past
  // midnight is compared with commitments on both days.
  const segments = [];
  const endLocal = localParts(end);
  let cursor = start;
  while (cursor < end) {
    const local = localParts(cursor);
    const lastDay = local.date === endLocal.date;
    segments.push({ day: local.day, from: local.minutes, to: lastDay ? endLocal.minutes : 24 * 60 });
    if (lastDay || segments.length > MAX_EVENT_DAYS) break;
    // Jump to the next campus midnight (correct across daylight saving).
    cursor = nextCampusMidnight(cursor);
  }
  // Events longer than MAX_EVENT_DAYS (multi-week festivals) stay unknown.
  if (segments.length > MAX_EVENT_DAYS) {
    return {
      status: "unknown",
      conflicts: [],
    };
  }

  const conflicts = classes.filter((course) => {
    const classStart = timeToMinutes(
      course.start_time || course.startTime
    );

    const classEnd = timeToMinutes(
      course.end_time || course.endTime
    );

    if (classStart === null || classEnd === null) {
      return false;
    }

    const days = classDays(course);
    return segments.some(
      (segment) =>
        days.includes(segment.day) &&
        segment.from < classEnd &&
        segment.to > classStart
    );
  });

  return {
    status: conflicts.length > 0 ? "conflict" : "available",
    conflicts,
  };
}
