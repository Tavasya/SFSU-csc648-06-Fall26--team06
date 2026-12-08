# Student calendar

Route: `/calendar` (page title: Your calendar). A week view of the signed-in student's saved and RSVP'd events, based on the Figma frame "11 · My Events Calendar". Class schedule blocks come from the student's saved schedule (see [Class schedule](#class-schedule)).

Copy `.env.example` to `.env.local` and supply the Supabase URL and publishable key. Run `npm ci`, then `npm run dev`.

## Where the data comes from

The calendar reads two existing student endpoints (see [student-features.md](student-features.md)). No new tables, migrations or API routes.

| Endpoint | Used for |
| --- | --- |
| GET `/api/users/me/saved-events` | Saved events (`{ events }`) |
| GET `/api/users/me/rsvps` | RSVPs with their joined event (`{ rsvps: [{ status, events }] }`) |

Both load in the browser with `useStudentData`, so signed-out visitors, loading and errors use the same `DataState` messages as the Saved page.

An event that is both saved and RSVP'd shows once, as its RSVP, with a small bookmark marker. Not Attending RSVPs are hidden unless the event is also saved. Cancelled events are hidden until the student turns on the Cancelled filter (see below). Hiding them doesn't change their saves or RSVP history.

## What the calendar shows

| Block | Style | Clicking it |
| --- | --- | --- |
| Commitment (class, work, practice or other schedule entry) | Gray, read-only | Nothing |
| Saved | Dashed purple outline | Opens the event page |
| RSVP'd (Attending) | Solid purple | Opens the event page |
| Interested | Light purple | Opens the event page |
| Cancelled (only with the Cancelled filter on) | Gray, faded and striped, with a red "Cancelled" tag | Opens the event page |
| Overlaps your schedule | Yellow outline on the event | Opens the event page |

Every style has an entry in the legend above the calendar.

- Weeks run Monday to Sunday in campus time (America/Los_Angeles), whatever the viewer's time zone.
- The grid shows the full day (12 AM – 12 AM) and scrolls. The current week opens an hour before now; other weeks open at 9 AM, or earlier if a block starts earlier. Events that run past midnight are split across both days.
- Overlapping blocks are shown side by side, never hidden. An event that overlaps a class, shift or other commitment on the same day gets a yellow outline and "Overlaps your schedule" in its tooltip (`markScheduleOverlaps`). Touching edges don't count, and cancelled events are never flagged.
- **Show on calendar** filters: Attending, Interested, Saved and Cancelled. The first three are on by default and Cancelled is off. A saved event you RSVP'd to shows as its RSVP while that filter is on, and as Saved when only Saved is on. Cancelled events show only while Cancelled is on, whatever else is selected (`calendarDisplay`). **Reset** restores the default.
- Today is highlighted, with a gold line at the current time.
- Previous and next arrows change the week; Today returns to the current week.
- With nothing saved or RSVP'd, the page says "Nothing on your calendar yet" and links to Explore. With nothing in the current week, it offers to jump to the next week that has an event.
- On phones (800px and narrower) the calendar shows one day at a time with a day picker above it.

## Code

- `app/(platform)/calendar/page.js`: the route; renders `CalendarView`.
- `components/calendar/CalendarView.js`: loads the data and draws the week (Client Component).
- `components/calendar/calendar.css`: calendar styles, all scoped to `.ga-calendar-*`.
- `lib/calendar/week.js`: plain functions for week math, Pacific time, turning events and classes into blocks, and the side-by-side layout. They have no React or imports and are tested in `tests/calendar.test.mjs` (`npm test`).

## Class schedule

Classes come from the schedule scanner (`/schedule`), which saves them and returns them from GET `/api/users/me/schedule` as:

```json
{ "classes": [{ "id": "…", "name": "CSC 648", "days": "Mon, Wed", "startTime": "14:00", "endTime": "15:15" }] }
```

`days` uses Mon–Sun separated by commas, and times are 24-hour `HH:mm`. `classBlocks()` in `lib/calendar/week.js` turns these into blocks and skips entries with missing or invalid times.

`useClasses()` at the top of `CalendarView.js` loads this endpoint with `useStudentData` and returns `data.classes`. If the schedule can't load, the calendar still shows saved and RSVP'd events.

## Verification

1. Sign in as a student, open an event, and choose Save event. Open another event and choose Attending, and a third and choose Interested.
2. Open Your calendar: each event appears on its day and time with the matching style, and clicking one opens its event page.
3. Change one RSVP to Not Attending: the event disappears unless it is also saved.
4. Use the arrows to move between weeks and Today to come back.
5. Upload and save a schedule at `/schedule`, then open Your calendar: each class appears as a gray block on its meeting days and times, and clicking it does nothing.
6. Narrow the window below 800px: the day picker appears and the page does not scroll sideways.
7. Run `npm test`.
8. Add a class that overlaps an RSVP'd event: the event gets a yellow outline. Turn off Attending: it disappears, or shows as Saved if it's also saved.
9. Cancel an event you RSVP'd to (as its host): it disappears from the calendar. Turn on Cancelled: it appears gray and striped. Reset hides it again.
