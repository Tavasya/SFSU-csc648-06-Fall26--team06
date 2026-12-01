alter table public.student_profiles
  add column avatar_pants_color text not null default '#1b1925',
  drop constraint student_profiles_avatar_shirt_color_check,
  add constraint student_profiles_avatar_shirt_color_check check (avatar_shirt_color in ('#532b88', '#245c94', '#307357', '#ad4a4a', '#e6b84a', '#7858ba', '#e8ac0a', '#3070ea', '#1f9d63', '#dc4438', '#1b1925', '#ffffff', '#f28c45', '#ed80a9', '#3ab6b2', '#7b8494', '#694b36')),
  add constraint student_profiles_avatar_pants_color_check check (avatar_pants_color in ('#1b1925', '#7858ba', '#e8ac0a', '#3070ea', '#1f9d63', '#dc4438', '#ffffff', '#f28c45', '#ed80a9', '#3ab6b2', '#7b8494', '#694b36'));
