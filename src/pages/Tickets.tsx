import { useParams } from "react-router";
import type { GameWithSeat } from "@shared/schema";
import { parseYmd, todayInNewYork } from "@shared/dates";
import { useApi, useSite } from "@/lib/api";
import { Calendar } from "@/components/Calendar";
import { GameList } from "@/components/GameList";
import { YouTube } from "@/components/YouTube";
import { Card, ErrorNote, Html, Loading, PageTitle, SectionTitle } from "@/components/ui";

export default function Tickets() {
  const params = useParams();
  const site = useSite().data;
  const upcoming = useApi<GameWithSeat[]>("/games");

  // Show the month asked for, else the month of the next game, else this month.
  let year = Number(params.year);
  let month = Number(params.month);
  if (!year || !month || month < 1 || month > 12) {
    const next = upcoming.data?.find((g) => g.status === "available") ?? upcoming.data?.[0];
    const { y, m } = parseYmd(next?.date ?? todayInNewYork());
    year = y;
    month = m;
  }
  const monthGames = useApi<GameWithSeat[]>(upcoming.isLoading && !params.year ? null : `/games/month/${year}/${month}`);

  return (
    <>
      <PageTitle eyebrow="Yankee Stadium" sub="Our own season tickets, sold by us. No broker, no added fees.">
        Tickets
      </PageTitle>
      <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr]">
        <div className="space-y-8">
          <section>
            <SectionTitle>Games we have tickets for</SectionTitle>
            {upcoming.isLoading ? <Loading /> : upcoming.error ? <ErrorNote error={upcoming.error} /> : <GameList games={upcoming.data ?? []} />}
          </section>
          {site?.why_buy_html && (
            <Card className="bg-paper">
              <h2 className="mb-3 text-2xl">Why buy from us?</h2>
              <Html html={site.why_buy_html} />
            </Card>
          )}
        </div>
        <div className="space-y-8">
          <section>
            <SectionTitle>Calendar</SectionTitle>
            {monthGames.error ? <ErrorNote error={monthGames.error} /> : <Calendar year={year} month={month} games={monthGames.data ?? []} />}
            <p className="mt-2 text-sm text-muted-foreground">Pick a highlighted date to see the seats and buy.</p>
          </section>
          {site?.seat_view_video_id && (
            <section>
              <SectionTitle>See the view before you buy</SectionTitle>
              <p className="mb-3 text-muted-foreground">What broker lets you do that?</p>
              <YouTube id={site.seat_view_video_id} title="The view from our seats" vertical={site.seat_view_video_vertical} />
            </section>
          )}
        </div>
      </div>
    </>
  );
}
