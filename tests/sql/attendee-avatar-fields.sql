-- Regression test: all fixtures are rolled back; no existing rows are changed.
begin;
set local statement_timeout = '20s';
do $$
declare
 host_id uuid := gen_random_uuid();
 viewer_id uuid := gen_random_uuid();
 attendee_id uuid := gen_random_uuid();
 test_event uuid := gen_random_uuid();
 row_data record;
begin
 insert into auth.users(id) values(host_id),(viewer_id),(attendee_id);
 insert into public.student_profiles(user_id,display_name,attendee_visible,profile_public,avatar_pants_color,avatar_presentation)
 values(viewer_id,'Avatar test viewer',true,true,'#1b1925','Masculine'),
 (attendee_id,'Avatar test attendee',true,false,'#7858ba','Feminine');
 insert into public.events(id,host_id,title,description,location_id,start_date_time,end_date_time,publication_status)
 values(test_event,host_id,'Avatar regression test','Temporary rollback-only avatar verification',
 (select id from public.locations limit 1),now()+interval '1 hour',now()+interval '2 hours','published');
 insert into public.event_rsvps(user_id,event_id,status) values(viewer_id,test_event,'attending'),(attendee_id,test_event,'attending');
 perform set_config('request.jwt.claim.sub',viewer_id::text,true);
 select * into strict row_data from public.event_attendees(test_event) where user_id=attendee_id;
 if row_data.avatar_pants_color <> '#7858ba' or row_data.avatar_presentation <> 'Feminine' then
  raise exception 'Avatar fields were not preserved';
 end if;
 if row_data.display_name is not null or row_data.major is not null then
  raise exception 'Private profile information leaked';
 end if;
 update public.student_profiles set attendee_visible=false where user_id=attendee_id;
 if exists(select 1 from public.event_attendees(test_event) where user_id=attendee_id) then
  raise exception 'Hidden attendee leaked';
 end if;
 perform set_config('request.jwt.claim.sub',host_id::text,true);
 if exists(select 1 from public.event_attendees(test_event)) then
  raise exception 'Non-attending caller received attendee data';
 end if;
 perform set_config('request.jwt.claim.sub','',true);
 if exists(select 1 from public.event_attendees(test_event)) then
  raise exception 'Unauthenticated caller received attendee data';
 end if;
 if has_function_privilege('anon','public.event_attendees(uuid)','EXECUTE') then
  raise exception 'Anonymous RPC permission granted';
 end if;
 if not has_function_privilege('authenticated','public.event_attendees(uuid)','EXECUTE') then
  raise exception 'Authenticated RPC permission missing';
 end if;
end $$;
rollback;
