"use client";
/*
 * components/calendar/CalendarView.js  —  the /calendar page
 *
 * A week view of the student's saved and RSVP'd events. Events load from 
 * GET /api/users/me/saved-events and GET /api/users/me/rsvps. 
 * The week math and layout live in lib/calendar/week.js.
 *
 */

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Bookmark,
  Briefcase,
  CalendarClock,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Info,
  Star,
  Users,
} from "lucide-react";
import DataState from "@/components/student/DataState";
import { useStudentData } from "@/components/student/useStudentData";
import { scheduleKindLabel } from "@/lib/schedule/kinds";
import {
  classBlocks,
  CALENDAR_FILTERS,
  calendarDisplay,
  eventBlocks,
  formatMinutes,
  layoutDay,
  markScheduleOverlaps,
  mergeStudentEvents,
  scrollHour,
  toPacific,
  weekDays,
  weekLabel,
  weekStart,
  addDays,
} from "@/lib/calendar/week";
import "./calendar.css";

const HOUR_HEIGHT = 52; // px per hour row
const HOURS = Array.from({ length: 24 }, (_, i) => i);

// The student's class schedule ({ name, days, startTime, endTime }[]).
function useClasses() {
  const { data } = useStudentData("/api/users/me/schedule");
  return data?.classes ?? [];
}

const KIND = {
  saved: { label: "Saved", Icon: Bookmark },
  attending: { label: "Attending", Icon: CircleCheck },
  interested: { label: "Interested", Icon: Star },
};

// Schedule entries are tagged with their type: Class, Work, Practice or club, Other.
const SCHEDULE_ICONS = { class: BookOpen, work: Briefcase, practice: Users, other: CalendarClock };

export default function CalendarView() {
  const saved = useStudentData("/api/users/me/saved-events");
  const rsvps = useStudentData("/api/users/me/rsvps");
  const classes = useClasses();

  const [today] = useState(() => toPacific(Date.now()));
  const [start, setStart] = useState(() => weekStart(today.day));
  const [selectedDay, setSelectedDay] = useState(today.day);
  // Cancelled events are hidden until the student turns them on.
  const DEFAULT_FILTERS = { attending: true, interested: true, saved: true, cancelled: false };
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const isDefault = Object.entries(DEFAULT_FILTERS).every(([id, on]) => filters[id] === on);

  const loading = saved.loading || rsvps.loading;
  const error = saved.error || rsvps.error;
  const retry = () => {
    saved.retry();
    rsvps.retry();
  };

  const allEvents = useMemo(
    () =>
      loading || error
        ? []
        : eventBlocks(mergeStudentEvents(saved.data.events, rsvps.data.rsvps)),
    [loading, error, saved.data, rsvps.data],
  );

  // A saved RSVP belongs to both categories but is rendered only once.
  const visibleEvents = useMemo(() => allEvents.map((block) => calendarDisplay(block, filters)).filter(Boolean), [allEvents, filters]);
  const days = useMemo(() => weekDays(start), [start]);
  const weekBlocks = useMemo(() => {
    const inWeek = visibleEvents.filter((b) => b.day >= start && b.day <= days[6].key);
    return markScheduleOverlaps([...inWeek, ...classBlocks(classes, days)]);
  }, [visibleEvents, classes, days, start]);

  // Open the grid near the current time (this week) or the first block.
  const gridRef = useRef(null);
  const isThisWeek = start === weekStart(today.day);
  const openHour = scrollHour(weekBlocks, isThisWeek ? today.minutes : null);
  useEffect(() => {
    if (gridRef.current) gridRef.current.scrollTop = openHour * HOUR_HEIGHT;
  }, [openHour, start, loading]);

  // The next week with an event, for the "nothing this week" message.
  const nextEventDay = visibleEvents
    .map((b) => b.day)
    .filter((day) => day > days[6].key)
    .sort()[0];

  function goToWeek(newStart) {
    setStart(newStart);
    setSelectedDay(newStart === weekStart(today.day) ? today.day : newStart);
  }

  return (
    <div className="ga-calendar">
      <div className="ga-heading">
        <div>
          <h1>Your calendar</h1>
          <p className="ga-muted">Your RSVPs, saved events, classes, work and other commitments in one week.</p>
        </div>
        <Link className="ga-button secondary" href="/events">
          Explore events
        </Link>
      </div>

      {loading || error ? (
        <DataState loading={loading} error={error} retry={retry} />
      ) : (
        <>
          <div className="ga-calendar-toolbar">
            <div className="ga-calendar-nav">
              <button
                className="ga-calendar-arrow"
                onClick={() => goToWeek(addDays(start, -7))}
                aria-label="Previous week"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                className="ga-calendar-arrow"
                onClick={() => goToWeek(addDays(start, 7))}
                aria-label="Next week"
              >
                <ChevronRight size={16} />
              </button>
              <h2>{weekLabel(start)}</h2>
              {!isThisWeek && (
                <button className="ga-button secondary" onClick={() => goToWeek(weekStart(today.day))}>
                  Today
                </button>
              )}
            </div>
            <ul className="ga-calendar-legend" aria-label="Legend">
              <li><span className="ga-calendar-swatch is-class" />Your schedule (classes, work and more)</li>
              <li><span className="ga-calendar-swatch is-attending" />Attending</li>
              <li><span className="ga-calendar-swatch is-interested" />Interested</li>
              <li><span className="ga-calendar-swatch is-saved" />Saved</li>
              <li><span className="ga-calendar-swatch is-cancelled" />Cancelled</li>
              <li><span className="ga-calendar-swatch is-conflict" />Overlaps your schedule</li>
            </ul>
          </div>

          <fieldset className="ga-calendar-filters">
            <legend>Show on calendar</legend>
            {CALENDAR_FILTERS.map(({ id, label }) => (
              <label key={id}>
                <input type="checkbox" checked={filters[id]} onChange={(event) => setFilters({ ...filters, [id]: event.target.checked })} /> {label}
              </label>
            ))}
            <button type="button" className="ga-button secondary" disabled={isDefault} onClick={() => setFilters(DEFAULT_FILTERS)}>Reset</button>
          </fieldset>

          {/* Phones show one day at a time. This strip picks the day. */}
          <div className="ga-calendar-daystrip" role="tablist" aria-label="Day">
            {days.map((day) => (
              <button
                key={day.key}
                role="tab"
                aria-selected={day.key === selectedDay}
                className={day.key === today.day ? "is-today" : ""}
                onClick={() => setSelectedDay(day.key)}
              >
                <small>{day.name.slice(0, 1)}</small>
                <strong>{day.date}</strong>
              </button>
            ))}
          </div>

          <div className="ga-calendar-frame">
            <div className="ga-calendar-grid" ref={gridRef}>
              <div className="ga-calendar-corner" />
              {days.map((day) => (
                <div
                  key={day.key}
                  className={
                    "ga-calendar-dayhead" +
                    (day.key === today.day ? " is-today" : "") +
                    (day.key === selectedDay ? " is-selected" : "")
                  }
                >
                  {day.name} {day.date}
                </div>
              ))}

              <div className="ga-calendar-times" style={{ height: HOURS.length * HOUR_HEIGHT }}>
                {HOURS.map((hour) => (
                  <span key={hour} style={{ top: hour * HOUR_HEIGHT }}>
                    {formatMinutes(hour * 60)}
                  </span>
                ))}
              </div>

              {days.map((day) => (
                <div
                  key={day.key}
                  className={"ga-calendar-col" + (day.key === selectedDay ? " is-selected" : "")}
                  style={{ height: HOURS.length * HOUR_HEIGHT, "--hour": `${HOUR_HEIGHT}px` }}
                >
                  {day.key === today.day && (
                    <div
                      className="ga-calendar-now"
                      style={{ top: (today.minutes / 60) * HOUR_HEIGHT }}
                      aria-hidden="true"
                    />
                  )}
                  {layoutDay(weekBlocks.filter((b) => b.day === day.key)).map((block) => (
                    <CalendarBlock key={block.id} block={block} />
                  ))}
                </div>
              ))}
            </div>

            {weekBlocks.length === 0 && (
              <div className="ga-calendar-empty">
                <CalendarDays size={28} />
                {allEvents.length === 0 ? (
                  <>
                    <h2>Nothing on your calendar yet</h2>
                    <p className="ga-muted">
                      Save or RSVP to events and they&apos;ll show up here.
                    </p>
                    <Link className="ga-button" href="/events">
                      Explore events
                    </Link>
                  </>
                ) : (
                  <>
                    <h2>Nothing matches this week</h2>
                    {nextEventDay && (
                      <button className="ga-button secondary" onClick={() => goToWeek(weekStart(nextEventDay))}>
                        Jump to your next event
                      </button>
                    )}
                  </>
                )}
              </div>
            )}
          </div>

          <aside className="ga-calendar-note">
            <Info size={18} />
            <div>
              <strong>Your classes, work and other commitments come from your schedule</strong>
              <p className="ga-muted">
                Schedule blocks are read-only here. Overlaps are shown side by side, never blocked.
              </p>
            </div>
            <Link href="/schedule">
              Manage schedule <ArrowRight size={14} />
            </Link>
          </aside>
        </>
      )}
    </div>
  );
}

function CalendarBlock({ block }) {
  // "class", "saved", "attending" or "interested"
  const variant = block.kind === "rsvp" ? block.rsvpStatus : block.kind;
  const kind =
    variant === "class"
      ? { label: scheduleKindLabel(block.scheduleKind), Icon: SCHEDULE_ICONS[block.scheduleKind] ?? BookOpen }
      : KIND[variant] ?? KIND.saved;
  const style = {
    top: (block.start / 60) * HOUR_HEIGHT,
    height: Math.max(((block.end - block.start) / 60) * HOUR_HEIGHT, 24),
    left: `calc(${(block.lane / block.lanes) * 100}% + 2px)`,
    width: `calc(${100 / block.lanes}% - 4px)`,
  };
  const className =
    "ga-calendar-block is-" + (variant === "attending" ? "rsvp" : variant) +
    (block.cancelled ? " is-cancelled" : "") +
    (block.conflict ? " has-conflict" : "");
  const title = [block.cancelled && "Cancelled", block.title, block.timeLabel, block.place, block.conflict && "Overlaps your schedule"].filter(Boolean).join(" · ");
  const content = (
    <>
      <span className="ga-calendar-tag">
        <kind.Icon size={12} />
        {block.cancelled ? "Cancelled" : kind.label}
        {/* Saved events drawn as Attending or Interested keep a bookmark. */}
        {block.saved && block.kind === "rsvp" && (
          <span className="ga-calendar-saved-mark" title="Also saved">
            <Bookmark size={11} aria-label="Saved" />
          </span>
        )}
      </span>
      <strong>{block.title}</strong>
      <small>
        {block.timeLabel}
        {block.place ? ` · ${block.place}` : ""}
      </small>
    </>
  );

  // Classes are read-only. Events open their details page.
  return block.kind === "class" ? (
    <div className={className} style={style} title={title}>
      {content}
    </div>
  ) : (
    <Link className={className} style={style} title={title} href={`/events/${block.eventId}`}>
      {content}
    </Link>
  );
}
