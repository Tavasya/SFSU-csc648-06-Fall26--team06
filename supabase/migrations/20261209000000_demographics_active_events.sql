-- Attendee demographics count only active events: published, not cancelled
-- and not yet ended. Past and cancelled events drop out of the breakdown.
-- Adds the same breakdown for a single event (its attendees page).
-- Rules otherwise match 20261208000000_host_demographics_min_one.sql: only
-- students RSVP'd attending with a public profile are broken down, and a
-- "Private profiles" row counts attending students who keep theirs private.
-- Safe to re-run.

create or replace function public.host_demographics()
returns table(dimension text, label text, count bigint)
language sql stable security definer set search_path = public as $$
  with attendees as (
    select distinct r.user_id from public.event_rsvps r
    join public.events e on e.id = r.event_id
    where e.host_id = (select auth.uid()) and r.status = 'attending'
      and e.publication_status = 'published' and e.status = 'active' and e.end_date_time > now()
  ), shared as (
    select p.* from attendees a
    join public.student_profiles p on p.user_id = a.user_id
    where p.profile_public
  )
  select 'Academic year', academic_year, count(*) from shared
    where coalesce(academic_year, '') <> '' group by academic_year
  union all
  select 'Major', major, count(*) from shared
    where coalesce(major, '') <> '' group by major
  union all
  select 'Private', 'Private profiles', count(*) from attendees a
    where not exists (select 1 from shared s where s.user_id = a.user_id)
    having count(*) > 0;
$$;
revoke all on function public.host_demographics() from public, anon;
grant execute on function public.host_demographics() to authenticated;

-- One event. Only the event's host gets rows, and only while it's active.
create or replace function public.host_event_demographics(p_event uuid)
returns table(dimension text, label text, count bigint)
language sql stable security definer set search_path = public as $$
  with attendees as (
    select distinct r.user_id from public.event_rsvps r
    join public.events e on e.id = r.event_id
    where r.event_id = p_event and e.host_id = (select auth.uid()) and r.status = 'attending'
      and e.publication_status = 'published' and e.status = 'active' and e.end_date_time > now()
  ), shared as (
    select p.* from attendees a
    join public.student_profiles p on p.user_id = a.user_id
    where p.profile_public
  )
  select 'Academic year', academic_year, count(*) from shared
    where coalesce(academic_year, '') <> '' group by academic_year
  union all
  select 'Major', major, count(*) from shared
    where coalesce(major, '') <> '' group by major
  union all
  select 'Private', 'Private profiles', count(*) from attendees a
    where not exists (select 1 from shared s where s.user_id = a.user_id)
    having count(*) > 0;
$$;
revoke all on function public.host_event_demographics(uuid) from public, anon;
grant execute on function public.host_event_demographics(uuid) to authenticated;
