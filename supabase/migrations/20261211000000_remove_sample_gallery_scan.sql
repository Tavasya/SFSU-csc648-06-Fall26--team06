-- Remove the sample 3D scan that was shown as the Creative Arts "Art Gallery"
-- room (room 4). It was third-party sample content and its file is gone from
-- Storage, so events at Creative Arts no longer offer a 3D preview. It was the
-- only splat (.spz) room; matching on that keeps the real scanned rooms safe.
-- Safe to re-run.
delete from public.rooms
where id = 4 and model_view_path like '%.spz';
