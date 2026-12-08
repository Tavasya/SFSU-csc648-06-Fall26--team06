import { ApiError, respond } from "@/lib/events/api";
import { studentContext, checked, publishedEvent } from "@/lib/student/api";
import { AVATAR_COLORS, AVATAR_LEGACY_COLORS, PROFILE_DEFAULTS } from "@/lib/student/profile";


const LegacyToNewColorMap = {
  "#f2c6a0": "#f6d7c3", 
  "#d99b72": "#ebc1a0", 
  "#a96845": "#a9714b", 
  "#70432f": "#7c4f33",
  "#241b19": "#2b1d16",
  "#563527": "#6b4226",
  "#b47a45": "#c08a3e",
  "#e5c27b": "#e8d3a2",
  "#a3422e": "#6b4226",
  "#a4a4a4": "#e8d3a2",
  "#532b88": "#7858ba",
  "#245c94": "#3070ea",
  "#307357": "#1f9d63",
  "#ad4a4a": "#dc4438",
  "#e6b84a": "#e8ac0a",
}

// Converts legacy avatar colors to the new color palette
function ConvertLegacyColor(color, field) {
  const value = color ?? PROFILE_DEFAULTS[field];
  const converted = AVATAR_LEGACY_COLORS[field].includes(value)
    ? (LegacyToNewColorMap[value] ?? value)
    : value;
  return AVATAR_COLORS[field].includes(converted) ? converted : AVATAR_COLORS[field][0];
}


// Adapt the shared privacy-aware profile data to the shipped Unity contract.
function avatar(profile, id, fallback) {
  return {
    id, username: profile?.display_name || fallback, profilePictureUrl: "",
    customization: {
      gender: profile?.avatar_presentation === "Feminine" ? "F" : "M",
      skinColor: ConvertLegacyColor(profile?.avatar_skin_color, "avatar_skin_color"),
      hairColor: ConvertLegacyColor(profile?.avatar_hair_color, "avatar_hair_color"),
      outfitColor: ConvertLegacyColor(profile?.avatar_shirt_color, "avatar_shirt_color"),
      pantColor: ConvertLegacyColor(profile?.avatar_pants_color, "avatar_pants_color"),
    },
  };
}

export const GET = respond(async (request, context) => {
  const { db, user } = await studentContext(request);
  const { roomId } = await context.params;
  if (!/^\d+$/.test(roomId) || Number(roomId) < 1) throw new ApiError("Room not found.", 404);
  const event = await publishedEvent(db, context);
  const room = checked(await db.from("rooms").select("id,location_id,has_3d_view")
    .eq("id", Number(roomId)).maybeSingle());
  if (!room?.has_3d_view || room.location_id !== event.location_id) throw new ApiError("Room not found for this event.", 404);
  const host = checked(await db.rpc("organizer_profile", { p_user: event.host_id }));
  const people = checked(await db.rpc(user.id === event.host_id ? "host_event_attendees" : "event_attendees", { p_event: event.id }));
  return { body: {
    hostData: avatar(host?.[0], event.host_id, "Host"),
    rsvps: (people || []).filter((person) => person.user_id !== event.host_id)
      .map((person) => avatar(person, person.user_id, "Attendee")),
  } };
});
