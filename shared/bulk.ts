import { isValidYmd } from "./dates";
import { findTeam } from "./teams";

export type BulkGame = { date: string; time: string | null; opponent: string; price_per_ticket: number; quantities?: string };
export type BulkResult = { games: BulkGame[]; errors: { line: number; text: string; error: string }[] };

function parseDate(s: string, defaultYear: number): string | null {
  const t = s.trim();
  if (/^\d{4}-\d{1,2}-\d{1,2}$/.test(t)) {
    const [y, m, d] = t.split("-").map(Number);
    const out = `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    return isValidYmd(out) ? out : null;
  }
  const m = t.match(/^(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{2,4}))?$/);
  if (!m) return null;
  let y = m[3] ? Number(m[3]) : defaultYear;
  if (y < 100) y += 2000;
  const out = `${y}-${m[1].padStart(2, "0")}-${m[2].padStart(2, "0")}`;
  return isValidYmd(out) ? out : null;
}

/** "1:05 PM", "1:05pm", "7pm", "19:05" -> "HH:MM"; "", "TBA", "TBD" -> null; garbage -> undefined. */
export function parseTime(s: string): string | null | undefined {
  const t = s.trim().toLowerCase().replace(/\s+/g, "");
  if (!t || t === "tba" || t === "tbd") return null;
  const m = t.match(/^(\d{1,2})(?::(\d{2}))?(am|pm|a|p)?$/);
  if (!m) return undefined;
  let h = Number(m[1]);
  const min = m[2] ? Number(m[2]) : 0;
  const ap = m[3];
  if (ap) {
    if (h < 1 || h > 12) return undefined;
    if (ap.startsWith("p") && h !== 12) h += 12;
    if (ap.startsWith("a") && h === 12) h = 0;
  }
  if (h > 23 || min > 59) return undefined;
  return `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
}

/**
 * Parse pasted lines of "date, time, opponent, price[, quantities]".
 * Commas or tabs (pasted from a spreadsheet) both work. Quantities like "1 2"
 * or "1/2" are allowed in the last column.
 */
export function parseBulkGames(text: string, defaultYear: number): BulkResult {
  const games: BulkGame[] = [];
  const errors: BulkResult["errors"] = [];
  text.split(/\r?\n/).forEach((raw, i) => {
    const line = raw.trim();
    if (!line || line.startsWith("#")) return;
    const cols = line.split(/\t|,/).map((c) => c.trim());
    const fail = (error: string) => errors.push({ line: i + 1, text: line, error });
    if (cols.length < 4) return fail("Needs date, time, opponent and price");
    const date = parseDate(cols[0], defaultYear);
    if (!date) return fail(`Can't read the date "${cols[0]}"`);
    const time = parseTime(cols[1]);
    if (time === undefined) return fail(`Can't read the time "${cols[1]}"`);
    const opponent = findTeam(cols[2]);
    if (!opponent) return fail(`Unknown team "${cols[2]}"`);
    const price = Number(cols[3].replace(/[$\s]/g, ""));
    if (!Number.isFinite(price) || price <= 0) return fail(`Can't read the price "${cols[3]}"`);
    const game: BulkGame = { date, time, opponent, price_per_ticket: Math.round(price) };
    if (cols[4]) {
      const q = cols[4].split(/[\s/;|]+/).map(Number).filter((n) => Number.isInteger(n) && n > 0 && n <= 8);
      if (!q.length) return fail(`Can't read the quantities "${cols[4]}"`);
      game.quantities = [...new Set(q)].sort((a, b) => a - b).join(",");
    }
    games.push(game);
  });
  return { games, errors };
}
