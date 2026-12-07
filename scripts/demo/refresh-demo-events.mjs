// Keeps the Supabase project active and makes sure GatorAid always has
// upcoming demo events. Run by .github/workflows/supabase-keepalive.yml.
//
//   NEXT_PUBLIC_SUPABASE_URL              project URL
//   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY  public key: keep-alive and reading locations and categories
//   SUPABASE_SECRET_KEY                   server-only key: looking up hosts and creating events
//   DEMO_HOSTS                 the host accounts' emails (or user ids), one per line,
//                              in the order listed in lib/demo/catalog.js
//
// Without SUPABASE_SECRET_KEY or DEMO_HOSTS it only does the keep-alive read.
// Locations and categories are public, and the secret key's role isn't granted
// them in this project, so they're read with the publishable key.
//
// Options:
//   --dry-run              print what it would create, change nothing
//   --preview-as <email>   create every demo event as a private DRAFT hosted by
//                          that one account, to check them on the site first.
//                          Drafts are only visible to their host.
//   --delete-preview       with --preview-as, delete those preview drafts again

import { createClient } from "@supabase/supabase-js";
import { DEMO_EVENTS, parseDemoHosts, planDemoEvents, resolveDemoHosts } from "../../lib/demo/events.js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secretKey = process.env.SUPABASE_SECRET_KEY;
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const previewAs = args.includes("--preview-as") ? args[args.indexOf("--preview-as") + 1] : null;
const deletePreview = args.includes("--delete-preview");
if (args.includes("--preview-as") && !previewAs?.includes("@")) {
  console.error("Usage: --preview-as you@example.com");
  process.exit(1);
}
if (deletePreview && !previewAs) {
  console.error("--delete-preview needs --preview-as <the same email>.");
  process.exit(1);
}
// A preview uses only that one account; real runs use DEMO_HOSTS.
const hosts = parseDemoHosts(previewAs ?? process.env.DEMO_HOSTS);
const status = previewAs ? "draft" : "published";

if (!url || !publishableKey) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.");
  process.exit(1);
}

const options = { auth: { persistSession: false, autoRefreshToken: false } };
const publicDb = createClient(url, publishableKey, options);

// Keep-alive: one small read counts as activity.
const { count, error: pingError } = await publicDb.from("categories").select("id", { count: "exact", head: true });
if (pingError) throw new Error(`Keep-alive query failed: ${pingError.message || pingError.code || "unknown error"}`);
console.log(`Keep-alive OK (${count} categories).`);

if (!secretKey || !hosts.length) {
  console.log("SUPABASE_SECRET_KEY or DEMO_HOSTS not set, skipping demo events.");
  process.exit(0);
}

const db = createClient(url, secretKey, options);

// Look up each host email's user id (the secret key can list accounts).
const idsByEmail = new Map();
if (hosts.some((host) => host.email)) {
  for (let page = 1; ; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw new Error(`Looking up host accounts failed: ${error.message}`);
    for (const user of data.users) if (user.email) idsByEmail.set(user.email.toLowerCase(), user.id);
    if (data.users.length < 1000) break;
  }
}
const { ids: hostIds, missing, standIns } = resolveDemoHosts(hosts, idsByEmail);
if (!standIns.length) throw new Error("None of the DEMO_HOSTS accounts exist. Check DEMO_HOSTS.");
// An account that's gone (or a typo): its events go to the remaining hosts instead.
for (const email of missing) {
  console.warn(`::warning::No GatorAid account for ${email}. Its demo events go to the other hosts. Update DEMO_HOSTS if this is a typo.`);
}
console.log(`Demo hosts: ${hostIds.length - missing.length} of ${hostIds.length} found.`);

// Times print in campus time (PST or PDT, whichever applies on that date).
const campusTime = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Los_Angeles", weekday: "short", month: "short", day: "numeric",
  hour: "numeric", minute: "2-digit", timeZoneName: "short",
});
const when = (iso) => campusTime.format(new Date(iso));

const demoTitles = DEMO_EVENTS.map((t) => t.title);

if (deletePreview) {
  // Only this account's drafts with demo titles: published events are never touched.
  const { data, error } = await db.from("events").delete()
    .eq("host_id", hostIds[0]).eq("publication_status", "draft").in("title", demoTitles).select("id");
  if (error) throw new Error(`Deleting preview drafts failed: ${error.message}`);
  console.log(`Deleted ${data.length} preview drafts.`);
  process.exit(0);
}

const now = new Date();
const [upcoming, locations, categories] = await Promise.all([
  // Published events for real runs, drafts for previews, so one never blocks the other.
  // Any host's upcoming date counts, so a reassigned event isn't created twice.
  db.from("events").select("title").in("host_id", standIns.concat(hostIds.filter(Boolean))).eq("publication_status", status)
    .gt("end_date_time", now.toISOString()),
  publicDb.from("locations").select("id, building_name"),
  publicDb.from("categories").select("id, name"),
]);
for (const result of [upcoming, locations, categories]) {
  if (result.error) throw new Error(result.error.message || result.error.code || "Query failed");
}

const { rows, skipped } = planDemoEvents(upcoming.data, {
  hostIds,
  standIns,
  locations: new Map(locations.data.map((l) => [l.building_name, l.id])),
  categories: new Map(categories.data.map((c) => [c.name, c.id])),
}, now);
for (const row of rows) row.publication_status = status;
const label = previewAs ? " (private draft)" : "";

for (const title of skipped) console.warn(`Skipped "${title}": its location isn't in the locations table.`);
if (!rows.length) {
  console.log("Every demo event already has an upcoming date.");
} else if (dryRun) {
  for (const row of rows) console.log(`Would create${label}: ${row.title}, ${when(row.start_date_time)}`);
} else {
  const { error } = await db.from("events").insert(rows);
  if (error) throw new Error(`Creating demo events failed: ${error.message}`);
  for (const row of rows) console.log(`Created${label}: ${row.title}, ${when(row.start_date_time)}`);
  if (previewAs) console.log(`\nOpen Your events (Drafts) as ${previewAs} to check them. Remove them with --delete-preview.`);
}
