import { formatDate } from "./dates";
import { teamName } from "./teams";

export type PayPalSettings = {
  /** PayPal account email or merchant id that receives the money. */
  business?: string;
  /** paypal.me name, used only when `business` is empty. */
  paypalMe?: string;
  siteUrl: string;
};

export type PayGame = {
  date: string;
  opponent: string;
  price_per_ticket: number;
  section: string;
  row: string;
};

/**
 * Link to pay for `qty` tickets to one game. `amount` is the price of ONE ticket
 * and PayPal multiplies it by `quantity`. (The old site put the total in
 * `amount` and then also sent `quantity`, which could charge buyers twice over.)
 */
export function payPalLink(game: PayGame, qty: number, s: PayPalSettings): string | null {
  const total = game.price_per_ticket * qty;
  const business = s.business?.trim();
  if (business) {
    const site = s.siteUrl.replace(/\/$/, "");
    const p = new URLSearchParams({
      cmd: "_xclick",
      business,
      item_name: `Yankees vs. ${teamName(game.opponent)} - ${formatDate(game.date, "ddd MMM D, YYYY")} - Section ${game.section} Row ${game.row}`,
      item_number: game.date,
      amount: game.price_per_ticket.toFixed(2),
      quantity: String(qty),
      currency_code: "USD",
      no_shipping: "1",
      return: `${site}/tickets/thankyou`,
      cancel_return: `${site}/tickets/buy/${game.date}`,
    });
    return `https://www.paypal.com/cgi-bin/webscr?${p.toString()}`;
  }
  const me = s.paypalMe?.trim().replace(/^https?:\/\/(www\.)?paypal\.me\//i, "").replace(/\/.*$/, "");
  if (me) return `https://www.paypal.me/${encodeURIComponent(me)}/${total}USD`;
  return null;
}
