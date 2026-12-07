/*
 * app/(platform)/about-gatoraid/page.js  —  the /about-gatoraid route
 *
 * The product's About page: mission, the problem GatorAid solves, its
 * features, values and who it's for. Static content, so it stays a Server
 * Component. The team page (class goals, meetings) is /about.
 */

import Link from "next/link";
import {
  Accessibility,
  ArrowRight,
  Bell,
  Box,
  ChartColumn,
  Clock3,
  Filter,
  Compass,
  GraduationCap,
  HeartHandshake,
  Layers,
  Lightbulb,
  Lock,
  Map as MapIcon,
  MapPinned,
  Megaphone,
  MessagesSquare,
  PersonStanding,
  SquarePen,
  UserRound,
  ScanText,
  Sparkles,
  Users,
} from "lucide-react";
import "@/components/about/about-gatoraid.css";

export const metadata = {
  title: "Our mission | GatorAid",
  description: "Help every Gator discover what's happening on campus, find their way there, and find their people.",
};

const PROBLEMS = [
  [Layers, "Scattered", "Information lives on dozens of university pages, Instagram accounts and flyers."],
  [MapPinned, "Unfamiliar", "A building name doesn't tell you where it is or what the room looks like."],
  [Clock3, "Busy", "It's hard to tell which events fit around your classes, work and everything else."],
  [Users, "Going alone", "Showing up to an event where you don't know anyone is hard, so many students skip it."],
  [Bell, "Out of the loop", "Events get moved, changed or cancelled, and students often find out only when they get there."],
  [ChartColumn, "Hosting blind", "Organizers rarely know who their audience is, so it's hard to plan events students will want."],
];

const FEATURES = [
  [Compass, "Explore & For You", "Every campus event in one place, with recommendations based on your interests and a Popular on campus ranking."],
  [Filter, "Search, sort & filter", "Search by keyword, sort by soonest, best match or popularity, and filter for wheelchair access, ASL or events that fit your schedule."],
  [ScanText, "Schedule Scanner & Calendar", "Scan your class schedule with AI, add work and other commitments, and see them with your saved events and RSVPs in one week view, with events that fit around them."],
  [Sparkles, "Allison, your AI assistant", "Ask what's happening, get long descriptions summarized, and preview the venue."],
  [MapIcon, "Campus Map", "See where every event is on an interactive 2D map of SFSU."],
  [Box, "3D Venue Previews", "Look around a room before you go, starting with the Cesar Chavez Student Center."],
  [PersonStanding, "Customizable 3D avatars", "Design your own 3D avatar, from skin and hair to outfit colors, and see who's attending as avatars inside 3D room previews."],
  [MessagesSquare, "Messaging", "Connect with other attendees or the organizer before an event, so you can find a friend to go with or ask a question first."],
  [Bell, "Notifications", "Choose email alerts for cancellations, changes and reminders about the events you saved or RSVP'd to."],
  [SquarePen, "Host tools", "Create an event as a draft, preview it as students will see it, publish it, and cancel with a message that reaches everyone who planned to go."],
  [UserRound, "Organizer profiles", "See who's behind an event, with their avatar and upcoming events, before you decide to go."],
  [ChartColumn, "Audience insights for hosts", "Organizers see an anonymous breakdown of their attendees by academic year and major, so they can plan for who actually shows up."],
];

const VALUES = [
  [GraduationCap, "Student-first", "Built by SFSU students, for SFSU students."],
  [Accessibility, "Accessible to everyone", "Every event shows wheelchair access and ASL availability, and nothing relies on color alone."],
  [Lightbulb, "Clear and honest", "No guessing. Recommendations explain why they match you."],
  [Lock, "Private by default", "Profile sharing and attendee connections are off until you turn them on. Host demographics are anonymous and only shown for groups of five or more."],
  [HeartHandshake, "Built for connection", "Events are where friendships, study groups and clubs start. GatorAid helps you show up."],
  [Megaphone, "Open to all", "Anyone can host an event and share it with the campus."],
];

const AUDIENCES = [
  [Compass, "New students", "Finding their way around campus."],
  [Users, "Active students", "Looking for their next event."],
  [Megaphone, "Organizers and clubs", "Reaching the students who'd care, and understanding who their audience is."],
];

function CardGrid({ items, className = "" }) {
  return (
    <div className={"ga-about-grid " + className}>
      {items.map(([Icon, title, text]) => (
        <article className="ga-card ga-about-card" key={title}>
          <span className="ga-about-icon">
            <Icon size={20} />
          </span>
          <h3>{title}</h3>
          <p className="ga-muted">{text}</p>
        </article>
      ))}
    </div>
  );
}

export default function Page() {
  return (
    <div className="ga-about">
      <section className="ga-about-hero">
        <span className="ga-about-eyebrow">Our mission</span>
        <h1>
          Help every Gator discover what&apos;s happening on campus, find their way there, and
          find their people.
        </h1>
        <div className="ga-about-hero-actions">
          <Link className="ga-button" href="/events">
            Explore events
          </Link>
          <Link className="ga-button secondary" href="/about">
            Meet the team
          </Link>
        </div>
      </section>

      <section className="ga-about-section">
        <h2>The problem</h2>
        <p className="ga-about-lead">
          <strong>Campus life at SFSU is hard to find.</strong> Events, resources and locations are
          spread across university websites, department pages, Instagram and flyers. New students
          often don&apos;t know where a building is or what a room looks like, and busy students
          can&apos;t tell which events fit around their classes. Walking into an event alone, without
          knowing anyone, can be intimidating too. Many students miss out, not because they
          aren&apos;t interested, but because they never hear about it in time or don&apos;t have
          anyone to go with.
        </p>
        <CardGrid items={PROBLEMS} />
      </section>

      <section className="ga-about-section">
        <h2>How GatorAid helps</h2>
        <CardGrid items={FEATURES} />
      </section>

      <section className="ga-about-section">
        <h2>Our values</h2>
        <CardGrid items={VALUES} />
      </section>

      <section className="ga-about-section">
        <h2>Who it&apos;s for</h2>
        <CardGrid items={AUDIENCES} />
      </section>

      <section className="ga-about-cta">
        <h2>Find your next campus event.</h2>
        <div className="ga-about-hero-actions">
          <Link className="ga-button" href="/events">
            Explore events
          </Link>
          <Link className="ga-about-link" href="/about">
            Meet the team <ArrowRight size={14} />
          </Link>
        </div>
      </section>

    </div>
  );
}
