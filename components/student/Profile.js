"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { CalendarDays, ChevronRight, Eye, EyeOff, Moon, Sun, UserRound } from "lucide-react";
import { ACADEMIC_YEARS, GENDERS, AVATAR_COLORS, AVATAR_PRESENTATIONS } from "@/lib/student/profile";
import { studentRequest, useStudentData } from "./useStudentData";
import DataState from "./DataState";
import Interests from "./Interests";
import AvatarPreview from "./AvatarPreview";
import "./profile.css";

function subscribeTheme(callback) {
  const observer = new MutationObserver(callback);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}
function ThemeSettings() {
  const theme = useSyncExternalStore(subscribeTheme,
    () => document.documentElement.dataset.theme || "light", () => null);
  function choose(value) {
    document.documentElement.setAttribute("data-theme", value);
    try { localStorage.setItem("gatoraid-theme", value); } catch { /* Use for this visit. */ }
  }
  return <div className="profile-theme" role="group" aria-label="Color theme">
    {[["light", Sun], ["dark", Moon]].map(([value, Icon]) => <button
      key={value} type="button" className="ga-button secondary" aria-pressed={theme === value}
      onClick={() => choose(value)}><Icon size={17} />{value === "light" ? "Light" : "Dark"}</button>)}
  </div>;
}

function ProfileForm({ data }) {
  const [profile, setProfile] = useState(data.profile);
  const [saved, setSaved] = useState(data.profile);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const dirty = JSON.stringify(profile) !== JSON.stringify(saved);
  function change(field, value) {
    setProfile((previous) => ({ ...previous, [field]: value }));
    setMessage(""); setError("");
  }
  async function save(event) {
    event.preventDefault(); setBusy(true); setMessage(""); setError("");
    try {
      const result = await studentRequest("/api/users/me/profile", {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(profile),
      });
      setProfile(result.profile); setSaved(result.profile); setMessage("Your profile and notification preferences are saved.");
    } catch (error) { setError(error.message); }
    finally { setBusy(false); }
  }
  const switchRow = (field, label, description) => <label className="profile-switch-row" key={field}>
    <span><strong>{label}</strong><small>{description}</small></span>
    <input type="checkbox" role="switch" className="profile-switch" checked={profile[field]} onChange={(event) => change(field, event.target.checked)} />
  </label>;
  return <>
    <section className="ga-card profile-summary" aria-label="Profile overview">
      <span className="profile-avatar" aria-hidden="true">{saved.display_name?.trim().charAt(0).toUpperCase() || <UserRound />}</span>
      <div className="profile-summary-text"><h2>{saved.display_name || "Your campus profile"}</h2>
        <p>{[saved.academic_year, saved.major].filter(Boolean).join(" · ") || "Tell us a little about yourself."}</p>
        <p className="ga-muted profile-email">{data.email}</p>
        <span className={`profile-visibility${saved.profile_public ? " is-public" : ""}`}>
          {saved.profile_public ? <Eye size={14} aria-hidden="true" /> : <EyeOff size={14} aria-hidden="true" />}
          {saved.profile_public ? "Profile details are public" : "Profile details are private"}
        </span></div>
      <nav className="profile-jump" aria-label="Profile sections">
        {[["#details", "Details"], ["#avatar", "Avatar"], ["#privacy", "Privacy"], ["#notifications", "Notifications"], ["#interests", "Interests"]].map(([href, label]) =>
          <a key={href} href={href}>{label}</a>)}
      </nav>
    </section>
    <form onSubmit={save} className="profile-form">
      <fieldset disabled={busy} className="ga-card profile-section" id="details" aria-labelledby="details-heading">
        <h2 id="details-heading">Profile details</h2>
        <p className="profile-help">Your academic details and gender are optional. If you share your profile details and RSVP attending, your academic year and major are counted in the organizer&apos;s attendee breakdown (counts only, without your name). With a private profile, you still count as attending, but your details are left out.</p>
        <div className="profile-fields">
          <label>Name<input autoComplete="name" required maxLength={80} value={profile.display_name} onChange={(e) => change("display_name", e.target.value)} /></label>
          <label>Email<input type="email" value={data.email} readOnly aria-describedby="profile-email-help" />
            <small id="profile-email-help">{data.email_verified ? "Verified account email" : "Check your inbox to verify your account email"}</small></label>
          <label>Academic year<select value={profile.academic_year} onChange={(e) => change("academic_year", e.target.value)}>
            <option value="">Choose your year (optional)</option>{ACADEMIC_YEARS.map((year) => <option key={year}>{year}</option>)}
          </select></label>
          <label>Major<input maxLength={120} placeholder="e.g. Computer Science" value={profile.major} onChange={(e) => change("major", e.target.value)} /></label>
          <label>Gender<select value={profile.gender} onChange={(e) => change("gender", e.target.value)}>
            <option value="">Choose an option (optional)</option>{GENDERS.map((gender) => <option key={gender}>{gender}</option>)}
          </select></label>
        </div>
      </fieldset>
      <fieldset disabled={busy} className="ga-card profile-section" id="avatar" aria-labelledby="avatar-heading">
        <h2 id="avatar-heading">Your 3D avatar</h2>
        <p className="profile-help">Organizers and other attendees see your avatar, and it shows up in 3D room previews. Pick your colors, then save.</p>
        <div className="avatar-customizer">
          <div className="avatar-stage"><span className="avatar-stage-caption">Live preview · drag to rotate</span>
            <AvatarPreview width={300} height={380} skin={profile.avatar_skin_color} hair={profile.avatar_hair_color} shirt={profile.avatar_shirt_color} pants={profile.avatar_pants_color} presentation={profile.avatar_presentation} />
          </div>
          <div className="avatar-options">
            <fieldset className="avatar-option-group"><legend>Body shape</legend>
              <div className="avatar-segments">{AVATAR_PRESENTATIONS.map((value) => <label key={value}>
                <input type="radio" name="avatar_presentation" value={value} checked={profile.avatar_presentation === value} onChange={() => change("avatar_presentation", value)} />
                <span>{value}</span></label>)}</div>
            </fieldset>
            {[["avatar_skin_color", "Skin tone", ["Light porcelain", "Light", "Medium", "Tan", "Brown", "Deep brown"]],
              ["avatar_hair_color", "Hair color", ["Black", "Brown", "Light brown", "Blonde", "Purple"]],
              ["avatar_shirt_color", "Top color", ["Purple", "Gold", "Blue", "Green", "Red", "Black", "White", "Orange", "Pink", "Teal", "Gray", "Brown"]],
              ["avatar_pants_color", "Pants color", ["Black", "Purple", "Gold", "Blue", "Green", "Red", "White", "Orange", "Pink", "Teal", "Gray", "Brown"]]].map(([field, label, names]) => {
                // Keep a previously saved color selectable even if it predates the Figma palette.
                const colors = AVATAR_COLORS[field].includes(profile[field]) ? AVATAR_COLORS[field] : [profile[field], ...AVATAR_COLORS[field]];
                const current = names[AVATAR_COLORS[field].indexOf(profile[field])] ?? "Previously selected color";
                return <fieldset className="avatar-option-group" key={field}><legend>{label} <span className="avatar-current">{current}</span></legend>
                  {field === "avatar_shirt_color" && <p className="profile-help">Purple &amp; gold = SF State colors.</p>}
                  <div className="avatar-swatches">{colors.map((color) => {
                    const index = AVATAR_COLORS[field].indexOf(color);
                    const name = index < 0 ? "Previously selected color" : names[index];
                    return <label className="avatar-swatch" key={color} title={name}>
                      <input type="radio" name={field} value={color} aria-label={`${label}: ${name}`} checked={profile[field] === color} onChange={() => change(field, color)} />
                      <span style={{ "--swatch-color": color }} aria-hidden="true" /></label>;
                  })}</div></fieldset>;
              })}
          </div>
        </div>
      </fieldset>
      <fieldset disabled={busy} className="ga-card profile-section" id="privacy" aria-labelledby="privacy-heading">
        <h2 id="privacy-heading">Privacy &amp; connections</h2>
        <p className="profile-help">Both are off until you turn them on. Your email is never shared.</p>
        {switchRow("profile_public", "Share profile details", "Let others see your name, academic year and major on your profile, including organizers and other opted-in attendees. Your avatar is always visible.")}
        {switchRow("attendee_visible", "Connect with event attendees", "When you RSVP attending, other opted-in attendees can find you and message you. Existing conversations stay available if you turn this off.")}
      </fieldset>
      <fieldset disabled={busy} className="ga-card profile-section" id="notifications" aria-labelledby="notifications-heading">
        <h2 id="notifications-heading">Email notifications</h2>
        <p className="profile-help">Choose which emails we send you about events you saved or RSVP&apos;d to.</p>
        {switchRow("notify_cancellations", "Event cancellations", "When a saved or RSVP’d event is cancelled.")}
        {switchRow("notify_updates", "Event updates", "Changes to the time, location, or details of your events.")}
        {switchRow("notify_reminders", "Upcoming event reminders", "Reminders before events you saved or RSVP’d to.")}
      </fieldset>
      {/* Stays on screen while scrolling, so saving is never hidden. */}
      <div className={`profile-savebar${dirty ? " is-dirty" : ""}`}>
        <p role="status" className={error ? "is-error" : ""}>
          {error || message || (dirty ? "You have unsaved changes." : "All changes saved.")}
        </p>
        <div className="student-actions">
          <button type="button" className="ga-button secondary" disabled={busy || !dirty} onClick={() => {
            setProfile(saved); setMessage(""); setError("");
          }}>Discard</button>
          <button className="ga-button" disabled={busy || !dirty}>{busy ? "Saving…" : "Save changes"}</button>
        </div>
      </div>
    </form>
    <div className="profile-columns">
      <section aria-labelledby="profile-interests" id="interests"><h2 id="profile-interests">Interests</h2><Interests embedded /></section>
      <div className="profile-sections">
        <section className="ga-card"><h2>Your schedule</h2><p className="profile-help">Add your classes, work and other commitments to find events that fit around them.</p>
          <Link className="ga-button" href="/schedule"><CalendarDays size={16} aria-hidden="true" /> Manage your schedule</Link></section>
        <section className="ga-card" id="settings"><h2>Appearance</h2><p className="profile-help">Choose a theme for this browser. Changes apply immediately.</p><ThemeSettings /></section>
        <section className="ga-card"><h2>Account</h2>
          <nav className="profile-links" aria-label="Account">
            {[["/saved", "Your plans", "Saved events and RSVPs"], ["/calendar", "Your calendar", "Your week at a glance"], ["/forgot-password", "Reset your password", "Get a reset link by email"]].map(([href, label, hint]) =>
              <Link key={href} href={href}><span><strong>{label}</strong><small>{hint}</small></span><ChevronRight size={18} aria-hidden="true" /></Link>)}
          </nav></section>
      </div>
    </div>
  </>;
}

export default function Profile() {
  const state = useStudentData("/api/users/me/profile");
  return <>
    <div className="ga-heading"><div><h1>Your profile</h1><p className="ga-muted">Make GatorAid feel more like you.</p></div></div>
    {state.error?.status === 401 ? <section className="ga-card ga-empty"><h2>Your campus life, in one place</h2>
      <p>Sign in to manage your profile, interests, and settings.</p><Link className="ga-button" href="/login?next=/profile">Sign in or create an account</Link></section>
      : state.loading || state.error ? <DataState {...state} /> : <ProfileForm data={state.data} />}
  </>;
}
