import { useState } from "react";
import { Link, useParams } from "react-router";
import { ArrowLeft, Check, ShieldCheck } from "lucide-react";
import type { GameDetail, Seat, SeatPhoto } from "@shared/schema";
import { formatDate, formatTime } from "@shared/dates";
import { teamName } from "@shared/teams";
import { money, useApi, useSite } from "@/lib/api";
import { YouTube } from "@/components/YouTube";
import { Card, ErrorNote, Html, Loading, SectionTitle, Select, StatusBadge, useDocTitle } from "@/components/ui";
import { PhotoGallery } from "@/components/PhotoGallery";

type Data = { games: GameDetail[]; seats: Seat[]; photos: SeatPhoto[]; past: boolean };

export default function Game() {
  const { date = "" } = useParams();
  const { data, isLoading, error } = useApi<Data>(`/games/${date}`);
  const site = useSite().data;
  const first = data?.games[0];
  useDocTitle(first ? `Yankees vs. ${teamName(first.opponent)}, ${formatDate(first.date, "MMM D")}` : "Tickets");

  if (isLoading) return <Loading />;
  if (error || !data)
    return (
      <div className="space-y-4">
        <ErrorNote error={error} />
        <BackLink />
      </div>
    );

  return (
    <div className="space-y-12">
      {data.games.map((g) => {
        const seat = data.seats.find((s) => s.id === g.seat_id);
        const photos = data.photos.filter((p) => p.seat_id === g.seat_id);
        return (
          <section key={g.id}>
            <BackLink />
            <div className="mt-3 mb-8 border-b-2 border-navy pb-4">
              <p className="eyebrow">
                {formatDate(g.date, "dddd, MMMM D, YYYY")} · {formatTime(g.time)}
              </p>
              <h1 className="mt-1 text-4xl sm:text-5xl">Yankees vs. {teamName(g.opponent)}</h1>
              <p className="mt-2 text-lg text-muted-foreground">
                Yankee Stadium · Section {g.section}, Row {g.row}, Seats {g.seat_numbers}
              </p>
            </div>

            <div className="grid gap-10 lg:grid-cols-[1.3fr_1fr]">
              <div className="space-y-8">
                {seat?.description && <p className="text-lg leading-relaxed">{seat.description}</p>}
                {g.notes && <p className="border-l-3 border-steel bg-accent px-4 py-3 text-navy">{g.notes}</p>}
                {photos.length > 0 && (
                  <div>
                    <SectionTitle action={<Link to="/seats" className="font-semibold">Map and clubs</Link>}>The view from our seats</SectionTitle>
                    <PhotoGallery photos={photos} />
                  </div>
                )}
                {site?.seat_view_video_id && <YouTube id={site.seat_view_video_id} title="The view from our seats" vertical={site.seat_view_video_vertical} />}
              </div>

              <div className="order-first space-y-6 lg:order-none">
                <BuyBox game={g} past={data.past} contactEmail={site?.contact_email} included={site?.included_line} />
                <Card>
                  <h2 className="mb-2 text-2xl">Details</h2>
                  <dl className="divide-y text-base">
                    {[
                      ["Opponent", teamName(g.opponent)],
                      ["Date", formatDate(g.date, "ddd, MMM D, YYYY")],
                      ["Time", formatTime(g.time)],
                      ["Section", g.section],
                      ["Row", g.row],
                      ["Seats", g.seat_numbers],
                      ["Price", `${money(g.price_per_ticket)} per ticket`],
                      ...(site?.included_line ? [["Included", site.included_line]] : []),
                    ].map(([k, v]) => (
                      <div key={k} className="flex justify-between gap-4 py-2">
                        <dt className="text-muted-foreground">{k}</dt>
                        <dd className="text-right font-semibold text-navy">{v}</dd>
                      </div>
                    ))}
                  </dl>
                </Card>
                {site?.terms_html && (
                  <Card className="bg-paper">
                    <h2 className="mb-2 text-2xl">Terms</h2>
                    <Html html={site.terms_html} className="text-[0.95rem]" />
                  </Card>
                )}
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
}

function BackLink() {
  return (
    <Link to="/tickets" className="inline-flex items-center gap-1.5 font-semibold no-underline">
      <ArrowLeft className="size-4" /> All games
    </Link>
  );
}

function BuyBox({ game, past, contactEmail, included }: { game: GameDetail; past: boolean; contactEmail?: string; included?: string }) {
  const [qty, setQty] = useState(() => game.options.at(-1)?.qty ?? 0);
  const option = game.options.find((o) => o.qty === qty) ?? game.options[0];

  if (past || game.status !== "available") {
    return (
      <Card>
        <div className="flex items-center justify-between">
          <h2 className="text-2xl">Tickets</h2>
          <StatusBadge status={past ? "sold" : game.status} />
        </div>
        <p className="mt-3 text-muted-foreground">
          {past ? "This game has already been played." : game.status === "pending" ? "These tickets are on hold for a buyer right now." : "Sorry, these tickets are sold."}{" "}
          <Link to="/tickets">See the other games</Link>.
        </p>
      </Card>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border-2 border-navy bg-white">
      <div className="pinstripe flex items-baseline justify-between px-5 py-3 text-white">
        <h2 className="text-2xl text-white">Buy tickets</h2>
        <span className="font-display text-lg font-semibold">{money(game.price_per_ticket)} each</span>
      </div>
      <div className="p-5">
        {game.options.length > 1 && (
          <div className="mb-4">
            <label htmlFor={`qty-${game.id}`} className="mb-1.5 block font-semibold text-navy">
              How many tickets?
            </label>
            <Select id={`qty-${game.id}`} value={qty} onChange={(e) => setQty(Number(e.target.value))}>
              {game.options.map((o) => (
                <option key={o.qty} value={o.qty}>
                  {o.qty} {o.qty === 1 ? "ticket" : "tickets"} - {money(o.total)}
                </option>
              ))}
            </Select>
          </div>
        )}
        {option && (
          <>
            <div className="flex items-baseline justify-between border-y border-dashed py-3">
              <span className="text-muted-foreground">
                Total for {option.qty} {option.qty === 1 ? "ticket" : "tickets"}
              </span>
              <span className="font-display text-4xl font-bold text-navy">{money(option.total)}</span>
            </div>
            {included && (
              <p className="mt-3 flex items-start gap-2 text-navy">
                <Check className="mt-1 size-4 shrink-0 text-ok" aria-hidden />
                <span>
                  <strong>{included}.</strong>{" "}
                  <Link to="/seats#clubs" className="text-sm">About the clubs</Link>
                </span>
              </p>
            )}
            {option.url ? (
              <a
                href={option.url}
                className="mt-4 flex h-12 w-full items-center justify-center rounded-md bg-[#ffc439] text-lg font-bold text-[#111] no-underline transition hover:bg-[#f2b827] hover:text-[#111]"
              >
                Pay with PayPal
              </a>
            ) : (
              <p className="mt-4 rounded-md bg-muted px-4 py-3">
                Online payment isn't set up yet.{" "}
                {contactEmail ? (
                  <a href={`mailto:${contactEmail}?subject=${encodeURIComponent(`Tickets for ${game.date}`)}`}>Email us</a>
                ) : (
                  <Link to="/about">Contact us</Link>
                )}{" "}
                to buy these tickets.
              </p>
            )}
            <p className="mt-3 flex gap-2 text-sm text-muted-foreground">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-ok" />
              Pay with a PayPal account or any credit or debit card. After you pay, we transfer the tickets to you and email you at the address you use with PayPal.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
