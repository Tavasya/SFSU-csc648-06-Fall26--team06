export const ACADEMIC_YEARS = ["Freshman", "Sophomore", "Junior", "Senior", "Graduate", "Other"];
export const GENDERS = ["Woman", "Man", "Nonbinary", "Self-described", "Prefer not to say"];
export const AVATAR_COLORS = {
  avatar_skin_color: ["#f6d7c3", "#ebc1a0", "#d29e77", "#a9714b", "#7c4f33", "#4e3222"],
  avatar_hair_color: ["#2b1d16", "#6b4226", "#c08a3e", "#e8d3a2", "#7858ba"],
  avatar_shirt_color: ["#7858ba", "#e8ac0a", "#3070ea", "#1f9d63", "#dc4438", "#1b1925", "#ffffff", "#f28c45", "#ed80a9", "#3ab6b2", "#7b8494", "#694b36"],
  avatar_pants_color: ["#1b1925", "#7858ba", "#e8ac0a", "#3070ea", "#1f9d63", "#dc4438", "#ffffff", "#f28c45", "#ed80a9", "#3ab6b2", "#7b8494", "#694b36"],
};
export const AVATAR_LEGACY_COLORS = {
  avatar_skin_color: ["#f2c6a0", "#d99b72", "#a96845", "#70432f"],
  avatar_hair_color: ["#241b19", "#563527", "#b47a45", "#e5c27b", "#a3422e", "#a4a4a4"],
  avatar_pants_color: [],
  avatar_shirt_color: ["#532b88", "#245c94", "#307357", "#ad4a4a", "#e6b84a"],
};
export const AVATAR_PRESENTATIONS = ["Feminine", "Masculine", "Androgynous"];
export const PROFILE_DEFAULTS = {
  display_name: "", academic_year: "", major: "", gender: "",
  notify_cancellations: false, notify_updates: false, notify_reminders: false,
  avatar_skin_color: "#d99b72", avatar_hair_color: "#563527", avatar_shirt_color: "#532b88", avatar_pants_color: "#1b1925",
  attendee_visible: false, profile_public: false,
  avatar_presentation: "Androgynous",
};

// Accept only editable profile fields; account identity always comes from auth.
export function validateProfile(input) {
  const data = {};
  for (const [field, limit] of [["display_name", 80], ["major", 120]]) {
    if (typeof input[field] !== "string" || input[field].trim().length > limit)
      throw new Error(`${field === "major" ? "Major" : "Name"} must be at most ${limit} characters.`);
    data[field] = input[field].trim();
  }
  if (!data.display_name) throw new Error("Enter your name.");
  for (const [field, options] of [["academic_year", ACADEMIC_YEARS], ["gender", GENDERS]]) {
    if (input[field] !== "" && !options.includes(input[field]))
      throw new Error(`Choose a valid ${field === "gender" ? "gender" : "academic year"}.`);
    data[field] = input[field];
  }
  for (const field of ["notify_cancellations", "notify_updates", "notify_reminders"]) {
    if (typeof input[field] !== "boolean") throw new Error("Choose valid notification preferences.");
    data[field] = input[field];
  }
  if (typeof (input.attendee_visible ?? false) !== "boolean") throw new Error("Choose a valid attendee visibility setting.");
  data.attendee_visible = input.attendee_visible ?? false;
  if (typeof (input.profile_public ?? false) !== "boolean") throw new Error("Choose a valid profile visibility setting.");
  data.profile_public = input.profile_public ?? false;
  const presentation = input.avatar_presentation ?? PROFILE_DEFAULTS.avatar_presentation;
  if (!AVATAR_PRESENTATIONS.includes(presentation)) throw new Error("Choose a valid avatar presentation.");
  data.avatar_presentation = presentation;
  // Older clients may omit avatar fields; keep their defaults valid during rollout.
  for (const [field, colors] of Object.entries(AVATAR_COLORS)) {
    const value = input[field] ?? PROFILE_DEFAULTS[field];
    if (![...colors, ...AVATAR_LEGACY_COLORS[field]].includes(value)) throw new Error("Choose a valid avatar color.");
    data[field] = value;
  }
  return data;
}
