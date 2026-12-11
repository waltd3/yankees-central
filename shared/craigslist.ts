import { formatDate, formatTime } from "./dates";
import { teamName } from "./teams";

export type ClTemplate = {
  title: string;
  location: string;
  body: string;
  /** One line per game, repeated where the body says {{games}}. */
  game_line: string;
};

export type ClGame = {
  date: string;
  time: string | null;
  opponent: string;
  price_per_ticket: number;
  quantities: string;
};

export type ClSeat = { section: string; row: string; seat_numbers: string };

export type ClAd = { title: string; location: string; body: string };

export const CL_PLACEHOLDERS = [
  ["{{section}} {{row}} {{seats}}", "Your seat location"],
  ["{{site_url}}", "The website address"],
  ["{{games}}", "The list of games, one game line each"],
  ["{{opponent}} / {{opponent_code}}", "Team name / code (game line, or a one-game ad)"],
  ["{{date:MMMM D (ddd)}}", "Game date. Letters: YYYY, MMMM, MMM, MM, M, DD, D, dddd, ddd"],
  ["{{time}}", "Game time"],
  ["{{price}}", "Price per ticket"],
  ["{{qty}}", "Most tickets you sell together"],
  ["{{buy_url}}", "Link to that game's page on the site"],
] as const;

function maxQty(q: string): number {
  const nums = q.split(",").map((s) => Number(s.trim())).filter((n) => n > 0);
  return nums.length ? Math.max(...nums) : 0;
}

function fill(text: string, vars: Record<string, string>, game?: ClGame): string {
  return text.replace(/\{\{\s*([a-z_]+)(?::([^}]*))?\s*\}\}/gi, (whole, key: string, arg?: string) => {
    const k = key.toLowerCase();
    if (k === "date" && game) return formatDate(game.date, arg?.trim() || "MMMM D (ddd)");
    if (k in vars) return vars[k];
    return whole;
  });
}

function gameVars(g: ClGame, siteUrl: string): Record<string, string> {
  return {
    opponent: teamName(g.opponent),
    opponent_code: g.opponent,
    time: formatTime(g.time),
    price: String(g.price_per_ticket),
    qty: String(maxQty(g.quantities)),
    buy_url: `${siteUrl}/tickets/buy/${g.date}`,
  };
}

/**
 * Turn a template into a ready-to-paste Craigslist ad. With one game, the
 * game's own placeholders also work in the title, location and body.
 */
export function renderAd(t: ClTemplate, games: ClGame[], seat: ClSeat, siteUrl: string): ClAd {
  const site = siteUrl.replace(/\/$/, "");
  const lines = games.map((g) => fill(t.game_line, gameVars(g, site), g));
  const base: Record<string, string> = {
    section: seat.section,
    row: seat.row,
    seats: seat.seat_numbers,
    site_url: site,
    games: lines.join("\n"),
  };
  const single = games.length === 1 ? games[0] : undefined;
  const vars = single ? { ...gameVars(single, site), ...base } : base;
  return {
    title: fill(t.title, vars, single).trim(),
    location: fill(t.location, vars, single).trim(),
    body: fill(t.body, vars, single).trim(),
  };
}
