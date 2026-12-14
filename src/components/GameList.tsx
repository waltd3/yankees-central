import { Link } from "react-router";
import { ChevronRight } from "lucide-react";
import type { GameWithSeat } from "@shared/schema";
import { formatDate, formatTime } from "@shared/dates";
import { teamName } from "@shared/teams";
import { money, useSite } from "@/lib/api";
import { StatusBadge } from "./ui";

/** Games as ticket stubs: date on the left, opponent, price on the right. */
export function GameList({ games, empty }: { games: GameWithSeat[]; empty?: string }) {
  const included = useSite().data?.included_line;
  if (!games.length)
    return <p className="rounded-lg border border-dashed bg-white px-4 py-6 text-center text-muted-foreground">{empty ?? "No games listed right now. Check back soon!"}</p>;
  return (
    <ul className="divide-y overflow-hidden rounded-lg border bg-white">
      {games.map((g) => (
        <li key={g.id}>
          <Link
            to={`/tickets/buy/${g.date}`}
            className="group flex items-stretch text-ink no-underline transition-colors hover:bg-accent/60 hover:text-ink"
          >
            <div className="flex w-[4.5rem] shrink-0 flex-col items-center justify-center border-r border-dashed py-3">
              <span className="font-display text-sm font-semibold uppercase tracking-wider text-stitch">{formatDate(g.date, "MMM")}</span>
              <span className="font-display text-3xl font-bold leading-none text-navy">{formatDate(g.date, "D")}</span>
              <span className="text-xs text-muted-foreground">{formatDate(g.date, "ddd")}</span>
            </div>
            <div className="flex min-w-0 flex-1 items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <div className="font-display text-xl font-semibold leading-tight text-navy">vs. {teamName(g.opponent)}</div>
                <div className="text-sm text-muted-foreground">
                  {formatTime(g.time)} · Sec {g.section}, Row {g.row}
                </div>
                {g.status === "available" && included && <div className="text-sm font-semibold text-ok">{included}</div>}
                {g.notes && <div className="text-sm text-navy italic">{g.notes}</div>}
              </div>
              <div className="text-right">
                {g.status === "available" ? (
                  <>
                    <div className="font-display text-2xl font-bold leading-none text-navy">{money(g.price_per_ticket)}</div>
                    <div className="text-xs text-muted-foreground">per ticket</div>
                  </>
                ) : (
                  <StatusBadge status={g.status} />
                )}
              </div>
              <ChevronRight className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
