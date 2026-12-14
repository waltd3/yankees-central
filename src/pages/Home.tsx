import { Link } from "react-router";
import { ArrowRight } from "lucide-react";
import { BallparkMap } from "@/components/BallparkMap";
import type { GameWithSeat, PostSummary, Seat, Video } from "@shared/schema";
import { formatDate, todayInNewYork } from "@shared/dates";
import { useApi, useSite } from "@/lib/api";
import { GameList } from "@/components/GameList";
import { NotifyForm } from "@/components/NotifyForm";
import { YouTube } from "@/components/YouTube";
import { ButtonLink, SectionTitle, useDocTitle } from "@/components/ui";

type HomeData = { games: GameWithSeat[]; featuredVideo: Video | null; latestPost: PostSummary | null; seat: Seat | null };

/** A post counts as news for a year; older ones stay in the archive, off the home page. */
function isRecent(ymd: string): boolean {
  const [y, m, d] = todayInNewYork().split("-").map(Number);
  return ymd >= `${y - 1}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

export default function Home() {
  useDocTitle(null);
  const { data, isLoading } = useApi<HomeData>("/home");
  const site = useSite().data;
  const seat = data?.seat;
  const where = seat ? `Section ${seat.section}, Row ${seat.row}` : "Behind home plate";
  const games = data?.games ?? [];
  const offSeason = !isLoading && games.length === 0;
  const video = data?.featuredVideo ?? (site?.home_video_id ? { youtube_id: site.home_video_id, title: "From our seats", vertical: false } : null);
  const included = site?.included_line;

  return (
    <div className="space-y-16">
      <section>
        <h1 className="max-w-4xl text-5xl leading-[1.02] sm:text-[4.25rem]">Our own Yankees season tickets, sold by us.</h1>
        <p className="mt-5 max-w-2xl text-xl leading-relaxed">
          {where}, on the aisle behind home plate. When we can't make a game we sell the tickets here ourselves: no broker, no added fees, and you can see the view before you buy.
        </p>
        <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
          <ButtonLink to="/tickets" size="lg">
            {offSeason ? "Tickets" : "See the games"} <ArrowRight />
          </ButtonLink>
          <Link to="/seats" className="font-semibold">See every photo from our seats</Link>
        </div>
      </section>

      <figure className="pinstripe-light mx-[calc(50%-50vw)] border-y border-navy/20 py-6 sm:py-10">
        <div className="mx-auto max-w-6xl px-4">
          <img
            src="/images/seats/seat-1.jpg"
            alt={`The field from our seats in ${where} at Yankee Stadium`}
            className="aspect-[16/9] w-full rounded-sm border-4 border-white object-cover shadow-[0_1px_0_rgb(12_35_64/0.25)]"
            width={1600}
            height={1200}
          />
          <figcaption className="mt-3 inline-block bg-white px-2 py-1 text-[0.95rem] text-ink italic">
            The view from our seats{seat ? `, Section ${seat.section}` : ""}. Every pitch, every play, and a roof over your head when it rains.
          </figcaption>
        </div>
      </figure>

      {included && (
        <section className="pinstripe -mt-4 rounded-sm px-6 py-7 text-white sm:px-10">
          <p className="font-display text-sm font-semibold tracking-[0.12em] text-sky uppercase">With every ticket</p>
          <p className="mt-1 font-serif text-3xl font-bold sm:text-4xl">{included}.</p>
          <p className="mt-2 max-w-2xl text-white/85">
            Two indoor clubs with a view of the field, and somewhere to get out of the cold in April and the heat in August. No extra ticket needed.{" "}
            <Link to="/seats#clubs" className="font-semibold whitespace-nowrap text-white underline decoration-white/50 hover:text-sky">
              About the clubs
            </Link>
          </p>
        </section>
      )}

      <section className="grid items-center gap-10 md:grid-cols-[1fr_1.15fr]">
        <BallparkMap section={seat?.section} row={seat?.row} className="mx-auto w-full max-w-sm" />
        <div>
          <h2 className="text-4xl">Right behind home plate.</h2>
          <p className="mt-4 text-lg leading-relaxed">
            {seat?.description ||
              "Straight down the line from home plate, so you see the whole field. Under the overhang, so the rain and the afternoon sun stay off you. On the aisle, two seats together."}
          </p>
          <Link to="/seats" className="mt-5 inline-flex items-center gap-1 font-semibold no-underline">
            Photos, the map and the clubs <ArrowRight className="size-4" />
          </Link>
        </div>
      </section>

      <section className="grid gap-10 lg:grid-cols-[1fr_18rem]">
        <div className="space-y-12">
          {offSeason ? (
            <div>
              <SectionTitle>The new season's games aren't up yet</SectionTitle>
              <p className="mb-5 max-w-xl text-lg">
                We list our games once the schedule is out and we know which ones we can't make. Leave your email and we'll let you know the day they're up.
              </p>
              <div className="max-w-xl">
                <NotifyForm id="home-notify" />
              </div>
            </div>
          ) : (
            <div>
              <SectionTitle action={<Link to="/tickets" className="font-semibold">All games</Link>}>Next games</SectionTitle>
              <GameList games={games} />
            </div>
          )}

          <figure className="border-l-4 border-stitch pl-5">
            <blockquote className="font-serif text-2xl leading-snug text-navy italic sm:text-3xl">
              “REAL Yankee Fans do not do the freakin' wave at Yankee Stadium.”
            </blockquote>
            <figcaption className="mt-2 text-muted-foreground">
              Walter, on <Link to="/blog/once-and-all">the blog</Link>. He has not changed his mind.
            </figcaption>
          </figure>

          {data?.latestPost && isRecent(data.latestPost.published_at) && (
            <div>
              <SectionTitle action={<Link to="/blog" className="font-semibold">All posts</Link>}>From the blog</SectionTitle>
              <p className="text-sm text-muted-foreground">{formatDate(data.latestPost.published_at, "MMMM D, YYYY")}</p>
              <h3 className="mt-1 text-2xl">
                <Link to={`/blog/${data.latestPost.slug}`} className="text-navy no-underline hover:text-steel">
                  {data.latestPost.title}
                </Link>
              </h3>
              <p className="mt-2 text-muted-foreground">{data.latestPost.excerpt}</p>
            </div>
          )}
        </div>

        {video && (
          <aside>
            <SectionTitle>From our seats</SectionTitle>
            <YouTube id={video.youtube_id} title={video.title} vertical={video.vertical} />
            <p className="mt-2 text-center text-sm text-muted-foreground">{video.title}</p>
            <p className="mt-3 text-center">
              <Link to="/videos" className="font-semibold">More videos</Link>
            </p>
          </aside>
        )}
      </section>
    </div>
  );
}
