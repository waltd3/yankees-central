import { useMemo, useState } from "react";
import { Link } from "react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { GAME_STATUSES, type Field, type Game, type GameStatus, type Seat } from "@shared/schema";
import { formatDate, formatTime, todayInNewYork } from "@shared/dates";
import { TEAMS, teamName } from "@shared/teams";
import { api, money } from "@/lib/api";
import { Button, Card, cx, ErrorNote, Input, Label, Loading, Select, StatusBadge, Textarea } from "@/components/ui";
import { AdminTitle } from "./AdminLayout";
import { EditForm } from "./ResourceEditor";
import { useRowMutations, useRows } from "./adminApi";

const STATUS_LABEL: Record<GameStatus, string> = { available: "For sale", pending: "On hold", sold: "Sold", hidden: "Hidden" };

function gameFields(seats: Seat[]): Field[] {
  return [
    { name: "date", label: "Date", type: "date", required: true },
    { name: "time", label: "Start time", type: "time", help: "Leave empty if not announced yet." },
    { name: "opponent", label: "Opponent", type: "select", required: true, searchable: true, options: Object.entries(TEAMS).map(([v, l]) => ({ value: v, label: l })) },
    { name: "seat_id", label: "Seats", type: "select", required: true, options: seats.map((s) => ({ value: String(s.id), label: `Section ${s.section}, Row ${s.row}, Seats ${s.seat_numbers}` })) },
    { name: "price_per_ticket", label: "Price per ticket ($)", type: "int", required: true },
    { name: "quantities", label: "How many can someone buy?", type: "text", help: "Like 2 (pairs only) or 1,2 (one or two)." },
    { name: "status", label: "Status", type: "select", options: GAME_STATUSES.map((s) => ({ value: s, label: STATUS_LABEL[s] })) },
    { name: "notes", label: "Note shown on the game page (optional)", type: "textarea" },
  ];
}

export default function Games() {
  const games = useRows<Game>("games");
  const seats = useRows<Seat>("seats");
  const m = useRowMutations("games");
  const [editing, setEditing] = useState<Game | "new" | null>(null);
  const [showPast, setShowPast] = useState(false);
  const [bulk, setBulk] = useState(false);
  const today = todayInNewYork();

  const list = useMemo(() => (games.data ?? []).filter((g) => showPast || g.date >= today), [games.data, showPast, today]);
  if (games.isLoading || seats.isLoading) return <Loading />;
  if (games.error) return <ErrorNote error={games.error} />;
  const seatList = seats.data ?? [];
  const fields = gameFields(seatList);

  const save = (values: Record<string, unknown>) => {
    const data = { ...values, seat_id: Number(values.seat_id), price_per_ticket: Number(values.price_per_ticket), quantities: String(values.quantities ?? "").replace(/\s+/g, "") };
    const opts = { onSuccess: () => setEditing(null) };
    if (editing === "new") m.create.mutate(data, opts);
    else if (editing) m.update.mutate({ ...data, id: editing.id }, opts);
  };

  return (
    <>
      <AdminTitle sub="Add games, set prices, and mark tickets sold. Buyers only see the PayPal button on games marked For sale.">Games & tickets</AdminTitle>
      {seatList.length === 0 && <ErrorNote error={new Error("Add your seats first (Seats & photos), then come back to add games.")} />}

      {editing ? (
        <EditForm
          noun="game"
          fields={fields}
          initial={editing === "new" ? { date: "", time: "19:05", opponent: "BOS", seat_id: String(seatList[0]?.id ?? ""), price_per_ticket: 100, quantities: "2", status: "available", notes: "" } : { ...editing, seat_id: String(editing.seat_id) }}
          busy={m.create.isPending || m.update.isPending}
          error={m.create.error ?? m.update.error}
          onSave={save}
          onCancel={() => { m.create.reset(); m.update.reset(); setEditing(null); }}
        />
      ) : bulk ? (
        <BulkAdd seats={seatList} onDone={() => setBulk(false)} />
      ) : (
        <div className="flex flex-wrap gap-3">
          <Button size="lg" disabled={!seatList.length} onClick={() => setEditing("new")}>+ Add a game</Button>
          <Button size="lg" variant="secondary" disabled={!seatList.length} onClick={() => setBulk(true)}>Add many games at once</Button>
        </div>
      )}

      <div className="mt-6 mb-2 flex items-center justify-between">
        <h2 className="text-xl">{showPast ? "All games" : "Upcoming games"} ({list.length})</h2>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={showPast} onChange={(e) => setShowPast(e.target.checked)} className="h-4 w-4 accent-steel" />
          Show past games
        </label>
      </div>
      {list.length === 0 ? (
        <p className="rounded-lg bg-white px-5 py-8 text-center text-muted-foreground">No games yet.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border bg-white">
          <table className="w-full text-left">
            <thead className="bg-muted/60 font-display text-sm uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-4 py-2">Game</th>
                <th className="px-4 py-2">Price</th>
                <th className="px-4 py-2">Status (click to change)</th>
                <th className="px-4 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y">
              {list.map((g) => (
                <tr key={g.id} className={cx(g.date < today && "opacity-60")}>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-navy">{formatDate(g.date, "ddd, MMM D, YYYY")} · {formatTime(g.time)}</div>
                    <div className="text-muted-foreground">vs. {teamName(g.opponent)}</div>
                  </td>
                  <td className="px-4 py-3">
                    <PriceCell game={g} />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Status">
                      {GAME_STATUSES.map((s) => (
                        <button
                          key={s}
                          aria-pressed={g.status === s}
                          onClick={() => g.status !== s && m.update.mutate({ id: g.id, status: s })}
                          className={cx(
                            "rounded-full border px-3 py-1 text-sm font-semibold transition-colors",
                            g.status === s ? ({ available: "border-ok bg-ok text-white", pending: "border-pending bg-pending text-white", sold: "border-sold bg-sold text-white", hidden: "border-slate bg-slate text-white" } as const)[s] : "bg-white text-muted-foreground hover:border-navy hover:text-navy",
                          )}
                        >
                          {STATUS_LABEL[s]}
                        </button>
                      ))}
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <div className="flex justify-end gap-1.5">
                      <Link to={`/admin/craigslist?game=${g.id}`} className="rounded-md px-2.5 py-1 text-sm font-semibold hover:bg-muted">CL ad</Link>
                      <a href={`/tickets/buy/${g.date}`} target="_blank" className="rounded-md px-2.5 py-1 text-sm font-semibold hover:bg-muted">View</a>
                      <Button size="sm" variant="secondary" onClick={() => { setBulk(false); setEditing(g); window.scrollTo(0, 0); }}>Edit</Button>
                      <Button size="sm" variant="danger" onClick={() => window.confirm("Delete this game? This can't be undone.") && m.remove.mutate(g.id)}>Delete</Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {m.update.error && !editing ? <div className="mt-3"><ErrorNote error={m.update.error} /></div> : null}
    </>
  );
}

function PriceCell({ game }: { game: Game }) {
  const m = useRowMutations("games");
  const [value, setValue] = useState<string | null>(null);
  if (value === null)
    return (
      <button className="rounded px-1 text-left font-semibold text-navy hover:bg-accent" title="Click to change the price" onClick={() => setValue(String(game.price_per_ticket))}>
        {money(game.price_per_ticket)} <span className="block text-xs font-normal text-muted-foreground">per ticket · sells {game.quantities.replace(/,/g, " or ")}</span>
      </button>
    );
  const commit = () => {
    const n = Number(value);
    if (n > 0 && n !== game.price_per_ticket) m.update.mutate({ id: game.id, price_per_ticket: Math.round(n) });
    setValue(null);
  };
  return (
    <form onSubmit={(e) => { e.preventDefault(); commit(); }} className="flex items-center gap-1">
      $<Input autoFocus value={value} onChange={(e) => setValue(e.target.value)} onBlur={commit} inputMode="numeric" className="w-24 py-1" aria-label="Price per ticket" />
    </form>
  );
}

type BulkResponse = {
  rows: { date: string; time: string | null; opponent: string; price_per_ticket: number; quantities: string; duplicate: boolean }[];
  errors: { line: number; text: string; error: string }[];
  added: number;
};

function BulkAdd({ seats, onDone }: { seats: Seat[]; onDone: () => void }) {
  const qc = useQueryClient();
  const [text, setText] = useState("");
  const [seatId, setSeatId] = useState(seats[0]?.id ?? 0);
  const [quantities, setQuantities] = useState("2");
  const [year, setYear] = useState(() => Number(todayInNewYork().slice(0, 4)) + (Number(todayInNewYork().slice(5, 7)) >= 10 ? 1 : 0));
  const run = useMutation({
    mutationFn: (dryRun: boolean) => api<BulkResponse>("/admin/games/bulk", { method: "POST", json: { text, seat_id: seatId, quantities, year, dryRun } }),
    onSuccess: (r) => {
      if (r.added) qc.invalidateQueries();
    },
  });
  const r = run.data;

  if (r?.added) {
    return (
      <Card className="border-t-4 border-ok">
        <p className="text-lg font-semibold text-ok">Added {r.added} game{r.added === 1 ? "" : "s"}.</p>
        <Button className="mt-4" onClick={onDone}>Done</Button>
      </Card>
    );
  }

  return (
    <Card className="border-t-4 border-t-navy">
      <h2 className="text-xl">Add many games at once</h2>
      <p className="mt-1 text-muted-foreground">
        One game per line: <b>date, time, opponent, price</b>. You can copy rows from a spreadsheet too. For example:
      </p>
      <pre className="mt-2 rounded bg-muted px-3 py-2 text-sm">4/3, 1:05 PM, Red Sox, 150{"\n"}4/4, 7:05 PM, BOS, 120{"\n"}2027-04-10, TBA, Blue Jays, 95</pre>
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <div>
          <Label htmlFor="b-seat">Seats</Label>
          <Select id="b-seat" value={seatId} onChange={(e) => setSeatId(Number(e.target.value))}>
            {seats.map((s) => <option key={s.id} value={s.id}>Sec {s.section}, Row {s.row}</option>)}
          </Select>
        </div>
        <div>
          <Label htmlFor="b-qty" help="Like 2 or 1,2">Sell how many?</Label>
          <Input id="b-qty" value={quantities} onChange={(e) => setQuantities(e.target.value.replace(/\s+/g, ""))} />
        </div>
        <div>
          <Label htmlFor="b-year" help="For dates written without a year">Season</Label>
          <Input id="b-year" type="number" value={year} onChange={(e) => setYear(Number(e.target.value))} />
        </div>
      </div>
      <div className="mt-4">
        <Label htmlFor="b-text">Games</Label>
        <Textarea id="b-text" value={text} onChange={(e) => setText(e.target.value)} rows={10} className="font-mono text-sm" placeholder="4/3, 1:05 PM, Red Sox, 150" />
      </div>
      {run.error && <div className="mt-3"><ErrorNote error={run.error} /></div>}
      {r && (
        <div className="mt-4 space-y-3">
          {r.errors.length > 0 && (
            <div className="rounded-md bg-sold/5 px-4 py-3 text-sold">
              <p className="font-semibold">Please fix these lines first:</p>
              <ul className="mt-1 list-disc pl-5">
                {r.errors.map((e) => <li key={e.line}>Line {e.line} ({e.text}): {e.error}</li>)}
              </ul>
            </div>
          )}
          {r.rows.length > 0 && (
            <div className="overflow-x-auto rounded-md border">
              <table className="w-full text-left text-sm">
                <thead className="bg-muted/60"><tr><th className="px-3 py-1.5">Date</th><th className="px-3 py-1.5">Time</th><th className="px-3 py-1.5">Opponent</th><th className="px-3 py-1.5">Price</th><th className="px-3 py-1.5">Sells</th><th /></tr></thead>
                <tbody>
                  {r.rows.map((g, i) => (
                    <tr key={i} className={cx("border-t", g.duplicate && "text-muted-foreground line-through")}>
                      <td className="px-3 py-1.5">{formatDate(g.date, "ddd MMM D, YYYY")}</td>
                      <td className="px-3 py-1.5">{formatTime(g.time)}</td>
                      <td className="px-3 py-1.5">{teamName(g.opponent)}</td>
                      <td className="px-3 py-1.5">{money(g.price_per_ticket)}</td>
                      <td className="px-3 py-1.5">{g.quantities}</td>
                      <td className="px-3 py-1.5 no-underline">{g.duplicate && <StatusBadge status="hidden" />}{g.duplicate && <span className="ml-1">already added</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
      <div className="mt-5 flex flex-wrap gap-3">
        <Button size="lg" variant="secondary" disabled={!text.trim() || run.isPending} onClick={() => run.mutate(true)}>Check</Button>
        <Button size="lg" disabled={!r || r.errors.length > 0 || !r.rows.some((g) => !g.duplicate) || run.isPending} onClick={() => run.mutate(false)}>
          Add {r ? r.rows.filter((g) => !g.duplicate).length : ""} games
        </Button>
        <Button size="lg" variant="ghost" onClick={onDone}>Cancel</Button>
      </div>
    </Card>
  );
}
