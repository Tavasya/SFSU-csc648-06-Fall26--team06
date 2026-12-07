-- PostgreSQL requires recreating a function when its returned columns change.
-- Run atomically so callers never see a missing RPC or temporary public grants.
begin;
set local lock_timeout = '2s';
drop function public.event_attendees(uuid);
create function public.event_attendees(p_event uuid)
returns table(user_id uuid, display_name text, academic_year text, major text, interests text[], avatar_skin_color text, avatar_hair_color text, avatar_shirt_color text, avatar_pants_color text, avatar_presentation text)
language sql stable security definer set search_path = public as $$
  select p.user_id, case when p.profile_public then p.display_name end,
    case when p.profile_public then p.academic_year end, case when p.profile_public then p.major end,
    case when p.profile_public then coalesce(array(select c.name from public.categories c where c.id = any(coalesce(pref.category_ids, '{}')) order by c.name), '{}') else '{}'::text[] end,
    p.avatar_skin_color, p.avatar_hair_color, p.avatar_shirt_color, p.avatar_pants_color, p.avatar_presentation
  from public.event_rsvps r join public.student_profiles p on p.user_id = r.user_id
  left join public.student_preferences pref on pref.user_id = p.user_id
  join public.events e on e.id = r.event_id
  where r.event_id = p_event and r.status = 'attending' and p.attendee_visible
    and e.publication_status = 'published' and e.status = 'active' and e.end_date_time > now()
    and exists (select 1 from public.event_rsvps me join public.student_profiles mp on mp.user_id = me.user_id
      where me.event_id = p_event and me.user_id = (select auth.uid()) and me.status = 'attending' and mp.attendee_visible);
$$;

revoke all on function public.event_attendees(uuid) from public, anon;
grant execute on function public.event_attendees(uuid) to authenticated;
commit;
