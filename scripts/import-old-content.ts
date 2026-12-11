// One-time import of the old Django site's evergreen content into
// migrations/0002_seed_content.sql. Run with `npm run import:old` (needs the
// old site checked out at ./old-site). The output is committed, so the old
// site isn't needed after this.
//
// Imported: seats, seat photos (already copied to public/images/seats), quotes,
// stadium FAQ, blog posts, the about / why-buy copy, two videos, press links,
// and the Craigslist ads rewritten as editable templates. NOT imported: the
// 2014 games, test links/videos, users, passwords or any other secret.

import { readFileSync, writeFileSync } from "node:fs";

const OLD = "old-site/YankeesCentral/test_fixtures";
const OUT = "migrations/0002_seed_content.sql";

type Fixture = { pk: number; model: string; fields: Record<string, unknown> };
const load = (p: string): Fixture[] => JSON.parse(readFileSync(`${OLD}/${p}/fixtures/initial_data.json`, "utf8"));

const q = (v: unknown): string => {
  if (v === null || v === undefined) return "NULL";
  if (typeof v === "number") return String(v);
  if (typeof v === "boolean") return v ? "1" : "0";
  return `'${String(v).replace(/'/g, "''")}'`;
};
const insert = (table: string, rows: Record<string, unknown>[]): string =>
  rows.length
    ? rows.map((r) => `INSERT INTO ${table} (${Object.keys(r).join(", ")}) VALUES (${Object.values(r).map(q).join(", ")});`).join("\n") + "\n"
    : "";

/** Keep simple formatting; drop scripts, styles, event handlers and empty paragraphs. */
function cleanHtml(html: string): string {
  return html
    .replace(/<(script|style|iframe|object|embed)[\s\S]*?<\/\1>/gi, "")
    .replace(/\s(on\w+|style|class)="[^"]*"/gi, "")
    .replace(/<p>(\s|&nbsp;|<br\s*\/?>)*<\/p>/gi, "")
    .replace(/<div>/gi, "<p>")
    .replace(/<\/div>/gi, "</p>")
    .trim();
}

const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80) || "post";

let sql = "-- Content imported from the old yankeescentral.com site by scripts/import-old-content.ts.\n-- Everything here can be edited or deleted from the admin.\n\n";

// ---- Seats and photos ----
sql += insert("seats", [
  { id: 1, section: "420B", row: "9", seat_numbers: "1-2", sort: 0,
    description: "On the aisle, under the overhang and protected from the rain. Directly behind home plate with a great view of the entire field. Both seats are together." },
]);
const captions = ["The view from our seats", "Looking out from Section 420B", "Right behind home plate", "Under the overhang", "A full view of the field", "Game day from our seats"];
sql += insert("seat_photos", captions.map((caption, i) => ({ id: i + 1, seat_id: 1, url: `/images/seats/seat-${i + 1}.jpg`, caption, sort: i })));

// ---- Quotes ----
const quotes = load("quotes");
sql += insert("quote_people", quotes.filter((f) => f.model === "quotes.QuotePerson").map((f, i) => ({ id: f.pk, name: f.fields.name, description: f.fields.description ?? "", sort: i })));
sql += insert("quotes", quotes.filter((f) => f.model === "quotes.Quote").map((f, i) => ({ id: f.pk, person_id: f.fields.who, text: String(f.fields.quote).trim(), note: String(f.fields.description ?? "").replace(/<[^>]+>/g, "").trim(), sort: i })));

// ---- Stadium FAQ ----
sql += insert("faqs", load("stadium").filter((f) => f.model === "stadium.StadiumFact").map((f, i) => ({ id: f.pk, question: f.fields.question, answer: cleanHtml(String(f.fields.content ?? "")), sort: i })));

// ---- Blog ----
const seen = new Set<string>();
const posts = load("blog")
  .filter((f) => f.model === "blog.blogpost")
  .map((f) => {
    let slug = slugify(String(f.fields.slug || f.fields.title));
    for (let n = 2; seen.has(slug); n++) slug = `${slugify(String(f.fields.slug || f.fields.title))}-${n}`;
    seen.add(slug);
    return {
      id: f.pk,
      title: String(f.fields.title).trim(),
      slug,
      body: cleanHtml(String(f.fields.content ?? "")),
      published_at: String(f.fields.publish_date).slice(0, 10),
      status: f.fields.status === 2 ? "published" : "draft",
    };
  });
sql += insert("posts", posts);

// ---- Videos and links ----
sql += insert("video_categories", [{ id: 1, name: "Our seats", sort: 0 }, { id: 2, name: "Highlights", sort: 1 }]);
sql += insert("videos", [
  { id: 1, title: "Jeter's game-winning hit!", youtube_id: "bICuiA9empg", description: "", category_id: 2, featured: 1, sort: 0 },
  { id: 2, title: "The view from our seats", youtube_id: "F1VB5Ofe9jE", description: "See the view before you buy. What broker lets you do that?", category_id: 1, featured: 0, sort: 1 },
]);
sql += insert("links", [
  { id: 1, sort: 0, title: "Yankees Central in the Daily News (2011)", url: "https://www.nydailynews.com/new-york/yankees-mets-season-ticket-holders-unload-single-game-seats-online-sites-stubhub-article-1.135655", description: "We were featured in a February 22, 2011 Daily News article about season ticket holders selling seats online." },
  { id: 2, sort: 1, title: "Walter at the 2009 All-Star parade (Daily News)", url: "https://www.nydailynews.com/sports/baseball/n-y-rolls-red-carpet-baseball-greats-all-star-parade-article-1.351880", description: "Interviewed during the 2009 All-Star Game parade: \"He said he would kill us if we became fans of any other team.\"" },
  { id: 3, sort: 2, title: "Yankees Central on YouTube", url: "https://www.youtube.com/user/yankeescentral", description: "Videos from our seats and more." },
]);

// ---- Settings: site copy from the old templates, delivery updated for mobile tickets ----
const settings: Record<string, string> = {
  contact_email: "yankeescentral@gmail.com",
  phone: "",
  paypal_business: "",
  paypal_me: "",
  tagline: "Your home for all things Yankees",
  home_video_id: "bICuiA9empg",
  seat_view_video_id: "F1VB5Ofe9jE",
  twitter_url: "https://twitter.com/yankeescentral",
  youtube_url: "https://www.youtube.com/user/yankeescentral",
  facebook_url: "https://www.facebook.com/pages/Yankees-Central/191598580870936",
  about_html: [
    "<p>This site is the result of an obsessive Yankee fan's desire to share that obsession with the outside world. Fortunately for me, my son has the skills we needed to get this site up.</p>",
    "<p>The obsession includes going to about 25 regular season games a year. And it goes without saying that attending all of the home Post Season games is a given.</p>",
    "<p><b>The site is meant to be fun, informative and beneficial to any real Yankee fan.</b></p>",
    "<p>Just follow basic Yankee fan rules, you know the ones: DJ walks on water, Mo is Mo, winning is everything and so on.</p>",
  ].join(""),
  why_buy_html: [
    "<ul>",
    "<li>Each ticket comes with access to the Audi Club and the 1893 Club!</li>",
    "<li>These are our personal season tickets. They are not sold through a ticket broker.</li>",
    "<li>No hidden add-on fees!</li>",
    "<li>We have these seats because we think they are some of the best in the Stadium. The view of the entire field is awesome!</li>",
    "<li>No tricks. All seats are together. What you see is what you get.</li>",
    "<li>Based on the quality and location of the seats, we believe the prices are very reasonable.</li>",
    "<li>We use PayPal for security, and transfer the tickets straight to you.</li>",
    "<li>We have a 100% positive feedback rating from selling these tickets on eBay. A few of our favorite comments:<br><i>\"Great seats, quick response and follow up. Awesome view of the field.\"<br>\"Great seller! Very fast with sending tickets and great seats!!\"<br>\"Excellent transaction/seats... purchase with extreme confidence.\"<br>\"Thank you, it was a winning game as well!\"</i></li>",
    "<li>Walter's only fear is selling Yankee tickets to Red Sox fans, so if you happen to be one of those poor unfortunate individuals, please don't let Walter know... he goes off the deep end!</li>",
    "</ul>",
  ].join(""),
  terms_html: [
    "<ul>",
    "<li>Prices are per ticket. You pay securely through PayPal (a PayPal account or any credit/debit card).</li>",
    "<li>We transfer the tickets to the email address on your PayPal payment, usually the same day.</li>",
    "<li>Once tickets have been transferred, all sales are final.</li>",
    "</ul>",
  ].join(""),
  delivery_html: [
    "<p>Thanks for buying from us! Here's what happens now:</p>",
    "<ul>",
    "<li>PayPal emails you a receipt.</li>",
    "<li>We send the tickets to the email address on your PayPal payment, usually the same day. They arrive in the MLB Ballpark app.</li>",
    "<li>If the game is coming up soon and you haven't heard from us, just email us.</li>",
    "</ul>",
  ].join(""),
};
sql += insert("settings", Object.entries(settings).map(([key, value]) => ({ key, value })));

// ---- Craigslist ad styles (from the old site's copy-paste pages) ----
const cl = [
  {
    name: "Hudson Valley - detailed", scope: "all",
    title: "TICKETS TO MOST YANKEES GAMES - ON AISLE - AUDI CLUB - CENTER VIEW",
    location: "SECTION {{section}}, ROW {{row}}, SEATS {{seats}}, YANKEE STADIUM",
    body: `SELLING 2 TICKETS TO MOST NEW YORK YANKEES GAMES OF THE SEASON.

Prices and details below. Email for more info. SAVE ON FEES!!
Tickets also allow access to both the Audi Club and Pepsi Club!

DESCRIPTION
On the aisle. Under the overhang, protected from the elements - don't risk the rain. Directly behind home plate with a great view of the entire field! Reasonably priced. Both seats are together.

HOW TO BUY
Buy right on our site with PayPal: {{site_url}}/tickets
Or email to meet up and pay cash in the Hudson Valley (Warwick, Beacon) or Northern New Jersey.

DETAILS
Yankee Stadium
Section: {{section}}
Row: {{row}}
Seats: {{seats}}

GAMES
{{games}}`,
    game_line: "{{date:MMMM D (ddd)}} - {{opponent}} ({{qty}} tix) - \${{price}} each",
  },
  {
    name: "Hudson Valley - short", scope: "all",
    title: "GREAT NEW YORK YANKEE TICKETS / UNDER OVERHANG / ON AISLE",
    location: "BEACON, NY / WARWICK, NY",
    body: `SELLING 2 TICKETS TO MOST NEW YORK YANKEES GAMES OF THE SEASON.

SECTION {{section}}, ROW {{row}}, SEATS {{seats}}, YANKEE STADIUM

TICKETS INCLUDE ACCESS TO PEPSI AND AUDI CLUB

On aisle. Under overhang. Yankee side of field. Center view.
Can meet to pay cash in the Hudson Valley (Warwick, Beacon), Northern New Jersey, or NYC. Or pay with PayPal on {{site_url}} and we'll transfer the tickets.

{{games}}`,
    game_line: "{{date:M/D [ddd]}} - {{opponent}} ({{qty}}) - \${{price}} a ticket",
  },
  {
    name: "North Jersey", scope: "all",
    title: "2 Yankee Tickets, Under Overhang, On Aisle, Behind Home Plate",
    location: "SEC {{section}}, Row {{row}}, Seats {{seats}}",
    body: `Selling 2 tix to most remaining Yankee games
On aisle, under overhang, Yankee side of field, center view.

SECTION {{section}}, ROW {{row}}, SEATS {{seats}}

Can meet to pay cash in Northern New Jersey along Route 17 or the Hudson Valley.
Or pay with PayPal at {{site_url}}/tickets and we'll transfer the tickets.

Email for more details or best offer.

{{games}}`,
    game_line: "{{opponent}} / {{date:MMMM-D}} / \${{price}} a seat / {{qty}} tickets left",
  },
  {
    name: "NYC - with links", scope: "all",
    title: "@@ TIX FOR YANKEES / ROW {{row}} / SEC {{section}} / AUDI & PEPSI CLUB @@",
    location: "SEATS {{seats}}, UNDER OVERHANG",
    body: `SELLING 2 TICKETS TOGETHER ON THE AISLE TO MOST NEW YORK YANKEES GAMES OF THE SEASON.

Each ticket comes with access to the Audi Club and the Pepsi Club!
On the aisle. Both seats are together. Under overhang. DIRECTLY BEHIND HOME PLATE - great view of the entire field!

Section: {{section}}
Row: {{row}}
Seats: {{seats}}

Pay with PayPal and we'll transfer the mobile tickets. Can also meet to pay cash in North Jersey or the Hudson Valley.

See {{site_url}}/tickets for all ticket details and to buy right on the site.

Email for more details.

GAMES
{{games}}`,
    game_line: "{{date:MMMM D, YYYY}} - {{opponent}} - \${{price}} - {{buy_url}}",
  },
  {
    name: "NYC - simple list", scope: "all",
    title: "2 TICKETS FOR MANY NEW YORK YANKEES GAMES / AUDI & PEPSI CLUB / ON AISLE",
    location: "ROW {{row}}/SECTION {{section}}, SEATS {{seats}}, UNDER OVERHANG",
    body: `SELLING 2 TICKETS TOGETHER ON THE AISLE TO MOST NEW YORK YANKEES GAMES OF THE SEASON.

Tickets come with access to both the Pepsi AND Audi Club!

No fees. On the aisle. Seats are together. Under overhang. Yankees side! Behind home plate - great view of the entire field!

Yankee Stadium
Section: {{section}}
Row: {{row}}
Seats: {{seats}}

Can meet to pay cash in the Bronx, North Jersey, or Hudson Valley. Or pay with PayPal at {{site_url}} and we'll send mobile tickets.

Email for more details. IF YOU SEE A BETTER DEAL - EMAIL ME!

GAMES
{{games}}`,
    game_line: "{{date:MMM D, YYYY}} - {{opponent}} - \${{price}} ({{qty}} left)",
  },
  {
    name: "One game - ## style", scope: "game",
    title: "## TIX TO {{date:MMMM D}} YANKEES/{{opponent}} - ON AISLE - UNDER OVERHANG ##",
    location: "ROW {{row}}, SECTION {{section}}, SEATS {{seats}}",
    body: `New York Yankees vs. {{opponent}} at Yankee Stadium
{{date:dddd, MMMM D}} at {{time}}

Section: {{section}}
Row: {{row}}
Seats: {{seats}}
Price: \${{price}} per ticket ({{qty}} tickets)

On the aisle, under the overhang, behind home plate.

Buy right now with PayPal: {{buy_url}}
Or email to set up a meet-up.`,
    game_line: "",
  },
  {
    name: "One game - @@ style", scope: "game",
    title: "@@ {{qty}} TICKETS TO {{date:MMMM D (ddd)}} YANKEES/{{opponent_code}} ON AISLE @@",
    location: "SEC {{section}}, ROW {{row}}, UNDER OVERHANG",
    body: `{{qty}} tickets together on the aisle for the Yankees vs. {{opponent}}, {{date:dddd, MMMM D}} at {{time}}.

Under the overhang - protected from the rain. Directly behind home plate with a great view of the entire field. Access to the Audi Club and Pepsi Club.

Section {{section}}, Row {{row}}, Seats {{seats}}
\${{price}} per ticket. No fees.

See photos of the view and buy with PayPal: {{buy_url}}`,
    game_line: "",
  },
  {
    name: "One game - ~~ style", scope: "game",
    title: "~~ YANKEES VS {{opponent}} {{date:M/D}} -- BEHIND HOME PLATE -- ON AISLE ~~",
    location: "YANKEE STADIUM, SECTION {{section}}",
    body: `Yankees vs. {{opponent}}
{{date:dddd, MMMM D, YYYY}}, {{time}}

Section {{section}}, Row {{row}}, Seats {{seats}}
On the aisle, under the overhang, behind home plate.

\${{price}} per ticket - stay under StubHub prices with no fees!

See the view before you buy on our YouTube channel, and buy here: {{buy_url}}`,
    game_line: "",
  },
];
sql += insert("cl_templates", cl.map((t, i) => ({ id: i + 1, ...t, sort: i })));

writeFileSync(OUT, sql);
console.log(`Wrote ${OUT}: ${posts.length} posts, ${quotes.length} quote rows, ${cl.length} ad styles.`);
