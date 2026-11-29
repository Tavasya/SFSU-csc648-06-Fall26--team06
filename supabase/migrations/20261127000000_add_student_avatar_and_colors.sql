-- Row level security
alter table public.colors enable row level security;
alter table public.student_avatar enable row level security;

drop policy if exists "Colors are viewable by authenticated users" on public.colors;
create policy "Colors are viewable by authenticated users"
  on public.colors for select
  to authenticated
  using (true);

drop policy if exists "Users can view their own avatar" on public.student_avatar;
drop policy if exists "Authenticated users can view all avatars" on public.student_avatar;
create policy "Authenticated users can view all avatars"
  on public.student_avatar for select
  to authenticated
  using (true);

drop policy if exists "Users can insert their own avatar" on public.student_avatar;
create policy "Users can insert their own avatar"
  on public.student_avatar for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists "Users can update their own avatar" on public.student_avatar;
create policy "Users can update their own avatar"
  on public.student_avatar for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());