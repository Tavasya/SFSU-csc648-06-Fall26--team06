import { createClient } from "@/lib/supabase/server";

/*
  Returns the RSVPs for a specific event.
  RSVPs are filtered to only include those with status "attending" or "interested".
  User-created avatars are instantiated in the unity instance
*/
export async function GET(request, { params }) {
  try {
    const db = await createClient();
    const {eventId, roomId} = await params;

    // get data of the event's host
    const { data : hostData, error: hostError} = await db
      .from("events")
      .select("host_id")
      .eq("id", eventId)
      .single();

    if (hostError) {
      console.error(hostError);
      return new Response(
        JSON.stringify({
          error: "Failed to fetch host data"
        }),
        {
          status: 500
        }
      );
    }

    // Fetch the RSVPs for the event from the database
    const { data : eventRsvps, error : eventRsvpsError } = await db
      .from("event_rsvps")
      .select("user_id")
      .eq("event_id", eventId)
      .in("status", ["attending", "interested"]);
    
    if (eventRsvpsError) {
      console.error(eventRsvpsError);
      return new Response(
        JSON.stringify({
          error: "Failed to fetch RSVPs"
        }),
        {
          status: 500
        }
      );
    } 

    // Load customizations for the host and all RSVP'd users in one query
    const userIds = [...new Set([
      hostData.host_id,
      ...eventRsvps.map(rsvp => rsvp.user_id)
    ])];
    const customizations = await GetCustomizationMap(userIds, db);

    const host = {
      id: hostData.host_id,
      username: "Host",
      profilePictureUrl: "Placeholder",
      customization: customizations.get(hostData.host_id) ?? null
    };

    const rsvps = eventRsvps.map(rsvp => ({
      id: rsvp.user_id,
      username: `User ${rsvp.user_id}`, // Placeholder username
      profilePictureUrl: `placeholder url`, // Placeholder profile picture URL
      customization: customizations.get(rsvp.user_id) ?? null
    }));

    const body = {
      hostData: host,
      rsvps: rsvps
    };
    return new Response(
      JSON.stringify({ body }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" }
      }
    );
  } catch (err) {
    console.error(err);
    return new Response(
      JSON.stringify({ error: "Internal Server Error" }),
      { status: 500 }
    );
  }
}

/*
  loads avatar customizations for many users in a single query.
  returns a map of customization object
  users with no avatar row arent included
*/
async function GetCustomizationMap(userIds, database) {
  const map = new Map();
  if (!userIds || userIds.length === 0) return map;

  const { data: rows, error } = await database
    .from("student_avatar")
    .select(`
      user_id,
      gender,
      hair:colors!student_avatar_hair_color_fkey (
        name
      ),
      skin:colors!student_avatar_skin_color_fkey (
        name
      ),
      outfit:colors!student_avatar_outfit_color_fkey (
        name
      )
    `)
    .in("user_id", userIds);

  if (error) {
    console.error(error);
    return map;
  }

  for (const row of rows) {
    // Keep the first row per user, matching the original customization[0] behavior
    if (map.has(row.user_id)) continue;

    map.set(row.user_id, {
      gender: row.gender,
      skinColor: row.skin?.name,
      hairColor: row.hair?.name,
      outfitColor: row.outfit?.name
    });
  }

  return map;
}