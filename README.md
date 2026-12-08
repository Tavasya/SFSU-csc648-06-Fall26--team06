# GatorAid

**Campus event discovery for San Francisco State University: find what's happening, see where it is, and step inside the room before you go.**

**Live site:** https://sfsu-csc648-06-fall26-team06-three.vercel.app

**Course:** CSC 648/848 Software Engineering · Section 6 · Team 6 · Fall 2026

**Final demo slides:** [GatorAid Demo (PDF)](milestones/m5/GatorAid%20Demo.pdf) · **M5 report:** [PDF](milestones/m5/CSC%20648-848%20M5%20Section%206%20Team%206.pdf)

![A student searches Explore for "showcase", opens the GDC End-Of-Semester Showcase, saves it and RSVPs Attending, then opens the SCI 213 3D scan, where attendees appear as avatars](docs/images/gatoraid-explore-rsvp.gif)

---

## Contents

- [Project Overview](#project-overview)
- [Team](#team)
- [Milestones](#milestones)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Software Architecture](#software-architecture)
- [Repository Layout](#repository-layout)
- [Routes](#routes)
- [Frontend](#frontend)
- [Backend](#backend)
- [Database](#database)
- [Local Setup](#local-setup)
- [Testing](#testing)
- [Git Workflow](#git-workflow)
- [Deployment](#deployment)
- [License](#license)

---

## Project Overview

### The problem

Campus information at SFSU is spread across university websites, department pages, social media and flyers. Students often miss events they would have enjoyed, or don't know where those events are held. Even when a flyer gives the time and the building, it can't tell a student what the room is like: how big it is, how it's laid out, whether it's accessible, or whether it's a space they'd feel comfortable walking into alone. These gaps matter most for new and transfer students who don't know campus yet, and for students who need to check a venue's accessibility ahead of time.

### Our solution

GatorAid is a web app that helps SFSU students discover campus events and find their way to them, all in one place:

- **Discover:** explore and RSVP to events, and get recommendations based on your interests *and* your class schedule.
- **Find:** see every event on an interactive campus map.
- **Step inside:** explore the venue in 3D before you go.
- **Ask:** Allison, our AI assistant, answers questions about events and campus.
- **Connect:** design a 3D avatar, see who's going and message other attendees or the organizer before the event.
- **Host:** any signed-in student can create and publish events, see who's attending and view attendee demographics.

### Niantic 3D scans

What sets GatorAid apart is Niantic's 3D scans. A flyer can tell a student when and where an event is, but not what it will feel like to walk in. Venues are captured with Niantic's Scaniverse and shown in the browser, so students can step inside before they arrive and see the room's size and layout and whether it works for them. By connecting real campus spaces to the events happening in them, GatorAid turns "I might go" into "I know where I'm going."

Those spaces are also social: students who opt in appear as their customizable 3D avatars in room previews, and they can see who else is going and message them before the event starts.

---

## Team

| Team Member | Role |
| --- | --- |
| **Emely Sarceno Bravo** | Team Lead |
| **David Gomez** | Front-End Lead |
| **Kelsey Codilla** | Back-End Lead |
| **Emerson Berido** | Scrum Master |
| **Tavasya Ganpati** | GitHub Master |
| **Phong Nguyen** | AI Lead |

---

### Team communication

| Communication Method | Details |
| --- | --- |
| **Discord** | Primary platform for project updates, technical support, study resources and assignment information. |
| **When2Meet** | Coordinate additional meetings based on team availability. |
| **Soft-Fixed Meeting** | Sundays at 7:00 PM. |
| **Meeting Format** | Virtual meetings. |

## Milestones

| Milestone | Date | Report | What we accomplished |
| --- | --- | --- | --- |
| **M0** | Sep 15, 2026 | [M0 report](milestones/m0/CSC%20648-848%20M0%20section%206%20Team%206.doc) | Formed the team and roles, chose the tech stack, deployed the team About page on Vercel, and set up the repo and Supabase project. |
| **M1** | Sep 29, 2026 | [M1 report](milestones/m1/CSC%20648-848%20M1%20Section%206%20Team%206.doc) | Defined GatorAid: executive summary, personas, use cases, functional and non-functional requirements, and the 2D map → 3D room concept. |
| **M2** | Oct 20, 2026 | [M2 report](milestones/m2/CSC%20648-848%20M2%20Section%206%20Team%206.docx) | Data definitions v2, prioritized requirements, UI mockups and storyboards, high-level architecture and database design, the first end-to-end features (host events, interests, saving, RSVP), 2D interactive map, Explore Events page, For You page, and 3D scans. |
| **M3** | Nov 4, 2026 | [M3 report](milestones/m3/CSC%20648-848%20M3%20Section%206%20Team%206.docx) | Vertical prototype demo: every feature runs UI → API → Supabase with RLS. Added more 3D rooms, AI Schedule Scanner, Calendar, schedule-aware recommendations, and the Allison chatbot, plus an action plan from instructor feedback. |
| **M4** | Nov 22, 2026 | [M4 report](milestones/m4/CSC648-848%20Section%206%20Milestone4%20Team%206.pdf) | Testing & QA: 228 unit tests with CI, integration testing with GitHub Issues, coding style, and generated API documentation. |
| **M5** | Dec 8, 2026 | [M5 report](milestones/m5/CSC%20648-848%20M5%20Section%206%20Team%206.pdf) · [Demo slides](milestones/m5/GatorAid%20Demo.pdf) | Final product and demo: 44 of 45 P1 features implemented, 293 unit tests covering all 45 P1 requirements ([P1 table](milestones/m5/M5-unit-tests-P1.md), [all features](milestones/m5/M5-unit-tests-all-features.md)), and the final demo slides. |

---

## Features

### For students

| Feature | What it does |
| --- | --- |
| **Homepage** | What GatorAid is for, **Popular on campus** (ranked by saves and RSVPs) and **Happening this week** (or the next upcoming events if the week is empty), a campus map preview, a 3D room preview and live project stats. Empty sections show a friendly message instead of disappearing. |
| **Explore events** | Browse every published upcoming event. Search by title, description, building, category or organizer, and filter by date, category, location, accessibility and cost (free or paid). Sort by best match, soonest, latest, most popular, A–Z or newest, and switch between grid and list view. |
| **Event details** | Date, time, location, capacity, spots left, accessibility, contact and description, with a mini map, a link into the 3D room when one exists, and the organizer's name when their profile is public. A status line says whether the event is **Upcoming**, **Happening now** or **Completed**, and cancelled events show a cancellation notice with the host's message instead. |
| **Save & RSVP** | Save events for later and RSVP as Going, Interested or Not going. These are independent of each other. Full events refuse new "Going" RSVPs, and hosts can't RSVP to their own events. After an event, students can mark it as attended. |
| **Your plans** | Tabs for Going, Interested and Not going (upcoming events only), Saved, Attended (past events) and RSVP history (past or cancelled RSVPs). Events you host are left out. Soonest upcoming events first, then past events. Grid or list view. |
| **Interests & For You** | Pick the categories you care about. For You ranks matching events, shows a match percentage and why each one was recommended, and labels each event "Fits your schedule" (green) or "Doesn't fit your schedule" (red). |
| **AI Schedule Scanner** | Upload a photo or screenshot of your schedule (PNG, JPG or WebP, up to 5 MB). Gemini extracts it into classes, work shifts, practices or other commitments. You review and confirm, and it's saved to your account. |
| **Schedule-aware events** | "Fits my schedule" filter, conflict labels on events (including events that run past midnight), and a reminder before you RSVP to something that overlaps a commitment. |
| **Your calendar** | A week view of your events and commitments. Filter by Attending, Interested, Saved and Cancelled. Cancelled events are hidden by default and, when shown, appear gray and striped. Saved events you also RSVP'd to keep a bookmark marker, and events that overlap a commitment are outlined in yellow. Each style is in the legend. |
| **Allison (AI assistant)** | Ask about campus events, locations and how to use GatorAid. Answers come from live GatorAid data and link to real events. Allison can also summarize or compare events. |
| **Campus map** | A to-scale 2D SFSU map built from OpenStreetMap data. Buildings with upcoming events are highlighted, and you can filter events by time and category, then save or RSVP from the map. |
| **3D room exploration** | Rooms scanned with Scaniverse open in the browser as a Unity WebGL scene, reached from the map or an event page. |
| **Email notifications** | Optional emails when a saved or RSVP'd event is cancelled or updated, and reminders before it starts. Each type can be turned off in your profile. |
| **Profile** | Name, academic year, major and optional gender, interests, privacy and notification settings, and appearance, with a sticky save bar. |
| **Dark mode & accessibility** | Light and dark themes, keyboard-friendly navigation, and dedicated Accessibility, Privacy and FAQ pages. |

### Meet attendees before the event

| Feature | What it does |
| --- | --- |
| **Customizable 3D avatars** | Choose a body shape, skin tone, hair color, top color and pants color (up to 12 colors each) on your profile, with a live 3D preview you can rotate. |
| **Avatars in 3D rooms** | In a venue's 3D room (Unity), students RSVP'd Going appear as their avatars, so you can see who's coming. Selecting an avatar opens that person's profile, within their privacy settings. |
| **Profile sharing** | Off by default. When on, your name, academic year and major appear on your organizer profile and to organizers and other opted-in attendees. Your avatar is always visible, and your email is never shared. |
| **Attendee connections** | Off by default. When on and you RSVP Going, other opted-in attendees of the same event can find your profile and message you. |
| **Organizer profiles** | Each event links to its organizer's profile: their avatar, details (if shared) and upcoming events as clickable cards. |
| **Messaging** | Private conversations with other opted-in attendees or an event's organizer, in a Messages inbox that updates in real time. Messages show Delivered or Read, and the inbox shows an unread count per conversation. |

### For hosts (any signed-in student)

| Feature | What it does |
| --- | --- |
| **Create events** | Title, description, date/time, campus building and room (76 SFSU locations with room suggestions, and a search box that narrows the location list), categories, capacity, admission (free or paid), accessibility, contact info and a cover image. |
| **Draft → preview → publish** | Events start as private drafts. Hosts preview them exactly as students will see them, then publish. |
| **Edit, cancel & delete** | Hosts can edit and cancel only their own events. Drafts can also be deleted; published events are cancelled instead, so students who saved or RSVP'd keep a record. |
| **Your events dashboard** | Each event's status plus RSVP and save counts. The Upcoming, Drafts and RSVPs cards are clickable, and the dashboard also summarizes your own plans as a student. |
| **Who's attending** | Students RSVP'd Going to each of your published events, grouped by month into upcoming and past. Select a student to see their avatar and shared details. Interested RSVPs and saves stay private: hosts only see who is attending. |
| **Attendee demographics** | Bar charts of academic year and major across your active events, and per event on its attendees page. Only students with public profiles are included, and the card notes how many attending students keep theirs private. Counts only, never names. |
| **Cancel with a message** | Cancelling an event notifies students who saved or RSVP'd to it. |

### Design (Figma)

The full UI design for every feature above, including the 3D avatar and messaging screens, is in Figma:

| Page | What's there |
| --- | --- |
| [Wireframes](https://www.figma.com/design/RauwJQUtWwn20Z55nT2ZdZ/GatorAid-V2?node-id=2007-2) | Low-fidelity layouts for every screen, with annotations |
| [Mockups](https://www.figma.com/design/RauwJQUtWwn20Z55nT2ZdZ/GatorAid-V2?node-id=2007-3) | High-fidelity desktop and phone screens built from the GatorAid design system |
| [Prototype](https://www.figma.com/design/RauwJQUtWwn20Z55nT2ZdZ/GatorAid-V2?node-id=2007-4) | Clickable desktop and phone flows (press Present and pick a flow) |
| [User Flows](https://www.figma.com/design/RauwJQUtWwn20Z55nT2ZdZ/GatorAid-V2?node-id=2007-5) | How students and hosts get from start to finish in each task |

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | **Next.js 16** (App Router, server components, route handlers) |
| UI | **React 19**, **Tailwind CSS v4**, lucide-react icons |
| Database & auth | **Supabase** (managed PostgreSQL, Supabase Auth, Row-Level Security, Storage) |
| AI | **Google Gemini API** (`@google/genai`) for Allison and the Schedule Scanner |
| 3D capture | **Scaniverse** (Niantic Spatial) |
| 3D rendering | **Unity WebGL** (`.glb` scenes and avatars) |
| Design | **Figma** (wireframes, mockups, prototype, user flows) |
| Hosting | **Vercel** (production + preview deployments) |
| Tests & lint | Node's built-in test runner (`node --test`), ESLint 9 |
| CI & automation | **GitHub Actions** (unit tests with coverage, lint, Supabase keep-alive and demo events) |

---

## Software Architecture

```mermaid
flowchart LR
  subgraph Browser
    UI["React pages & components"]
    U3D["Unity WebGL<br/>3D rooms (.glb)"]
  end
  subgraph Vercel["Next.js on Vercel"]
    PX["proxy.js<br/>refreshes Supabase session"]
    SC["Server components<br/>app/(platform)/**/page.js"]
    API["Route handlers<br/>app/api/**/route.js"]
    LIB["lib/*<br/>validation · sorting · schedule · map · assistant"]
  end
  subgraph Supabase
    AUTH["Auth"]
    DB[("PostgreSQL + RLS")]
    ST["Storage<br/>cover images · 3D models"]
  end
  GEM["Gemini API"]
  MAIL["Gmail SMTP<br/>(Nodemailer)"]
  subgraph GH["GitHub Actions"]
    CI["Unit tests + lint<br/>on every push and PR"]
    KA["Keep-alive +<br/>weekly demo events"]
  end

  UI --> PX --> SC
  UI -- fetch --> API
  SC --> LIB
  API --> LIB
  SC & API --> AUTH
  SC & API --> DB
  API --> ST
  API -- assistant / schedule scan --> GEM
  U3D -- 3D model --> API
  API -- notification emails --> MAIL
  KA --> DB
```

**How a request flows:**

1. **The proxy refreshes the session.** `proxy.js` (Next 16's replacement for middleware) refreshes the Supabase session cookie on every request.
2. **Server components read data.** Pages query Supabase directly with the signed-in user's session, so **RLS decides what each user can see**.
3. **Route handlers write data.** Mutations go through `app/api/**`: they validate input (`lib/*`), check that the request is same-origin, and derive the user from the session (never from the request body).
4. **Rules are enforced twice.** Capacity limits, "no RSVP to your own event" and "only published events are public" are enforced in the API *and* in the database (triggers and RLS).
5. **Gemini is called only from the server.** API keys never reach the browser.
6. **3D rooms load on demand.** Nothing 3D downloads until the student opens a room; Unity then gets the `.glb` scan through `/api/rooms/[roomId]/3d-model`.
7. **Email and automation run outside page requests.** `/api/notifications/process` sends reminder emails through Gmail SMTP when it is called. GitHub Actions runs the unit tests and lint on every push and PR, and a scheduled workflow keeps Supabase awake and refreshes the weekly demo events.

---

## Repository Layout

```
app/                            ── Pages and API (Next.js App Router)
│
├── page.js                     Homepage
├── about/                      Team "Meet the team" page
├── (platform)/                 App pages that share the header/footer layout
│   ├── events/                 Explore, event details, For You
│   ├── host/                   Host dashboard, create, edit, preview, attendees
│   ├── organizers/  messages/  Organizer profiles, Messages inbox
│   ├── profile/                Profile, avatar and settings
│   ├── map/                    Interactive campus map
│   ├── rooms/                  3D rooms (Unity)
│   ├── assistant/              Allison, the AI assistant
│   ├── schedule/  calendar/    Schedule Scanner, your week
│   ├── saved/  interests/      Saved events, interests
│   ├── login/                  Sign in / create account
│   └── about-gatoraid/  faq/  accessibility/  privacy/
└── api/                        Route handlers (REST JSON API)

────────────────────────────────────────────────────────────────────────

components/                     ── Reusable UI
│
├── gatoraid/                   Site header/footer, logo, shared event UI, global styles
├── home/  about/               Homepage and About sections
├── student/                    Save/RSVP buttons, schedule-conflict reminder
├── schedule/  calendar/        Schedule Scanner and calendar views
├── assistant/                  Allison chat
└── map/  rooms/                Campus map and 3D room viewers

────────────────────────────────────────────────────────────────────────

lib/                            ── Shared logic (used by pages and the API, unit-tested)
│
├── supabase/                   Server and browser Supabase clients
├── events/                     Validation, sorting, search, status, attendance, accessibility
├── schedule/  calendar/  student/  map/  rooms/  assistant/
├── auth/  password/            Sign-up, sign-in and password rules
├── messages/  notifications/  email/   Messaging receipts and notification emails
└── home/  demo/                Homepage sections, weekly demo events

────────────────────────────────────────────────────────────────────────

supabase/migrations/            SQL migrations, applied in timestamp order
public/unity/                   Unity WebGL build for 3D rooms
scripts/map/                    Generate campus map data from OpenStreetMap
scripts/demo/                   Keep Supabase active and refresh weekly demo events
scripts/notification/           Run the notification email worker locally
.github/workflows/              CI (unit tests, lint) and the keep-alive workflow
tests/                          Node test suites (*.test.mjs)
docs/                           Feature docs: host events, student features, map, calendar
milestones/                     Milestone reports (M0–M5)
proxy.js                        Refreshes the Supabase session for pages and API routes
```

---

## Routes

### Pages

| Route | Page |
| --- | --- |
| `/` | Homepage |
| `/events` | Explore events (search, filter, sort) |
| `/events/[eventId]` | Event details, save & RSVP |
| `/events/for-you` | Personalized recommendations |
| `/saved` | Your plans (going, interested, saved, attended, not going, RSVP history) |
| `/interests` | Choose interests |
| `/schedule` | AI Schedule Scanner and saved commitments |
| `/calendar` | Your week: RSVPs + commitments |
| `/assistant` | Allison, the AI assistant |
| `/map` | Interactive campus map |
| `/rooms/[roomId]/3d` | 3D room (Unity) |
| `/host/events` | Host dashboard (your events, plans summary, demographics) |
| `/host/attendees` | Who's attending all your events, by month |
| `/host/events/[id]/attendees` | One event's attendees and demographics |
| `/organizers/[hostId]` | Organizer profile and upcoming events |
| `/events/[eventId]/connections` · `/events/[eventId]/members/[userId]` | Opted-in attendees of an event · one attendee's profile |
| `/messages` | Messages inbox |
| `/profile` | Profile, avatar, privacy and notifications |
| `/rooms/[roomId]/splat` | Viewer for Gaussian-splat (`.spz`) scans, used only while testing; no current room uses it |
| `/rooms/[roomId]/embed` | 3D room viewer without the site layout, for embedding |
| `/host/events/new` · `/host/events/[id]/edit` · `/host/events/[id]/preview` | Create · edit · preview an event |
| `/login` · `/forgot-password` · `/reset-password` | Sign in, create account, reset password |
| `/about` · `/about-gatoraid` · `/faq` · `/accessibility` · `/privacy` | Team, mission and info pages |

### API

All mutations require a signed-in session and a same-origin request. JSON in, JSON out.

| Endpoint | Methods | Purpose |
| --- | --- | --- |
| `/api/events` | GET | Published upcoming events |
| `/api/events/[eventId]` | GET | One event |
| `/api/events/for-you` | GET | Recommendations with reasons |
| `/api/events/[eventId]/saved` | GET, PUT, DELETE | Save / unsave |
| `/api/events/[eventId]/rsvps/me` | GET, PUT | Your RSVP status |
| `/api/events/[eventId]/attendance` | GET, PUT, DELETE | Mark (or unmark) a past event as attended |
| `/api/events/[eventId]/attendees` | GET | Opted-in attendees of an event you're attending |
| `/api/users/me/profile` | GET, PUT | Your profile, avatar, privacy and notification settings |
| `/api/users/me/attended-events` | GET | Events you marked as attended |
| `/api/conversations` | GET, POST | Your conversations · start one |
| `/api/conversations/[id]/messages` | GET, POST | Read · send messages |
| `/api/conversations/[id]/read` | POST | Mark a conversation as read |
| `/api/users/me/interests` | GET, PUT | Your interests |
| `/api/users/me/saved-events` · `/api/users/me/rsvps` | GET | Your saved events · your RSVPs |
| `/api/users/me/schedule` | GET, PUT | Your saved commitments |
| `/api/users/me/schedule/scan` | POST | Extract a schedule from an image (PNG, JPG or WebP) with Gemini |
| `/api/host/events` | GET, POST | Your hosted events · create a draft |
| `/api/host/events/[eventId]` | GET, PATCH, DELETE | Edit or delete your event |
| `/api/host/events/[eventId]/publish` | POST | Publish a draft |
| `/api/host/events/[eventId]/cancel` | POST | Cancel an event with a message |
| `/api/notifications/process` | POST | Send queued notification emails (needs `CRON_SECRET`) |
| `/api/locations` · `/api/locations/[id]` · `/api/locations/[id]/events` | GET | Campus locations and their events |
| `/api/rooms/[roomId]/info` · `/api/rooms/[roomId]/3d-model` | GET | 3D room details and model URL |
| `/api/rooms/[roomId]/[eventId]` | GET | Attendees (and their avatar colors) to place in an event's 3D room |
| `/api/assistant` | POST | Ask Allison |

More detail: [docs/host-events.md](docs/host-events.md), [docs/student-features.md](docs/student-features.md), [docs/user-profile.md](docs/user-profile.md), [docs/campus-map.md](docs/campus-map.md), [docs/calendar.md](docs/calendar.md), [docs/notification-email-worker.md](docs/notification-email-worker.md).

---

## Frontend

- **App Router** with a shared `(platform)` layout: site header, footer and theme. Pages are server components by default; interactive pieces (filters, map, RSVP buttons, chat, scanner) are client components.
- **Design system** in `components/gatoraid/site.css` plus Tailwind v4 utilities: SFSU purple & gold palette, light/dark themes via CSS variables, and shared cards, pills and toggles.
- **Business logic lives in `lib/`** (sorting, schedule conflicts, validation), so it's shared by pages and the API and is unit-tested.
- **3D:** the Unity WebGL build in `public/unity/` loads a room's `.glb` scan.

## Backend

- **Next.js route handlers** in `app/api/**` form a small REST API. Each handler validates its input, resolves the user from the Supabase session, and returns clear errors (`401`, `403`, `404`, `409`, `422`).
- **Supabase** provides Auth, PostgreSQL, RLS, Realtime (live messages) and Storage. Pages and most routes use the public (publishable) key, so RLS decides permissions. A few server-only routes (messaging and the notification worker) also use the secret key, which never reaches the browser.
- **Privacy-preserving database functions** return only what a user may see: engagement counts and demographics for a host's own events, and organizer profiles and attendee lists that respect each student's sharing settings.
- **Database functions & triggers** handle work that must be atomic or trusted: replacing a student's schedule, counting attendance, enforcing RSVP capacity, and blocking self-RSVP.
- **AI:** `app/api/assistant` grounds Gemini in live GatorAid data (events, locations), and `app/api/users/me/schedule/scan` returns structured commitments for the student to review.

## Database

PostgreSQL on Supabase. Every change is a migration in [`supabase/migrations/`](supabase/migrations).

| Table | Holds |
| --- | --- |
| `events` | Title, description, times, location/room, categories, capacity, accessibility, cover image, `publication_status` (draft/published), `status` (active/cancelled/completed), `host_id` |
| `categories` | Event categories (Technology, Career, Arts, …) |
| `locations` · `location_categories` | SFSU buildings and outdoor spaces with map positions |
| `rooms` | Scanned 3D rooms and their model files |
| `hosts` | Host display names |
| `student_preferences` | A student's interests |
| `saved_events` · `event_rsvps` | Saves and RSVPs (one row per user and event) |
| `student_class_schedules` | Saved commitments (class, work, practice, other) |
| `student_profiles` | Name, academic year, major, gender, avatar, privacy and notification settings |
| `attended_events` | Events a student marked as attended |
| `conversations` · `messages` · `message_read_receipts` | Private conversations, their messages, and when each message was read |
| `notification_queue` | Emails waiting to be sent by the notification worker |

**Row-Level Security** is on for every table. Published events are public, drafts are visible only to their host, and personal tables (`saved_events`, `event_rsvps`, preferences, schedules, profiles) are readable and writable only by their owner. Conversations are visible only to their participants.

**Migrations are applied by hand in the Supabase SQL editor, in timestamp order.** They are written to be safe to re-run. When a PR adds a migration, say so in the PR description so it gets applied to the shared project before merging.

---

## Local Setup

**Requirements:** Node.js 20+ and npm, plus access to the team's Supabase project (ask the Team Lead for an invite).

```bash
git clone https://github.com/Tavasya/SFSU-csc648-06-Fall26--team06.git
cd SFSU-csc648-06-Fall26--team06
npm install
cp .env.example .env.local     # then fill in the values below
npm run dev                    # http://localhost:3000
```

`.env.local`:

| Variable | Required | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase → Project Settings → API |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Yes | Publishable (anon) key, safe for the browser |
| `GEMINI_API_KEY` | For AI features | Allison and the Schedule Scanner |
| `GEMINI_MODEL` | Optional | Overrides the default Gemini model |
| `SUPABASE_SECRET_KEY` | For messaging and emails | Server only, never prefix with `NEXT_PUBLIC_`. Without it, Messages and the attendee panel show "request could not be completed" |
| `GMAIL_USER` · `GMAIL_APP_PASSWORD` · `CRON_SECRET` | For notification emails | See [docs/notification-email-worker.md](docs/notification-email-worker.md) |

Never commit `.env.local` or paste keys into issues, PRs or chat.

**Using your own Supabase project?** Run every file in `supabase/migrations/` in order in the SQL editor, then sign up in the app to create a user.

**Seeing different data than a teammate?** Check that your `NEXT_PUBLIC_SUPABASE_URL` points to the shared project, then clear any active filters on Explore.

| Command | Does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` / `npm start` | Production build / serve it |
| `npm test` | Run all unit tests |
| `npm run test:coverage` | Unit tests with coverage (same as CI) |
| `npm run lint` | ESLint |
| `npm run docs:check` / `npm run docs:build` | Check / generate the HTML API documentation |

---

## Testing

Testing and code quality were set up in **Milestone 4** ([M4 report](milestones/m4/CSC648-848%20Section%206%20Milestone4%20Team%206.pdf)) and kept up to date through the final product (M5).

| Area | What we did | Where |
| --- | --- | --- |
| **Unit testing** | 293 tests in 33 files, all passing. They cover all 10 Priority-1 feature groups (45 of 45 P1 requirements) and 77 of 85 requirements overall | [`tests/`](tests), [M5 traceability tables](#m5-unit-test-traceability) |
| **Coverage** | Functions 97.27%, lines 98.72%, branches 91.36% | `npm run test:coverage` |
| **Continuous integration** | GitHub Actions runs every test with coverage, and ESLint, on each pull request and push to `develop` / `main` | [`.github/workflows/unit-tests.yml`](.github/workflows/unit-tests.yml) |
| **Integration testing** | End-to-end test cases for the P1 features, run in the browser; failures logged and fixed through GitHub Issues | [M4 report](milestones/m4/CSC648-848%20Section%206%20Milestone4%20Team%206.pdf), [Issues](https://github.com/Tavasya/SFSU-csc648-06-Fall26--team06/issues?q=is%3Aissue) |
| **Coding style** | Next.js ESLint rules (`eslint-config-next`), enforced with `npm run lint` | [`eslint.config.mjs`](eslint.config.mjs) |
| **Documentation** | JSDoc comments on public functions and components, generated into an HTML reference | [`docs/api-documentation.md`](docs/api-documentation.md), [M4 HTML docs](milestones/m4/m4-documentation/api/index.html) |

Additional coverage includes:

- event validation, sorting and engagement counts
- student APIs, using an in-memory Supabase mock (saves, RSVPs, capacity, self-RSVP guard)
- calendar and schedule logic (filters, cancelled events, overlaps, overnight conflicts across daylight saving)
- Your plans tabs, message receipts and organizer names
- map data and room models
- the assistant's query parsing
- messaging, notification emails and the weekly demo events
- same-origin checks

### Unit tests

Unit tests use **Node's built-in test runner** (`node:test`) with `node:assert`, so there are no extra test dependencies. They test the shared logic in `lib/`, the API route handlers in `app/api/`, and the session proxy (`proxy.js`).

- **Offline by design:** [`tests/helpers/harness.mjs`](tests/helpers/harness.mjs) replaces Supabase, Gemini and Next.js with in-memory fakes, so tests never touch real data or API keys.
- **What they cover:** home dashboard, event search and filters (including organizer and cost), event details and status, event management (create, validate, edit, publish, cancel, analytics), saved events, RSVPs and recommendations, the 2D campus map (including pan and zoom), 3D rooms, the AI assistant (Allison), the AI schedule scanner, and authentication.
- **Coverage gate:** `npm run test:coverage` fails if function coverage drops below 90% or line coverage below 50%. CI uses the same command.

```bash
npm test                # run all unit tests
npm run test:coverage   # tests + coverage report (same as CI)
```

#### M5 unit test traceability

These tables map each requirement to the test files and test names that verify it, with the test and coverage numbers at M5:

- [P1 requirements](milestones/m5/M5-unit-tests-P1.md): all 45 Priority 1 requirements
- [All requirements](milestones/m5/M5-unit-tests-all-features.md): P1, P2 and P3

### Continuous integration

Every pull request into `develop` or `main`, and every push to them, runs the **Unit tests** workflow with two jobs:

- **node --test with coverage:** `npm ci` → `npm run test:coverage`. Fails if a test fails or coverage drops below the gate.
- **Lint:** `npm ci` → `npm run lint`. Fails on ESLint errors.

Each job shows as a ✅ / ❌ check on the pull request, and each run's summary page lists the pass/fail counts and the coverage table. If a newer push arrives while tests are still running, the older run is cancelled and only the newest code is tested. See the [Actions tab](https://github.com/Tavasya/SFSU-csc648-06-Fall26--team06/actions).

A second workflow, **Supabase keep-alive and demo events** ([`.github/workflows/supabase-keepalive.yml`](.github/workflows/supabase-keepalive.yml)), is described under [Deployment](#deployment).

### Integration testing and bug tracking

QA testers ran integration test cases for the P1 features against the running app. Each case records an ID, description, prerequisites, test data, steps, expected result, date and PASS/FAIL result. Failed cases are logged as **GitHub Issues** with an assignee, then closed with a link to the fixing commit or pull request. For example, [#53](https://github.com/Tavasya/SFSU-csc648-06-Fall26--team06/issues/53) (test case DCV_005, unclickable registration links) was fixed in [`7a9e05d`](https://github.com/Tavasya/SFSU-csc648-06-Fall26--team06/commit/7a9e05d46be857885dfb6975783ad7dd7ef59b9d).

Database rules (RLS, triggers) are also checked manually with two test accounts, as described in [`docs/student-features.md`](docs/student-features.md).

### Coding style

- **Linting:** ESLint 9 with Next.js's recommended rules (`eslint-config-next/core-web-vitals`). Run `npm run lint`. CI runs it on every pull request.
- **Conventions:** JavaScript ES modules, 2-space indentation, double quotes and semicolons; `camelCase` for variables and functions, `PascalCase` for React components, `UPPER_SNAKE_CASE` for constants, and kebab-case for `lib/` file names.
- **Comments:** modules start with a short `PURPOSE:` header, and public functions use JSDoc (`/** ... */`).

### Source-code documentation

Public functions and components for the P1 features are documented with JSDoc and generated into an HTML reference. See the [documentation instructions](docs/api-documentation.md).

```bash
npm run docs:check   # verify every mapped P1 file is documented
npm run docs:build   # generate HTML in docs/generated/api/
```

A copy generated for the M4 submission is in [`milestones/m4/m4-documentation/`](milestones/m4/m4-documentation/).

## Git Workflow

```
feature/<name>  ──PR──▶  develop  ──PR──▶  main  ──▶  Vercel production
```

- **`main`** is production and is always deployable. It's only updated by merging `develop`.
- **`develop`** is the integration branch. All feature PRs target it.
- **Branches** are branched from the latest `develop` and named by purpose: `feature/<short-description>` (e.g. `feature/ui-refresh`), `fix/…` for bug fixes, `chore/…` for tooling, and `docs/…` for documentation.
- **Pull requests:**
  - Write a clear title and description: what changed, how to test it, and any migrations to apply.
  - At least one teammate reviews, and both CI checks (tests and lint) must pass. The GitHub Master merges.
  - Run `npm test` and `npm run lint` before opening the PR.
  - Keep PRs focused, and sync with `develop` (merge or rebase) to resolve conflicts before review.
- **Commits** are small, with imperative messages ("Add RSVP capacity check").
- **Secrets** stay in `.env.local`, Vercel and GitHub Actions secrets, never in git.

---

## Deployment

- **Vercel** builds the project automatically from GitHub.
  - Merges to `main` deploy to production: https://sfsu-csc648-06-fall26-team06-three.vercel.app
  - Every pushed branch and PR gets its own **preview URL** for review.
- Environment variables (Supabase URL and keys, Gemini key, email worker settings) are set in Vercel → Project Settings → Environment Variables for both Production and Preview.
- Database migrations are **not** run by the deploy. Apply them in Supabase (see [Database](#database)) *before* merging code that depends on them.
- Unity WebGL builds are served as static files from `public/unity/`. Large 3D models are stored in Supabase Storage.

### Keep-alive and demo events

Supabase pauses free projects after a week without activity, and events disappear from the site once they end. The **Supabase keep-alive and demo events** workflow ([`.github/workflows/supabase-keepalive.yml`](.github/workflows/supabase-keepalive.yml)) handles both:

- **When:** every 3 days (the 1st, 4th, 7th … of the month at 15:17 UTC), or by hand from the Actions tab (with an optional dry run).
- **Keep-alive:** a small read from Supabase counts as activity.
- **Demo events:** 105 weekly events across the team's host accounts, categories, buildings (many with 3D scans) and accessibility options ([`lib/demo/catalog.js`](lib/demo/catalog.js)). Each event that has no upcoming date gets its next weekly date in Pacific time, so the site always shows the coming week. If a host account no longer exists, its events move to the other hosts.
- **Stays enabled:** the last step re-enables the workflow, since GitHub turns off scheduled workflows after 60 days without commits.
- **Secrets:** `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` and `DEMO_HOSTS` (the host emails, one per line) in GitHub → Settings → Secrets and variables → Actions.

Run it locally with `node scripts/demo/refresh-demo-events.mjs --dry-run` (see the options at the top of [the script](scripts/demo/refresh-demo-events.mjs)).

---

## License

Licensed under the [Apache License 2.0](LICENSE).
