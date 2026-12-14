import { Link } from "react-router";
import { Armchair, ArrowRight, Eye, Umbrella } from "lucide-react";
import { BallparkMap } from "@/components/BallparkMap";
import type { GameWithSeat, PostSummary, Video } from "@shared/schema";
import { formatDate } from "@shared/dates";
import { useApi, useSite } from "@/lib/api";
import { GameList } from "@/components/GameList";
import { YouTube } from "@/components/YouTube";
import { ButtonLink, SectionTitle } from "@/components/ui";

type HomeData = { games: GameWithSeat[]; featuredVideo: Video | null; latestPost: PostSummary | null };

const FACTS = [
  { icon: Eye, title: "The whole field in view", text: "Straight down the line from home plate, so you see every pitch and every play." },
  { icon: Umbrella, title: "Under the overhang", text: "Covered from the rain and the afternoon sun." },
  { icon: Armchair, title: "On the aisle, side by side", text: "Two seats together, easy to get to and from." },
];

const MORE = [
  { to: "/stadium", title: "Stadium FAQ", text: "Parking, getting in, Monument Park and where to eat." },
  { to: "/blog", title: "The blog", text: "A lifelong fan's take on the team and the season." },
  { to: "/quotes", title: "Quotes", text: "Yogi, the Mick and the rest, in their own words." },
];

export default function Home() {
  const { data } = useApi<HomeData>("/home");
  const site = useSite().data;
  const videoId = data?.featuredVideo?.youtube_id ?? site?.home_video_id;
  const seat = data?.games[0];

  return (
    <div className="space-y-14">
      <section className="grid items-center gap-8 md:grid-cols-[1.1fr_1fr]">
        <div>
          <p className="eyebrow">{seat ? `Section ${seat.section} · Row ${seat.row}` : "Yankee Stadium"}</p>
          <h1 className="mt-2 text-5xl leading-[0.95] sm:text-6xl">Our own Yankees season tickets, at a fair price.</h1>
          <p className="mt-4 max-w-lg text-lg text-muted-foreground">
            We've had these seats for years. When we can't make a game, we sell the tickets here ourselves: no broker, no added fees, and you can see the view before you buy.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <ButtonLink to="/tickets" size="lg">
              See the games <ArrowRight />
            </ButtonLink>
            <ButtonLink to="/stadium" size="lg" variant="secondary">
              Stadium guide
            </ButtonLink>
          </div>
        </div>
        <figure className="relative">
          <img
            src="/images/seats/seat-1.jpg"
            alt="The field from our seats at Yankee Stadium"
            className="aspect-[4/3] w-full rounded-lg border object-cover"
            width={1600}
            height={1200}
          />
          <figcaption className="absolute bottom-3 left-3 rounded-sm bg-white/95 px-2.5 py-1 font-display text-sm font-semibold uppercase tracking-wider text-navy">
            The view from our seats
          </figcaption>
        </figure>
      </section>

      <section className="grid items-center gap-8 rounded-lg border bg-white p-6 sm:p-8 md:grid-cols-[1fr_1.1fr]">
        <BallparkMap section={seat?.section ?? "420B"} row={seat?.row ?? "9"} className="mx-auto w-full max-w-sm" />
        <div>
          <p className="eyebrow">Where we sit</p>
          <h2 className="mt-1 text-4xl">Right behind home plate.</h2>
          <ul className="mt-5 space-y-4">
            {FACTS.map((f) => (
              <li key={f.title} className="flex gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent text-navy">
                  <f.icon className="size-[1.1rem]" />
                </span>
                <div>
                  <p className="font-semibold text-navy">{f.title}</p>
                  <p className="text-muted-foreground">{f.text}</p>
                </div>
              </li>
            ))}
          </ul>
          <Link to="/tickets" className="mt-5 inline-flex items-center gap-1 font-semibold no-underline">
            See the photos from our seats <ArrowRight className="size-4" />
          </Link>
        </div>
      </section>

      <section className="grid gap-10 lg:grid-cols-[1.15fr_1fr]">
        <div>
          <SectionTitle action={<Link to="/tickets" className="font-semibold">All games</Link>}>Next games</SectionTitle>
          <GameList games={data?.games ?? []} empty="No games listed right now. The new season's games will be up soon!" />
        </div>
        <div className="space-y-8">
          {videoId && (
            <div>
              <SectionTitle>{data?.featuredVideo?.title ?? "Featured video"}</SectionTitle>
              <YouTube id={videoId} title={data?.featuredVideo?.title ?? "Featured video"} vertical={data?.featuredVideo?.vertical} />
            </div>
          )}
          {data?.latestPost && (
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
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        {MORE.map((m) => (
          <Link
            key={m.to}
            to={m.to}
            className="group rounded-lg border bg-white p-5 text-ink no-underline transition-colors hover:border-navy hover:text-ink"
          >
            <h2 className="flex items-center justify-between text-2xl">
              {m.title} <ArrowRight className="size-5 text-steel transition-transform group-hover:translate-x-1" />
            </h2>
            <p className="mt-1 text-muted-foreground">{m.text}</p>
          </Link>
        ))}
      </section>
    </div>
  );
}
