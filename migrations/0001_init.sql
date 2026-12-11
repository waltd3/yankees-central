-- Yankees Central schema.

CREATE TABLE seats (
  id INTEGER PRIMARY KEY,
  section TEXT NOT NULL,
  row TEXT NOT NULL,
  seat_numbers TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  sort INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE seat_photos (
  id INTEGER PRIMARY KEY,
  seat_id INTEGER NOT NULL REFERENCES seats(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  caption TEXT NOT NULL DEFAULT '',
  sort INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE games (
  id INTEGER PRIMARY KEY,
  date TEXT NOT NULL,                 -- YYYY-MM-DD
  time TEXT,                          -- HH:MM, NULL = TBA
  opponent TEXT NOT NULL,             -- team code, see shared/teams.ts
  seat_id INTEGER NOT NULL REFERENCES seats(id),
  price_per_ticket INTEGER NOT NULL,  -- whole dollars
  quantities TEXT NOT NULL DEFAULT '2', -- how many can be bought together, e.g. "1,2"
  status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available','pending','sold','hidden')),
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX games_date ON games(date);

CREATE TABLE links (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  url TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  sort INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE quote_people (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  sort INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE quotes (
  id INTEGER PRIMARY KEY,
  person_id INTEGER NOT NULL REFERENCES quote_people(id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  sort INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE video_categories (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  sort INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE videos (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  youtube_id TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  category_id INTEGER REFERENCES video_categories(id) ON DELETE SET NULL,
  featured INTEGER NOT NULL DEFAULT 0,
  sort INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE faqs (
  id INTEGER PRIMARY KEY,
  question TEXT NOT NULL,
  answer TEXT NOT NULL DEFAULT '',
  sort INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE posts (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  body TEXT NOT NULL DEFAULT '',
  published_at TEXT NOT NULL,         -- YYYY-MM-DD
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published','draft'))
);
CREATE INDEX posts_published ON posts(status, published_at);

CREATE TABLE messages (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL,
  ip_hash TEXT NOT NULL DEFAULT '',
  read INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX messages_ip ON messages(ip_hash, created_at);

CREATE TABLE cl_templates (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  scope TEXT NOT NULL DEFAULT 'all' CHECK (scope IN ('all','game')),
  title TEXT NOT NULL,
  location TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL,
  game_line TEXT NOT NULL DEFAULT '',
  sort INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL DEFAULT ''
);
