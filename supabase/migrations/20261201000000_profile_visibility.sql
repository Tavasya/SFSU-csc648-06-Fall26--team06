alter table public.student_profiles add column profile_public boolean not null default false;

-- Only published organizers and attendees of the caller's own event are exposed.
-- Private profiles return avatar settings alone, never personal details.
create function public.organizer_profile(p_user uuid)
returns table(display_name text, academic_year text, major text, profile_public boolean, avatar_skin_color text, avatar_hair_color text, avatar_shirt_color text, avatar_pants_color text, avatar_presentation text)
language sql stable security definer set search_path = public as $$
  select case when p.profile_public then p.display_name end,
    case when p.profile_public then p.academic_year end,
    case when p.profile_public then p.major end,
    coalesce(p.profile_public, false), p.avatar_skin_color, p.avatar_hair_color, p.avatar_shirt_color, p.avatar_pants_color, p.avatar_presentation
  from (select p_user as id) u left join public.student_profiles p on p.user_id = u.id
  where exists (select 1 from public.events e where e.host_id = u.id and e.publication_status = 'published');
$$;
create function public.host_event_attendees(p_event uuid)
returns table(user_id uuid, display_name text, academic_year text, major text, profile_public boolean, avatar_skin_color text, avatar_hair_color text, avatar_shirt_color text, avatar_pants_color text, avatar_presentation text)
language sql stable security definer set search_path = public as $$
  select r.user_id, case when p.profile_public then p.display_name end,
    case when p.profile_public then p.academic_year end, case when p.profile_public then p.major end,
    coalesce(p.profile_public, false), p.avatar_skin_color, p.avatar_hair_color, p.avatar_shirt_color, p.avatar_pants_color, p.avatar_presentation
  from public.event_rsvps r join public.events e on e.id = r.event_id
  left join public.student_profiles p on p.user_id = r.user_id
  where r.event_id = p_event and r.status = 'attending' and e.host_id = (select auth.uid());
$$;
revoke all on function public.organizer_profile(uuid), public.host_event_attendees(uuid) from public;
grant execute on function public.organizer_profile(uuid) to anon, authenticated;
grant execute on function public.host_event_attendees(uuid) to authenticated;
