import { describe, expect, it } from "vitest";
import { renderAd } from "../shared/craigslist";
import { payPalLink } from "../shared/paypal";
import { youtubeId } from "../shared/youtube";
import { parseBulkGames, parseTime } from "../shared/bulk";
import { formatDate, formatTime } from "../shared/dates";
import { findTeam } from "../shared/teams";

const seat = { section: "420B", row: "9", seat_numbers: "1-2" };
const games = [
  { date: "2027-04-02", time: "13:05", opponent: "BOS", price_per_ticket: 150, quantities: "1,2" },
  { date: "2027-04-03", time: null, opponent: "TOR", price_per_ticket: 95, quantities: "2" },
];

describe("dates", () => {
  it("formats without time-zone drift", () => {
    expect(formatDate("2027-04-02", "dddd, MMMM D, YYYY")).toBe("Friday, April 2, 2027");
    expect(formatDate("2027-04-02", "M/D [ddd]")).toBe("4/2 [Fri]");
    expect(formatTime("19:05")).toBe("7:05 PM");
    expect(formatTime("12:00")).toBe("12:00 PM");
    expect(formatTime(null)).toBe("TBA");
  });
});

describe("craigslist", () => {
  it("fills seat, site and one line per game", () => {
    const ad = renderAd(
      { title: "SEC {{section}} ROW {{row}}", location: "Seats {{seats}}", body: "Buy at {{site_url}}/tickets\n{{games}}", game_line: "{{date:MMM D (ddd)}} - {{opponent}} - ${{price}} ({{qty}} left) {{buy_url}}" },
      games,
      seat,
      "https://yankeescentral.com/",
    );
    expect(ad.title).toBe("SEC 420B ROW 9");
    expect(ad.location).toBe("Seats 1-2");
    expect(ad.body).toBe(
      "Buy at https://yankeescentral.com/tickets\n" +
        "Apr 2 (Fri) - Boston Red Sox - $150 (2 left) https://yankeescentral.com/tickets/buy/2027-04-02\n" +
        "Apr 3 (Sat) - Toronto Blue Jays - $95 (2 left) https://yankeescentral.com/tickets/buy/2027-04-03",
    );
  });

  it("lets a one-game ad use the game's fields at the top level", () => {
    const ad = renderAd({ title: "TIX {{date:MMMM D}} vs {{opponent}} {{time}}", location: "", body: "${{price}} {{buy_url}}", game_line: "" }, [games[0]], seat, "https://x.com");
    expect(ad.title).toBe("TIX April 2 vs Boston Red Sox 1:05 PM");
    expect(ad.body).toBe("$150 https://x.com/tickets/buy/2027-04-02");
  });

  it("leaves unknown placeholders alone", () => {
    expect(renderAd({ title: "{{nope}}", location: "", body: "x", game_line: "" }, games, seat, "s").title).toBe("{{nope}}");
  });
});

describe("paypal", () => {
  const g = { ...games[0], section: "420B", row: "9" };

  it("sends the per-ticket price as amount and lets PayPal multiply by quantity", () => {
    const url = new URL(payPalLink(g, 2, { business: "dad@example.com", siteUrl: "https://yankeescentral.com" })!);
    expect(url.origin + url.pathname).toBe("https://www.paypal.com/cgi-bin/webscr");
    const p = url.searchParams;
    expect(p.get("cmd")).toBe("_xclick");
    expect(p.get("business")).toBe("dad@example.com");
    expect(p.get("amount")).toBe("150.00");
    expect(p.get("quantity")).toBe("2");
    expect(p.get("item_name")).toBe("Yankees vs. Boston Red Sox - Fri Apr 2, 2027 - Section 420B Row 9");
    expect(p.get("return")).toBe("https://yankeescentral.com/tickets/thankyou");
    expect(p.get("cancel_return")).toBe("https://yankeescentral.com/tickets/buy/2027-04-02");
    expect(p.get("paymentaction")).toBeNull();
  });

  it("falls back to paypal.me with the total", () => {
    expect(payPalLink(g, 2, { paypalMe: "https://paypal.me/YankDad", siteUrl: "s" })).toBe("https://www.paypal.me/YankDad/300USD");
  });

  it("returns null when payment isn't set up", () => {
    expect(payPalLink(g, 2, { siteUrl: "s" })).toBeNull();
  });
});

describe("youtube", () => {
  it.each([
    ["https://www.youtube.com/watch?v=bICuiA9empg&t=10", "bICuiA9empg"],
    ["https://youtu.be/bICuiA9empg?si=abc", "bICuiA9empg"],
    ["https://www.youtube.com/embed/bICuiA9empg", "bICuiA9empg"],
    ["https://youtube.com/shorts/bICuiA9empg", "bICuiA9empg"],
    ["m.youtube.com/watch?v=bICuiA9empg", "bICuiA9empg"],
    ["bICuiA9empg", "bICuiA9empg"],
    ["https://vimeo.com/123", null],
    ["not a link", null],
  ])("%s", (input, id) => expect(youtubeId(input)).toBe(id));
});

describe("bulk games", () => {
  it("reads commas, tabs, team names and short dates", () => {
    const r = parseBulkGames("4/3, 1:05 PM, Red Sox, $150\n2027-04-10\tTBA\tBlue Jays\t95\t1 2\n# comment\n\n4/11/27, 7pm, mets, 200", 2027);
    expect(r.errors).toEqual([]);
    expect(r.games).toEqual([
      { date: "2027-04-03", time: "13:05", opponent: "BOS", price_per_ticket: 150 },
      { date: "2027-04-10", time: null, opponent: "TOR", price_per_ticket: 95, quantities: "1,2" },
      { date: "2027-04-11", time: "19:00", opponent: "NYM", price_per_ticket: 200 },
    ]);
  });

  it("reports bad lines with their line number", () => {
    const r = parseBulkGames("2/30, 1pm, BOS, 10\n4/1, 25:00, BOS, 10\n4/1, 1pm, Yankees, 10\n4/1, 1pm, BOS, free\n4/1, BOS", 2027);
    expect(r.games).toEqual([]);
    expect(r.errors.map((e) => e.line)).toEqual([1, 2, 3, 4, 5]);
  });

  it("parses times", () => {
    expect(parseTime("12:10am")).toBe("00:10");
    expect(parseTime("12pm")).toBe("12:00");
    expect(parseTime("13:05")).toBe("13:05");
    expect(parseTime("soon")).toBeUndefined();
  });

  it("finds teams by alias", () => {
    expect(findTeam("SFO")).toBe("SF");
    expect(findTeam("athletics")).toBe("ATH");
    expect(findTeam("yankees")).toBeNull();
  });
});
