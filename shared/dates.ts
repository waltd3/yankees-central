// Game dates are plain "YYYY-MM-DD" strings and times "HH:MM" (Stadium local time).
// These helpers never go through a Date in the browser's time zone, so a game
// never shows up on the wrong day.

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function parseYmd(ymd: string): { y: number; m: number; d: number } {
  const [y, m, d] = ymd.split("-").map(Number);
  return { y, m, d };
}

export function weekday(ymd: string): number {
  const { y, m, d } = parseYmd(ymd);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

/**
 * Format a date with tokens: YYYY, MMMM (April), MMM (Apr), MM (04), M (4),
 * DD (07), D (7), dddd (Monday), ddd (Mon). Anything else is kept as is.
 */
export function formatDate(ymd: string, pattern: string): string {
  const { y, m, d } = parseYmd(ymd);
  const wd = weekday(ymd);
  return pattern.replace(/YYYY|MMMM|MMM|MM|M|DD|D|dddd|ddd/g, (t) => {
    switch (t) {
      case "YYYY": return String(y);
      case "MMMM": return MONTHS[m - 1];
      case "MMM": return MONTHS[m - 1].slice(0, 3);
      case "MM": return String(m).padStart(2, "0");
      case "M": return String(m);
      case "DD": return String(d).padStart(2, "0");
      case "D": return String(d);
      case "dddd": return DAYS[wd];
      case "ddd": return DAYS[wd].slice(0, 3);
      default: return t;
    }
  });
}

/** "19:05" -> "7:05 PM" */
export function formatTime(hm: string | null | undefined): string {
  if (!hm) return "TBA";
  const [h, min] = hm.split(":").map(Number);
  if (Number.isNaN(h)) return hm;
  const suffix = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(min ?? 0).padStart(2, "0")} ${suffix}`;
}

export function monthName(m: number): string {
  return MONTHS[m - 1];
}

/** Today's date at Yankee Stadium as YYYY-MM-DD. */
export function todayInNewYork(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

export function isValidYmd(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const { y, m, d } = parseYmd(s);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}
