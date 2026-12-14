import { z } from "zod";

export const GAME_STATUSES = ["available", "pending", "sold", "hidden"] as const;
export type GameStatus = (typeof GAME_STATUSES)[number];

const ymd = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");
const hm = z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM").nullable();
const quantities = z.string().regex(/^\d+(,\d+)*$/, "Like 2 or 1,2");
const text = (max = 500) => z.string().trim().max(max);
const html = z.string().max(200_000);

export type FieldType = "text" | "textarea" | "html" | "url" | "int" | "bool" | "date" | "time" | "select" | "youtube" | "image";

export type Field = {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  help?: string;
  options?: { value: string; label: string }[];
  /** select with a type-to-search box instead of a plain dropdown */
  searchable?: boolean;
  /** select whose options come from another resource */
  ref?: { resource: string; labelField: string };
  hideInList?: boolean;
};

/**
 * The admin "resources": every simple list dad can add to, edit and delete.
 * The API and the admin screens are both driven by this table.
 */
export const RESOURCES = {
  games: {
    table: "games",
    label: "Games",
    order: "date ASC, time ASC",
    schema: z.object({
      date: ymd,
      time: hm,
      opponent: z.string().min(2).max(4),
      seat_id: z.number().int().positive(),
      price_per_ticket: z.number().int().positive().max(100000),
      quantities,
      status: z.enum(GAME_STATUSES),
      notes: text(2000).default(""),
    }),
  },
  seats: {
    table: "seats",
    label: "Seats",
    order: "sort, id",
    schema: z.object({
      section: text(20).min(1),
      row: text(20).min(1),
      seat_numbers: text(40).min(1),
      description: text(4000).default(""),
      sort: z.number().int().default(0),
    }),
  },
  seat_photos: {
    table: "seat_photos",
    label: "Seat photos",
    order: "sort, id",
    schema: z.object({
      seat_id: z.number().int().positive(),
      url: text(500).min(1),
      caption: text(300).default(""),
      sort: z.number().int().default(0),
    }),
  },
  links: {
    table: "links",
    label: "Links",
    order: "sort, id",
    schema: z.object({
      title: text(200).min(1),
      url: z.url().max(1000),
      description: text(2000).default(""),
      sort: z.number().int().default(0),
    }),
  },
  quote_people: {
    table: "quote_people",
    label: "Quote groups",
    order: "sort, id",
    schema: z.object({
      name: text(100).min(1),
      description: text(2000).default(""),
      sort: z.number().int().default(0),
    }),
  },
  quotes: {
    table: "quotes",
    label: "Quotes",
    order: "person_id, sort, id",
    schema: z.object({
      person_id: z.number().int().positive(),
      text: text(2000).min(1),
      note: text(1000).default(""),
      sort: z.number().int().default(0),
    }),
  },
  video_categories: {
    table: "video_categories",
    label: "Video categories",
    order: "sort, id",
    schema: z.object({
      name: text(100).min(1),
      sort: z.number().int().default(0),
    }),
  },
  videos: {
    table: "videos",
    label: "Videos",
    order: "sort, id DESC",
    schema: z.object({
      title: text(200).min(1),
      youtube_id: z.string().regex(/^[A-Za-z0-9_-]{11}$/, "Paste a YouTube link"),
      description: text(2000).default(""),
      category_id: z.number().int().positive().nullable().default(null),
      featured: z.boolean().default(false),
      vertical: z.boolean().default(false),
      sort: z.number().int().default(0),
    }),
  },
  faqs: {
    table: "faqs",
    label: "Stadium FAQ",
    order: "sort, id",
    schema: z.object({
      question: text(300).min(1),
      answer: html,
      sort: z.number().int().default(0),
    }),
  },
  posts: {
    table: "posts",
    label: "Blog posts",
    order: "published_at DESC, id DESC",
    schema: z.object({
      title: text(200).min(1),
      slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Lowercase words joined by -").max(120).or(z.literal("")).default(""),
      body: html,
      published_at: ymd,
      status: z.enum(["published", "draft"]),
    }),
  },
  messages: {
    table: "messages",
    label: "Messages",
    order: "created_at DESC",
    readOnly: true,
    schema: z.object({ read: z.boolean() }),
  },
  subscribers: {
    table: "subscribers",
    label: "Email list",
    order: "created_at DESC",
    readOnly: true,
    schema: z.object({}),
  },
  cl_templates: {
    table: "cl_templates",
    label: "Craigslist templates",
    order: "scope, sort, id",
    schema: z.object({
      name: text(100).min(1),
      scope: z.enum(["all", "game"]),
      title: text(300).min(1),
      location: text(300).default(""),
      body: text(20000).min(1),
      game_line: text(1000).default(""),
      sort: z.number().int().default(0),
    }),
  },
} as const;

export type ResourceName = keyof typeof RESOURCES;
export const BOOL_COLUMNS = new Set(["featured", "vertical", "read"]);

/** Settings dad can edit, with which ones are shown on the public site. */
export const SETTINGS = [
  { key: "contact_email", label: "Contact email", type: "text", public: true },
  { key: "phone", label: "Phone (optional)", type: "text", public: true },
  { key: "paypal_business", label: "PayPal email that receives payments", type: "text", public: false, help: "The email address of your PayPal account. Buyers pay this account." },
  { key: "paypal_me", label: "paypal.me name (only if no PayPal email above)", type: "text", public: false },
  { key: "home_video_id", label: "Home page video (YouTube link)", type: "youtube", public: true },
  { key: "seat_view_video_id", label: "\"See the view\" video on ticket pages (YouTube link)", type: "youtube", public: true },
  { key: "included_line", label: "What comes with every ticket (one short line)", type: "text", public: true, help: "Shown on every game, the buy box and the home page, e.g. Audi Yankees Club & Pepsi Lounge access included." },
  { key: "clubs_html", label: "About the clubs (Our seats page)", type: "html", public: true },
  { key: "tagline", label: "Tagline (footer)", type: "text", public: true },
  { key: "about_html", label: "About us", type: "html", public: true },
  { key: "why_buy_html", label: "Why buy from us", type: "html", public: true },
  { key: "terms_html", label: "Ticket terms", type: "html", public: true },
  { key: "delivery_html", label: "After you pay (thank-you page)", type: "html", public: true },
  { key: "twitter_url", label: "X / Twitter link", type: "text", public: true },
  { key: "youtube_url", label: "YouTube channel link", type: "text", public: true },
  { key: "facebook_url", label: "Facebook link", type: "text", public: true },
] as const;

export type SettingKey = (typeof SETTINGS)[number]["key"];
export type Settings = Partial<Record<SettingKey, string>>;
/** Public settings plus what the site works out from them. */
export type SiteInfo = Settings & { seat_view_video_vertical?: boolean };

export const contactSchema = z.object({
  name: text(100).min(1, "Please enter your name"),
  email: z.email("Please enter a valid email").max(200),
  phone: text(30).default(""),
  message: text(5000).min(1, "Please enter a message"),
  website: z.string().max(200).default(""), // honeypot, must stay empty
});

export const subscribeSchema = z.object({
  email: z.email("Please enter a valid email").max(200),
  website: z.string().max(200).default(""), // honeypot, must stay empty
});

// ---- Rows as returned by the API ----

export type Seat = { id: number; section: string; row: string; seat_numbers: string; description: string; sort: number };
export type SeatPhoto = { id: number; seat_id: number; url: string; caption: string; sort: number };
export type Game = {
  id: number; date: string; time: string | null; opponent: string; seat_id: number;
  price_per_ticket: number; quantities: string; status: GameStatus; notes: string;
};
export type GameWithSeat = Game & { section: string; row: string; seat_numbers: string };
export type BuyOption = { qty: number; total: number; url: string | null };
export type GameDetail = GameWithSeat & { options: BuyOption[] };
export type Link = { id: number; title: string; url: string; description: string; sort: number };
export type QuotePerson = { id: number; name: string; description: string; sort: number };
export type Quote = { id: number; person_id: number; text: string; note: string; sort: number };
export type VideoCategory = { id: number; name: string; sort: number };
export type Video = { id: number; title: string; youtube_id: string; description: string; category_id: number | null; featured: boolean; vertical: boolean; sort: number };
export type Faq = { id: number; question: string; answer: string; sort: number };
export type Post = { id: number; title: string; slug: string; body: string; published_at: string; status: "published" | "draft" };
export type PostSummary = Omit<Post, "body"> & { excerpt: string };
export type Message = { id: number; name: string; email: string; phone: string; message: string; created_at: string; read: boolean };
export type Subscriber = { id: number; email: string; created_at: string };
export type ClTemplateRow = { id: number; name: string; scope: "all" | "game"; title: string; location: string; body: string; game_line: string; sort: number };
