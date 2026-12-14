import { Hono } from "hono";
import type { AppEnv } from "../env";
import { all, first, getSettings, excerpt } from "../db";
import { contactSchema, subscribeSchema, type Faq, type GameWithSeat, type Link, type Post, type PostSummary, type Quote, type QuotePerson, type SeatPhoto, type Video, type VideoCategory, type Seat, type SiteInfo } from "../../shared/schema";
import { isValidYmd, todayInNewYork } from "../../shared/dates";
import { payPalLink } from "../../shared/paypal";

const GAME_SELECT = `SELECT g.id, g.date, g.time, g.opponent, g.seat_id, g.price_per_ticket, g.quantities, g.status, g.notes,
  s.section, s.row, s.seat_numbers FROM games g JOIN seats s ON s.id = g.seat_id`;

export const publicRoutes = new Hono<AppEnv>();

publicRoutes.get("/site", async (c) => {
  c.header("Cache-Control", "public, max-age=60");
  const settings = await getSettings(c.env.DB, true);
  // The setting is only a YouTube id; the Videos list knows whether it's a vertical Short.
  const seatVideo = settings.seat_view_video_id
    ? await first<{ vertical: boolean }>(c.env.DB, "SELECT vertical FROM videos WHERE youtube_id = ? ORDER BY vertical DESC LIMIT 1", settings.seat_view_video_id)
    : null;
  const site: SiteInfo = { ...settings, seat_view_video_vertical: seatVideo?.vertical ?? false };
  return c.json(site);
});

publicRoutes.get("/home", async (c) => {
  const today = todayInNewYork();
  const [games, featured, posts, seat] = await Promise.all([
    all<GameWithSeat>(c.env.DB, `${GAME_SELECT} WHERE g.date >= ? AND g.status = 'available' ORDER BY g.date, g.time LIMIT 6`, today),
    all<Video>(c.env.DB, "SELECT * FROM videos WHERE featured = 1 ORDER BY sort, id DESC LIMIT 1"),
    all<Post>(c.env.DB, "SELECT * FROM posts WHERE status = 'published' ORDER BY published_at DESC, id DESC LIMIT 1"),
    first<Seat>(c.env.DB, "SELECT * FROM seats ORDER BY sort, id LIMIT 1"),
  ]);
  const latest = posts[0] ? { ...posts[0], body: undefined, excerpt: excerpt(posts[0].body) } : null;
  return c.json({ games, featuredVideo: featured[0] ?? null, latestPost: latest, seat });
});

/** The seats and every photo of them, for the Our seats page. */
publicRoutes.get("/seats", async (c) => {
  const [seats, photos] = await Promise.all([
    all<Seat>(c.env.DB, "SELECT * FROM seats ORDER BY sort, id"),
    all<SeatPhoto>(c.env.DB, "SELECT * FROM seat_photos ORDER BY seat_id, sort, id"),
  ]);
  return c.json({ seats, photos });
});

/** Upcoming games (everything not hidden, from today on). */
publicRoutes.get("/games", async (c) => {
  const today = todayInNewYork();
  return c.json(await all<GameWithSeat>(c.env.DB, `${GAME_SELECT} WHERE g.date >= ? AND g.status != 'hidden' ORDER BY g.date, g.time`, today));
});

publicRoutes.get("/games/month/:year/:month", async (c) => {
  const y = Number(c.req.param("year"));
  const m = Number(c.req.param("month"));
  if (!Number.isInteger(y) || !Number.isInteger(m) || m < 1 || m > 12) return c.json({ error: "Bad month" }, 400);
  const from = `${y}-${String(m).padStart(2, "0")}-01`;
  const to = `${y}-${String(m).padStart(2, "0")}-31`;
  return c.json(await all<GameWithSeat>(c.env.DB, `${GAME_SELECT} WHERE g.date BETWEEN ? AND ? AND g.status != 'hidden' ORDER BY g.date, g.time`, from, to));
});

/** Everything the buy page needs for one date: games (usually one), seat photos and PayPal links. */
publicRoutes.get("/games/:date", async (c) => {
  const date = c.req.param("date");
  if (!isValidYmd(date)) return c.json({ error: "Bad date" }, 400);
  const [games, settings] = await Promise.all([
    all<GameWithSeat>(c.env.DB, `${GAME_SELECT} WHERE g.date = ? AND g.status != 'hidden' ORDER BY g.time`, date),
    getSettings(c.env.DB),
  ]);
  if (!games.length) return c.json({ error: "No tickets for that date" }, 404);
  const seatIds = [...new Set(games.map((g) => g.seat_id))];
  const photos = await all<SeatPhoto>(c.env.DB, `SELECT * FROM seat_photos WHERE seat_id IN (${seatIds.map(() => "?").join(",")}) ORDER BY sort, id`, ...seatIds);
  const seats = await all<Seat>(c.env.DB, `SELECT * FROM seats WHERE id IN (${seatIds.map(() => "?").join(",")})`, ...seatIds);
  const past = date < todayInNewYork();
  const detail = games.map((g) => ({
    ...g,
    options:
      g.status === "available" && !past
        ? g.quantities.split(",").map(Number).filter((n) => n > 0).map((qty) => ({
            qty,
            total: qty * g.price_per_ticket,
            url: payPalLink(g, qty, { business: settings.paypal_business, paypalMe: settings.paypal_me, siteUrl: c.env.SITE_URL }),
          }))
        : [],
  }));
  return c.json({ games: detail, seats, photos, past });
});

publicRoutes.get("/videos", async (c) => {
  const cat = c.req.query("category");
  const [videos, categories] = await Promise.all([
    cat
      ? all<Video>(c.env.DB, "SELECT * FROM videos WHERE category_id = ? ORDER BY sort, id DESC", Number(cat))
      : all<Video>(c.env.DB, "SELECT * FROM videos ORDER BY featured DESC, sort, id DESC"),
    all<VideoCategory>(c.env.DB, "SELECT * FROM video_categories ORDER BY sort, id"),
  ]);
  return c.json({ videos, categories });
});

publicRoutes.get("/quotes", async (c) => {
  const [people, quotes] = await Promise.all([
    all<QuotePerson>(c.env.DB, "SELECT * FROM quote_people ORDER BY sort, id"),
    all<Quote>(c.env.DB, "SELECT * FROM quotes ORDER BY sort, id"),
  ]);
  return c.json(people.map((p) => ({ ...p, quotes: quotes.filter((q) => q.person_id === p.id) })));
});

publicRoutes.get("/links", async (c) => c.json(await all<Link>(c.env.DB, "SELECT * FROM links ORDER BY sort, id")));
publicRoutes.get("/faqs", async (c) => c.json(await all<Faq>(c.env.DB, "SELECT * FROM faqs ORDER BY sort, id")));

const PAGE_SIZE = 10;
publicRoutes.get("/posts", async (c) => {
  const page = Math.max(1, Number(c.req.query("page")) || 1);
  const rows = await all<Post>(c.env.DB, "SELECT * FROM posts WHERE status = 'published' ORDER BY published_at DESC, id DESC LIMIT ? OFFSET ?", PAGE_SIZE + 1, (page - 1) * PAGE_SIZE);
  const posts: PostSummary[] = rows.slice(0, PAGE_SIZE).map(({ body, ...p }) => ({ ...p, excerpt: excerpt(body) }));
  return c.json({ posts, page, hasMore: rows.length > PAGE_SIZE });
});

publicRoutes.get("/posts/:slug", async (c) => {
  const post = await first<Post>(c.env.DB, "SELECT * FROM posts WHERE slug = ? AND status = 'published'", c.req.param("slug"));
  return post ? c.json(post) : c.json({ error: "Post not found" }, 404);
});

async function sha256(s: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** "Email me when games are listed." Signing up twice is fine and changes nothing. */
publicRoutes.post("/subscribe", async (c) => {
  const parsed = subscribeSchema.safeParse(await c.req.json().catch(() => ({})));
  if (!parsed.success) return c.json({ error: parsed.error.issues[0]?.message ?? "Please check your email" }, 400);
  if (parsed.data.website) return c.json({ ok: true });
  const ipHash = await sha256(`yc:${c.req.header("CF-Connecting-IP") ?? "local"}`);
  const recent = await first<{ n: number }>(c.env.DB, "SELECT COUNT(*) AS n FROM subscribers WHERE ip_hash = ? AND created_at > datetime('now', '-1 hour')", ipHash);
  if ((recent?.n ?? 0) >= 5) return c.json({ error: "Thanks! Please try again in a little while." }, 429);
  await c.env.DB.prepare("INSERT INTO subscribers (email, ip_hash) VALUES (?, ?) ON CONFLICT(email) DO NOTHING")
    .bind(parsed.data.email.trim().toLowerCase(), ipHash)
    .run();
  return c.json({ ok: true });
});

publicRoutes.post("/contact", async (c) => {
  const parsed = contactSchema.safeParse(await c.req.json().catch(() => ({})));
  if (!parsed.success) return c.json({ error: parsed.error.issues[0]?.message ?? "Please check the form" }, 400);
  const { website, ...msg } = parsed.data;
  // Bots fill in the hidden "website" field; pretend it worked.
  if (website) return c.json({ ok: true });
  const ipHash = await sha256(`yc:${c.req.header("CF-Connecting-IP") ?? "local"}`);
  const recent = await first<{ n: number }>(c.env.DB, "SELECT COUNT(*) AS n FROM messages WHERE ip_hash = ? AND created_at > datetime('now', '-1 hour')", ipHash);
  if ((recent?.n ?? 0) >= 3) return c.json({ error: "Thanks! We already have your message. Please try again in a little while." }, 429);
  await c.env.DB.prepare("INSERT INTO messages (name, email, phone, message, ip_hash) VALUES (?, ?, ?, ?, ?)")
    .bind(msg.name, msg.email, msg.phone, msg.message, ipHash)
    .run();
  return c.json({ ok: true });
});
