# Host event management

Routes: `/host/events`, `/host/events/new`, `/host/events/[eventId]/edit`, `/host/events/[eventId]/preview`, `/host/events/[eventId]/attendees`, `/host/attendees`. Students see published events on `/events` and `/events/[eventId]`.

Copy `.env.example` to `.env.local` and supply the Supabase URL and publishable key. Run `npm ci`, then `npm run dev`.

## Event ownership

Every signed-in user can create events. Creating an event makes that user its host, identified by `events.host_id`, which references `auth.users.id`. No administrator approval is required. The organizer dashboard lists only the user's own events. Editing, publishing, deletion and image uploads retain ownership checks in APIs and RLS. Student/organizer navigation does not change permissions. The legacy `hosts` table is kept as a fallback for organizer names: event pages use the organizer's public profile name first (`loadHostNames` in `lib/map/page-data.js`).

## API contract

- GET/POST `/api/host/events`: list own events / create draft. Each listed event includes `engagement: { saves, attending, interested }` (or `null` if the counts could not be loaded).
- GET/PATCH/DELETE `/api/host/events/:eventId`: fetch, update, delete own event. Only drafts can be deleted; published events are cancelled instead.
- POST `/api/host/events/:eventId/publish`: validate and publish.
- POST `/api/host/events/:eventId/cancel`: cancel own published event with a confirmation and a 10–1000 character message. The event keeps its details, shows a cancellation notice, leaves listings and recommendations, and students who saved or RSVP'd are notified.
- GET `/api/events` and `/api/events/:eventId`: published events only.

Event fields: `id`, `host_id`, `title`, `description`, `start_date_time`, `end_date_time`, `location_id`, `room_number`, `category_ids`, `contact_email`, `capacity`, `admission_type`, `audience`, `rsvp_required`, `wheelchair_accessible`, `asl_available`, `cover_path`, `publication_status`, `status`, timestamps. Times are UTC in storage, Pacific in the form. Categories are a UUID array; teammates should use `category_ids` for matching. A normalized join table can replace this once the shared schema is agreed.

All mutations verify the authenticated user and event ownership. RLS separately restricts event ownership; drafts and private images remain private. No service-role key is used. Cover storage is private, JPG/PNG only, at most 5 MB. Images are rendered using short-lived signed URLs.

The unused legacy `public.Users` table was removed; accounts remain in `auth.users`. Locations/categories are team-editable reference data. Recurring events and payment collection are not supported: paid events are labeled Paid, and payment happens outside GatorAid.

## Saves and RSVP counts

Hosts see how many people saved or RSVP'd to their own events: on the Your events dashboard (RSVPs and Saves cards, and per event in the table) and in `GET /api/host/events`. Saves and RSVPs stay private to each student (owner-only RLS); the `event_engagement(event_ids)` database function (`20261020130000_host_event_engagement.sql`) returns counts only, never who, and only for events the signed-in user hosts. `lib/events/engagement.js` loads them for both the page and the API.

Validation: `npm run lint`, `npm run build`, `node --test tests/event-validation.test.mjs`. Check owner/non-owner permissions, draft visibility, publishing, editing, deletion and uploads using real test accounts.

## Campus location catalog

The additive `official_campus_locations` migration preserves existing location IDs and expands the reference data to 76 public main-campus locations with 639 room/space suggestions. `lib/events/campus-locations.json` stores the source-backed snapshot checked October 12, 2026. Location columns include `location_kind`, `building_code`, `room_suggestions`, `source_url`, and `room_source_url`. Existing location RLS and grants still apply.

The create/edit form has a search box that narrows the Campus location list by name or code, with help text that says how many locations match, and a room datalist for the selected location. Changing the location clears the room. Free text remains supported because the public directories are not exhaustive. These entries describe event locations and do not reserve rooms or report availability. Downtown entries are excluded. The Student Center handbook and outdoor venue manual are older sources; verify booking details with the linked official office.

Sources: [campus directory](https://maps.sfsu.edu/), [classroom directory](https://classrooms.sfsu.edu/rooms), [library floor maps](https://library.sfsu.edu/floor-maps), [conference centers](https://ces.sfsu.edu/conference-centers), [AS handbook](https://asi.sfsu.edu/wp-content/uploads/2021/08/Associated-Students-Event-Services-Handbook.pdf), [outdoor venues manual](https://activities.sfsu.edu/sites/default/files/documents/RSO%20Manual%202023_sfsu.pdf).

## Who's attending

The RSVPs card on Your events opens `/host/attendees`: students RSVP'd attending each of your published events, split into Upcoming and Past and grouped by month. Each event's **View attendees** opens `/host/events/[eventId]/attendees`; selecting a student (`?person=`) shows only their avatar and shared details. Both come from the `host_event_attendees` function, which returns rows only to the event's host. Interested RSVPs and saves stay private.

## Attendee demographics

The **Attendee demographics** card on Your events (`components/gatoraid/Demographics.js`) shows academic year and major as bar charts, from `host_demographics()`. Each event's attendees page shows the same card for that event, from `host_event_demographics(p_event)`.

- Only students RSVP'd attending **active** events count: published, not cancelled and not yet ended.
- Only students with a public profile are broken down, down to a single student. A `Private` row counts attending students with private profiles, shown as a note; they still count as RSVPs everywhere else.
- Counts only, never names.

Migrations: `20261208000000_host_demographics_min_one.sql`, then `20261209000000_demographics_active_events.sql`. Until they're applied the card says a database update is needed.

To preview the card with sample data locally, open `/host/events?preview=demographics` or `/host/events/[eventId]/attendees?preview=demographics`. The preview is ignored in production.

## Organizer profiles

`/organizers/[hostId]` shows the organizer's avatar, their name and details if their profile is public (`organizer_profile` function), and their upcoming published events as cards, soonest first. Event pages show the organizer's public name instead of "GatorAid organizer" and link here.
