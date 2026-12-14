-- Bring the 2011-era text up to date, put the club access up front, and add
-- the "email me when games are listed" list.
--
-- Every content change only applies while the old text is still there, so
-- anything already rewritten in the admin is left alone.

-- ---- Email list for "tell me when games are up" ----

CREATE TABLE subscribers (
  id INTEGER PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  ip_hash TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX subscribers_ip ON subscribers(ip_hash, created_at);

-- ---- Club access: the main selling point, editable in one place ----

INSERT INTO settings (key, value) VALUES
  ('included_line', 'Audi Yankees Club & Pepsi Lounge access included'),
  ('clubs_html', '<p>Every ticket we sell gets you into two indoor clubs. No extra ticket needed.</p><h3>Audi Yankees Club</h3><p>In left field on the suite level, with a bar and a dining area that look out on the field through floor-to-ceiling windows. It''s climate controlled, which is really good when it''s too cold or too warm outside, and the game is on the TVs so you won''t miss a beat.</p><h3>Pepsi Lounge</h3><p>In center field, right above Monument Park. Indoor sports bar seats with a dead-center view of the field.</p>')
  ON CONFLICT(key) DO NOTHING;

UPDATE settings SET value = '<ul><li><strong>Every ticket gets you into the Audi Yankees Club and the Pepsi Lounge.</strong></li><li>These are our personal season tickets. They are not sold through a ticket broker.</li><li>No hidden add-on fees!</li><li>We have these seats because we think they are some of the best in the Stadium. The view of the entire field is awesome!</li><li>No tricks. All seats are together. What you see is what you get.</li><li>Based on the quality and location of the seats, we believe the prices are very reasonable.</li><li>We use PayPal for security, and transfer the tickets straight to your MLB Ballpark app.</li><li>Back when we sold on eBay we had a 100% positive feedback rating. A few of our favorite comments:<br><i>"Great seats, quick response and follow up. Awesome view of the field."<br>"Great seller! Very fast with sending tickets and great seats!!"<br>"Excellent transaction/seats... purchase with extreme confidence."<br>"Thank you, it was a winning game as well!"</i></li><li>Walter''s only fear is selling Yankee tickets to Red Sox fans, so if you happen to be one of those poor unfortunate individuals, please don''t let Walter know... he goes off the deep end!</li></ul>'
  WHERE key = 'why_buy_html' AND value LIKE '%1893 Club%';

UPDATE cl_templates SET body = REPLACE(REPLACE(REPLACE(body,
    'Pepsi Club', 'Pepsi Lounge'),
    'PEPSI AND AUDI CLUB', 'THE AUDI CLUB AND PEPSI LOUNGE'),
    'Pepsi AND Audi Club', 'Audi Club AND the Pepsi Lounge');

-- ---- Settings text ----

UPDATE settings SET value = 'DJ walks on water, Mo is Mo, and winning is everything.'
  WHERE key = 'tagline' AND value = 'Your home for all things Yankees';

UPDATE settings SET value = REPLACE(value, 'DJ walks on water, Mo is Mo, winning is everything', 'DJ walks on water, Mo is Mo, the Judge is always in session, winning is everything')
  WHERE key = 'about_html' AND value NOT LIKE '%Judge%';

UPDATE settings SET value = REPLACE(value, '</ul>', '<li>If a game is rained out, your tickets are good for the makeup date.</li></ul>')
  WHERE key = 'terms_html' AND value NOT LIKE '%rain%';

-- ---- Stadium guide ----

UPDATE faqs SET question = 'Getting there and parking', sort = 0, answer = '<p>Take the train if you can. The 4, B and D subway lines stop at 161 St–Yankee Stadium, right outside the gates, and Metro-North''s Hudson Line stops at Yankees–E 153 St, a short walk away.</p><p>If you drive, the garages right by the Stadium run roughly $25 to $50 a game, more for the big ones. The lots further up River Avenue are cheaper but fill up fast. If you don''t mind a 15-minute walk you can still find street parking up on and around River Avenue. Just make sure nothing of value is left in your car no matter where you park.</p><p><em>The garages and lots around the Stadium are NOT owned or run by the Yankees. Don''t get mad at the Yankees for the cost of parking.</em></p>'
  WHERE id = 1 AND answer LIKE '%2011 season%';

UPDATE faqs SET question = 'Which gate to use', sort = 1, answer = '<p>Like anything else you need to know the tricks of the trade. Gates open 90 minutes before the first pitch unless the Yankees say otherwise.</p><p>The best (quickest) gate is Gate 8, by the left field bleachers. It is the best way to get on line for Monument Park: go straight in and follow the signs.</p><p>Gate 6 takes you right into the Great Hall. The lines here are usually a little longer, but for a first-time visitor to the Stadium it is really worth the wait. The first look can be quite emotional for a real Yankee fan.</p><p>Gates 2 and 4 are nothing special from a fan''s point of view.</p>'
  WHERE id = 2 AND answer LIKE '%2 hours before%';

UPDATE faqs SET sort = 4, answer = '<p>Monument Park is NOT where famous past Yankees are buried. It is a tribute to famous past Yankees and to famous events at Yankee Stadium. It opens with the gates and closes 45 minutes before the first pitch. It is NOT open during or after the game.</p><p>My recommendation: if you have never seen Monument Park and you don''t want to miss out, get there early. Time it to get to the Stadium just as the gates open, use the Gate 8 shortcut above, and get on line before you do anything else. You should be golden.</p>'
  WHERE id = 3 AND answer LIKE '%about 1 hour%';

UPDATE faqs SET sort = 5 WHERE id = 4;

UPDATE faqs SET question = 'The clubs that come with our tickets', sort = 3, answer = '<p>Every ticket we sell gets you into two indoor clubs: the <strong>Audi Yankees Club</strong> and the <strong>Pepsi Lounge</strong>. No extra ticket needed.</p><p><strong>Audi Yankees Club.</strong> In left field on the suite level. There is a bar area which is quite nice, and a dining area. Both have a view of the field through floor-to-ceiling windows. It is climate controlled, which is really good when it is too cold or too warm outside, and the game is on the TVs so you won''t miss a beat.</p><p><strong>Pepsi Lounge.</strong> In center field, right above Monument Park. Indoor sports bar seats with a dead-center view of the field.</p>'
  WHERE id = 5 AND answer LIKE '%Mohegan Sun%';

INSERT INTO faqs (question, answer, sort)
  SELECT 'What to bring (and what to leave home)', '<ul><li>One soft-sided bag no bigger than 16 × 16 × 8 inches, plus one small item. No hard-sided bags.</li><li>Water: a sealed plastic bottle up to 1 liter, or an empty reusable bottle (not glass) up to 24 oz.</li><li>No glass bottles or cans, laser pointers or selfie sticks.</li><li>The Stadium is cashless. Bring a card or pay with your phone.</li><li>There is nowhere to check a bag, so leave the luggage at the hotel.</li></ul><p>The Yankees change these rules now and then, so check yankees.com before you go.</p>', 2
  WHERE NOT EXISTS (SELECT 1 FROM faqs WHERE question LIKE 'What to bring%');

-- ---- Quotes ----

UPDATE quote_people SET description = 'Yogi supposedly said all of these over the years. As he put it himself: "I didn''t really say everything I said."'
  WHERE id = 1 AND description LIKE 'These quotes are all supposedly%';

UPDATE quote_people SET description = 'Calls from John Sterling, the voice of Yankees radio from 1989 until he retired in 2024. Funny, colorful and all his own.'
  WHERE id = 2 AND description LIKE 'Quotes from Yankee Radio announcer%';

UPDATE quote_people SET name = 'The legends' WHERE id = 4 AND name = 'Misc';

-- Same quote twice in the Yogi list.
DELETE FROM quotes WHERE id = 26 AND text LIKE 'Baseball is ninety percent mental%'
  AND EXISTS (SELECT 1 FROM quotes WHERE id = 22 AND text LIKE 'Baseball is ninety percent mental%');

UPDATE quotes SET text = REPLACE(text, 'perople''s', 'people''s') WHERE id = 20;
UPDATE quotes SET text = REPLACE(text, 'nickle', 'nickel') WHERE id = 21;
UPDATE quotes SET text = 'I want to thank you for making this day necessary.', note = 'At his Hall of Fame induction'
  WHERE id = 8 AND text LIKE 'At Yogi Berra%';
UPDATE quotes SET text = 'You mean now?', note = 'When asked what time it was'
  WHERE id = 7 AND text LIKE 'When asked what time%';
UPDATE quotes SET text = 'We made too many wrong mistakes.', note = 'On losing the 1960 World Series to Pittsburgh'
  WHERE id = 12 AND text LIKE 'On why NY lost%';
UPDATE quotes SET text = 'He hits from both sides of the plate. He''s amphibious.'
  WHERE id = 25 AND text LIKE '%amphibious. Yogi Berra';

-- Misspelled player names in the Sterling calls.
UPDATE quotes SET text = REPLACE(text, 'Rodriquez', 'Rodriguez') WHERE id = 48;
UPDATE quotes SET text = 'Mark Teixeira - A Text Message from Mark Teixeira / You''re on the Mark, Teixeira' WHERE id = 51 AND text LIKE 'Mark Texeria%';
UPDATE quotes SET text = REPLACE(text, 'Willliams', 'Williams') WHERE id = 56;
UPDATE quotes SET text = REPLACE(text, 'Jeterinan', 'Jeterian') WHERE id = 49;
UPDATE quotes SET text = REPLACE(text, 'Bobby Abrea', 'Bobby Abreu') WHERE id = 59;
UPDATE quotes SET text = REPLACE(REPLACE(text, 'Matusi', 'Matsui'), 'Thiller', 'Thriller') WHERE id = 60;

INSERT INTO quotes (person_id, text, note, sort)
  SELECT 2, 'Aaron Judge - All rise! Here comes the Judge!', '', 100
  WHERE EXISTS (SELECT 1 FROM quote_people WHERE id = 2)
    AND NOT EXISTS (SELECT 1 FROM quotes WHERE text LIKE '%All rise!%');

INSERT INTO quotes (person_id, text, note, sort)
  SELECT 4, q.text, q.note, q.sort FROM (
    SELECT 'Today I consider myself the luckiest man on the face of the earth.' AS text, 'Lou Gehrig, July 4, 1939' AS note, 0 AS sort
    UNION ALL SELECT 'I want to thank the Good Lord for making me a Yankee.', 'Joe DiMaggio, 1949', 1
    UNION ALL SELECT 'Holy cow!', 'Phil Rizzuto, on just about everything', 2
    UNION ALL SELECT 'If I''d known I was going to live this long, I''d have taken better care of myself.', 'Mickey Mantle', 3
    UNION ALL SELECT 'There may be people that have more talent than you, but there''s no excuse for anyone to work harder than you do.', 'Derek Jeter', 4
  ) AS q
  WHERE EXISTS (SELECT 1 FROM quote_people WHERE id = 4)
    AND NOT EXISTS (SELECT 1 FROM quotes WHERE person_id = 4);
