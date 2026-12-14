import { Link } from "react-router";
import type { GameWithSeat } from "@shared/schema";
import { useApi } from "@/lib/api";
import { ButtonLink, Card, Loading } from "@/components/ui";
import { GameList } from "@/components/GameList";
import { AdminTitle } from "./AdminLayout";

type Summary = { counts: Record<string, number>; unreadMessages: number; subscribers: number; nextGames: GameWithSeat[] };

export default function Dashboard() {
  const { data, isLoading } = useApi<Summary>("/admin/summary");
  if (isLoading || !data) return <Loading />;
  const c = data.counts;
  return (
    <>
      <AdminTitle sub="What's happening on the site.">Welcome back!</AdminTitle>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Stat label="Games for sale" value={c.available ?? 0} to="/admin/games" />
        <Stat label="On hold" value={c.pending ?? 0} to="/admin/games" />
        <Stat label="Sold (coming up)" value={c.sold ?? 0} to="/admin/games" />
        <Stat label="New messages" value={data.unreadMessages} to="/admin/messages" highlight={data.unreadMessages > 0} />
        <Stat label="On the email list" value={data.subscribers} to="/admin/email-list" />
      </div>
      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <div>
          <h2 className="mb-3 text-xl">Next games</h2>
          <GameList games={data.nextGames} empty="No upcoming games. Add the season's games to start selling." />
        </div>
        <Card>
          <h2 className="mb-3 text-xl">Quick jobs</h2>
          <div className="flex flex-col gap-3">
            <ButtonLink to="/admin/games">Add or mark games sold</ButtonLink>
            <ButtonLink to="/admin/craigslist" variant="secondary">Make a Craigslist ad</ButtonLink>
            <ButtonLink to="/admin/blog" variant="secondary">Write a blog post</ButtonLink>
            <ButtonLink to="/admin/videos" variant="secondary">Add a video</ButtonLink>
          </div>
        </Card>
      </div>
    </>
  );
}

function Stat({ label, value, to, highlight }: { label: string; value: number; to: string; highlight?: boolean }) {
  return (
    <Link to={to} className={`block rounded-lg border p-5 no-underline ${highlight ? "border-navy bg-accent" : "bg-white"} hover:border-navy`}>
      <div className="font-display text-5xl font-bold text-navy">{value}</div>
      <div className="mt-1 text-muted-foreground">{label}</div>
    </Link>
  );
}
