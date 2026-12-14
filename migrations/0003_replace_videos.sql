-- Replace the dated videos with three Shorts from the yankeescentral channel.
-- Shorts are vertical, so videos get a flag that picks the 9:16 frame.
ALTER TABLE videos ADD COLUMN vertical INTEGER NOT NULL DEFAULT 0;

DELETE FROM videos;

INSERT INTO videos (title, youtube_id, description, category_id, featured, sort, vertical) VALUES
  ('Early in the Season 2024', 'EvHAOPdMVkY', '', (SELECT id FROM video_categories WHERE id = 2), 1, 0, 1),
  ('Mo Introduced During Old Timers Day 2025', 'l5Vsh0Iy30s', '', (SELECT id FROM video_categories WHERE id = 2), 0, 1, 1),
  ('View of the Entire Stadium from our Seats', 'fKqVZnVChoI', 'See the view before you buy. What broker lets you do that?', (SELECT id FROM video_categories WHERE id = 1), 0, 2, 1);

INSERT INTO settings (key, value) VALUES ('home_video_id', 'EvHAOPdMVkY')
  ON CONFLICT(key) DO UPDATE SET value = excluded.value;
INSERT INTO settings (key, value) VALUES ('seat_view_video_id', 'fKqVZnVChoI')
  ON CONFLICT(key) DO UPDATE SET value = excluded.value;
