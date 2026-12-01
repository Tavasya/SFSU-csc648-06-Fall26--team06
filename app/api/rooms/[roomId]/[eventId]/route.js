import { ApiError, respond } from "@/lib/events/api";
import { studentContext, checked, publishedEvent } from "@/lib/student/api";

// Adapt the shared privacy-aware profile data to the shipped Unity contract.
function avatar(profile, id, fallback) {
  return {
    id, username: profile?.display_name || fallback, profilePictureUrl: "",
    customization: {
      gender: profile?.avatar_presentation === "Feminine" ? "F" : "M",
      skinColor: ({ "#f6d7c3": "Fair", "#ebc1a0": "Light", "#d99b72": "Medium", "#a9714b": "Tan", "#7c4f33": "Deep" })[profile?.avatar_skin_color] || "Medium",
      hairColor: ({ "#e8d3a2": "Blonde", "#6b4226": "Brown", "#563527": "Brown" })[profile?.avatar_hair_color] || "Black",
      outfitColor: ({ "#3070ea": "Blue", "#1f9d63": "Green", "#dc4438": "Red", "#1b1925": "Black" })[profile?.avatar_shirt_color] || "Purple",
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
