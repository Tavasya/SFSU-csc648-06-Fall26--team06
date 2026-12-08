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
//   --delete-preview       with --preview-as, delete those preview drafts again.
//                          Only drafts this script created are deleted: their ids
//                          are recorded in .demo-preview.json (gitignored) when
//                          they're created. Add --dry-run to list them first.

import { existsSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import {
  PREVIEW_FILE, parseDemoHosts, planDemoEvents, planPreviewCleanup, resolveDemoHosts, trackPreviewDrafts,
} from "../../lib/demo/events.js";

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

// Preview drafts this script created, by account (see PREVIEW_FILE).
const readTracked = () => (existsSync(PREVIEW_FILE) ? JSON.parse(readFileSync(PREVIEW_FILE, "utf8")) : {});
const writeTracked = (tracked) => {
  if (Object.keys(tracked).length) writeFileSync(PREVIEW_FILE, JSON.stringify(tracked, null, 2) + "\n");
  else rmSync(PREVIEW_FILE, { force: true });
};

if (deletePreview) {
  // Only drafts recorded when this script created them, still drafts and
  // still hosted by this account. A host's own draft with the same title is
  // never in the record, and published events are never touched.
  const { ids } = planPreviewCleanup(readTracked(), previewAs);
  if (!ids.length) {
    console.log(`No preview drafts recorded for ${previewAs} in ${PREVIEW_FILE}. Nothing to delete.`);
    process.exit(0);
  }
  const { data: drafts, error: findError } = await db.from("events").select("id, title")
    .in("id", ids).eq("host_id", hostIds[0]).eq("publication_status", "draft");
  if (findError) throw new Error(`Finding preview drafts failed: ${findError.message}`);
  if (dryRun) {
    for (const draft of drafts) console.log(`Would delete (private draft): ${draft.title}`);
    console.log(`\nDry run: ${drafts.length} preview drafts would be deleted. Nothing was changed.`);
    process.exit(0);
  }
  const { data, error } = drafts.length
    ? await db.from("events").delete().in("id", drafts.map((draft) => draft.id))
      .eq("host_id", hostIds[0]).eq("publication_status", "draft").select("id")
    : { data: [], error: null };
  if (error) throw new Error(`Deleting preview drafts failed: ${error.message}`);
  // Forget deleted drafts, and ones that are already gone or were published.
  const stillDrafts = new Set(drafts.map((draft) => draft.id));
  const handled = ids.filter((id) => !stillDrafts.has(id)).concat(data.map((row) => row.id));
  writeTracked(planPreviewCleanup(readTracked(), previewAs, handled).remaining);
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
  const { data: created, error } = await db.from("events").insert(rows).select("id");
  if (error) throw new Error(`Creating demo events failed: ${error.message}`);
  // Record preview drafts so --delete-preview removes exactly these.
  if (previewAs) writeTracked(trackPreviewDrafts(readTracked(), previewAs, created.map((row) => row.id)));
  for (const row of rows) console.log(`Created${label}: ${row.title}, ${when(row.start_date_time)}`);
  if (previewAs) console.log(`\nOpen Your events (Drafts) as ${previewAs} to check them. Remove them with --delete-preview.`);
}
