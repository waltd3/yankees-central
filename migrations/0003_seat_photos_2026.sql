-- Replace the photos carried over from the old site with the 2026 set.
-- Only the built-in photos (/images/seats/...) are replaced; photos uploaded
-- from the admin (/media/...) are left as they are.

DELETE FROM seat_photos WHERE url LIKE '/images/seats/%';

INSERT INTO seat_photos (seat_id, url, caption, sort) VALUES
  (1, '/images/seats/seat-1.jpg', 'The view from our seats', 0),
  (1, '/images/seats/seat-2.jpg', 'A day game from Section 420B', 1),
  (1, '/images/seats/seat-3.jpg', 'Right behind home plate', 2),
  (1, '/images/seats/seat-4.jpg', 'Under the overhang', 3),
  (1, '/images/seats/seat-5.jpg', 'Sunset over the Bronx', 4),
  (1, '/images/seats/seat-6.jpg', 'A closer look at the field', 5),
  (1, '/images/seats/seat-7.jpg', 'World Series night', 6),
  (1, '/images/seats/seat-8.jpg', 'Postseason baseball', 7),
  (1, '/images/seats/seat-9.jpg', 'A full house', 8);
