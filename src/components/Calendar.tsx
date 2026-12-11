import { Link } from "react-router";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { GameWithSeat } from "@shared/schema";
import { monthName, todayInNewYork } from "@shared/dates";
import { teamName } from "@shared/teams";
import { cx } from "./ui";

/** Month grid. Days with a game link to that game's page. */
export function Calendar({ year, month, games }: { year: number; month: number; games: GameWithSeat[] }) {
  const first = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const today = todayInNewYork();
  const byDate = new Map<string, GameWithSeat[]>();
  for (const g of games) byDate.set(g.date, [...(byDate.get(g.date) ?? []), g]);

  const prev = month === 1 ? { y: year - 1, m: 12 } : { y: year, m: month - 1 };
  const next = month === 12 ? { y: year + 1, m: 1 } : { y: year, m: month + 1 };
  const cells: (number | null)[] = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);

  const arrow = "grid size-9 place-items-center rounded-md text-navy no-underline hover:bg-muted hover:text-navy";

  return (
    <div className="overflow-hidden rounded-lg border bg-white">
      <div className="flex items-center justify-between border-b px-2 py-2">
        <Link to={`/tickets/${prev.y}/${prev.m}`} className={arrow} aria-label="Previous month">
          <ChevronLeft className="size-5" />
        </Link>
        <h2 className="text-2xl">
          {monthName(month)} {year}
        </h2>
        <Link to={`/tickets/${next.y}/${next.m}`} className={arrow} aria-label="Next month">
          <ChevronRight className="size-5" />
        </Link>
      </div>
      <div className="grid grid-cols-7 border-b bg-muted/60 text-center font-display text-sm font-semibold uppercase tracking-wider text-muted-foreground">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
          <div key={d} className="py-1.5">{d}</div>
        ))}
      </div>
      <div className="grid grid-cols-7 [&>*:nth-child(7n)]:border-r-0">
        {cells.map((d, i) => {
          if (!d) return <div key={i} className="min-h-16 border-b border-r bg-muted/30" />;
          const ymd = `${year}-${String(month).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
          const dayGames = byDate.get(ymd) ?? [];
          const game = dayGames[0];
          const open = dayGames.some((g) => g.status === "available") && ymd >= today;
          const content = (
            <>
              <span className={cx("text-sm tabular-nums", ymd === today && "rounded-sm bg-stitch px-1 font-semibold text-white")}>{d}</span>
              {game && (
                <span className="mt-0.5 block font-display leading-tight">
                  <span className="block text-base font-semibold sm:text-lg">{game.opponent}</span>
                  <span className="block text-[0.7rem] font-semibold uppercase tracking-wider sm:text-xs">
                    {open ? "Tickets" : game.status === "sold" || ymd < today ? "Sold" : "On hold"}
                  </span>
                </span>
              )}
            </>
          );
          return game ? (
            <Link
              key={i}
              to={`/tickets/buy/${ymd}`}
              title={`${teamName(game.opponent)}${open ? " - tickets available" : ""}`}
              className={cx(
                "min-h-16 border-b border-r p-1.5 no-underline transition-colors",
                open
                  ? "bg-accent text-navy shadow-[inset_3px_0_0_var(--color-steel)] hover:bg-sky/50 hover:text-navy"
                  : "text-muted-foreground hover:bg-muted/50 hover:text-muted-foreground",
              )}
            >
              {content}
            </Link>
          ) : (
            <div key={i} className="min-h-16 border-b border-r p-1.5 text-muted-foreground">
              {content}
            </div>
          );
        })}
      </div>
    </div>
  );
}
