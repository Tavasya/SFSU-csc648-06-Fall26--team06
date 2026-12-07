-- Host demographics: show every group, down to a single student (was five),
-- but only from students who made their profile public. Private profiles
-- still count as attendance everywhere else; here they are only counted, as
-- a single "Private profiles" row, so the host knows some attendees are left
-- out without learning anything about them.
-- Owner-only, and only students RSVP'd attending are counted; interested
-- RSVPs and saves stay private. Safe to re-run.
create or replace function public.host_demographics()
returns table(dimension text, label text, count bigint)
language sql stable security definer set search_path = public as $$
  with attendees as (
    select distinct r.user_id from public.event_rsvps r
    join public.events e on e.id = r.event_id
    where e.host_id = (select auth.uid()) and r.status = 'attending'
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

