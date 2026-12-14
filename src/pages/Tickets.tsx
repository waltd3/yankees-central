import { Link, useParams } from "react-router";
import type { GameWithSeat } from "@shared/schema";
import { parseYmd, todayInNewYork } from "@shared/dates";
import { useApi, useSite } from "@/lib/api";
import { Calendar } from "@/components/Calendar";
import { GameList } from "@/components/GameList";
import { NotifyForm } from "@/components/NotifyForm";
import { YouTube } from "@/components/YouTube";
import { ErrorNote, Html, Loading, PageTitle, SectionTitle } from "@/components/ui";

const STEPS = [
  ["Pick a game", "Click any game to see the seats, the price and how many tickets are left."],
  ["Pay with PayPal", "Use a PayPal account or any credit or debit card. PayPal emails you a receipt."],
  ["Get your tickets", "We transfer them to the email on your PayPal payment, usually the same day. They show up in the MLB Ballpark app."],
] as const;

export default function Tickets() {
  const params = useParams();
  const site = useSite().data;
  const upcoming = useApi<GameWithSeat[]>("/games");
  const hasGames = (upcoming.data?.length ?? 0) > 0;

  // Show the month asked for, else the month of the next game, else this month.
  let year = Number(params.year);
  let month = Number(params.month);
  if (!year || !month || month < 1 || month > 12) {
    const next = upcoming.data?.find((g) => g.status === "available") ?? upcoming.data?.[0];
    const { y, m } = parseYmd(next?.date ?? todayInNewYork());
    year = y;
    month = m;
  }
  const showCalendar = hasGames || Boolean(params.year);
  const monthGames = useApi<GameWithSeat[]>((upcoming.isLoading && !params.year) || !showCalendar ? null : `/games/month/${year}/${month}`);

  return (
    <>
      <PageTitle sub="Our own season tickets, sold by us. No broker, no added fees.">Tickets</PageTitle>
      {site?.included_line && (
        <p className="-mt-4 mb-10 border-l-4 border-stitch bg-white px-4 py-3 text-lg">
          <strong className="text-navy">{site.included_line}</strong> with every ticket.{" "}
          <Link to="/seats#clubs">About the clubs</Link>
        </p>
      )}
      <div className="grid gap-12 lg:grid-cols-[1fr_1.1fr]">
        <div className="space-y-12">
          <section>
            <SectionTitle>Games we have tickets for</SectionTitle>
            {upcoming.isLoading ? (
              <Loading />
            ) : upcoming.error ? (
              <ErrorNote error={upcoming.error} />
            ) : hasGames ? (
              <GameList games={upcoming.data!} />
            ) : (
              <div className="space-y-5">
                <p className="text-lg">
                  Nothing listed right now. We put the new season's games up once the schedule is out and we know which ones we can't make.
                </p>
                <NotifyForm id="tickets-notify" />
              </div>
            )}
          </section>

          <section>
            <SectionTitle>How buying works</SectionTitle>
            <ol className="space-y-4">
              {STEPS.map(([title, text], i) => (
                <li key={title} className="flex gap-4">
                  <span className="font-display text-4xl leading-none font-bold text-stitch">{i + 1}</span>
                  <div>
                    <p className="font-semibold text-navy">{title}</p>
                    <p className="text-muted-foreground">{text}</p>
                  </div>
                </li>
              ))}
            </ol>
            <p className="mt-5 text-muted-foreground">
              Rained out? Your tickets are good for the makeup date. Questions first? <Link to="/about#contact">Send us a note</Link>.
            </p>
          </section>

          {site?.why_buy_html && (
            <section>
              <SectionTitle>Why buy from us?</SectionTitle>
              <Html html={site.why_buy_html} />
            </section>
          )}
        </div>
        <div className="space-y-12">
          {showCalendar && (
            <section>
              <SectionTitle>Calendar</SectionTitle>
              {monthGames.error ? <ErrorNote error={monthGames.error} /> : <Calendar year={year} month={month} games={monthGames.data ?? []} />}
              <p className="mt-2 text-sm text-muted-foreground">Pick a highlighted date to see the seats and buy.</p>
            </section>
          )}
          {site?.seat_view_video_id && (
            <section>
              <SectionTitle>See the view before you buy</SectionTitle>
              <p className="mb-4 text-muted-foreground">
                What broker lets you do that? There are <Link to="/seats">more photos from our seats</Link> too.
              </p>
              <YouTube id={site.seat_view_video_id} title="The view from our seats" vertical={site.seat_view_video_vertical} />
            </section>
          )}
        </div>
      </div>
    </>
  );
}
