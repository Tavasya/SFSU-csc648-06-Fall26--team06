-- Removed. This migration used to add a sample 3D scan as the Creative Arts
-- "Art Gallery" room. The scan was third-party sample content, so it is no
-- longer part of GatorAid; 20261211000000_remove_sample_gallery_scan.sql removes
-- the room where it was already added. Kept as a no-op so migration order
-- stays the same.
select 1;
