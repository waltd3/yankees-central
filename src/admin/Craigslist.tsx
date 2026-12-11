import { useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import type { ClTemplateRow, Game, Seat } from "@shared/schema";
import { CL_PLACEHOLDERS, renderAd } from "@shared/craigslist";
import { formatDate, todayInNewYork } from "@shared/dates";
import { teamName } from "@shared/teams";
import { Button, Card, ErrorNote, Label, Loading, Select, Textarea } from "@/components/ui";
import { AdminTitle } from "./AdminLayout";
import { ResourceEditor } from "./ResourceEditor";
import { useRows } from "./adminApi";

export default function Craigslist() {
  const [params, setParams] = useSearchParams();
  const templates = useRows<ClTemplateRow>("cl_templates");
  const games = useRows<Game>("games");
  const seats = useRows<Seat>("seats");
  const [showTemplates, setShowTemplates] = useState(false);

  const gameId = params.get("game") ? Number(params.get("game")) : null;
  const scope = gameId ? "game" : "all";
  const today = todayInNewYork();
  const forSale = useMemo(() => (games.data ?? []).filter((g) => g.date >= today && g.status === "available"), [games.data, today]);
  const choices = (templates.data ?? []).filter((t) => t.scope === scope);
  const [templateId, setTemplateId] = useState<number | null>(null);
  const template = choices.find((t) => t.id === templateId) ?? choices[0];

  if (templates.isLoading || games.isLoading || seats.isLoading) return <Loading />;
  if (templates.error) return <ErrorNote error={templates.error} />;

  const game = gameId ? games.data?.find((g) => g.id === gameId) : undefined;
  const adGames = game ? [game] : forSale;
  const seat = seats.data?.find((s) => s.id === (game?.seat_id ?? forSale[0]?.seat_id)) ?? seats.data?.[0];
  const ad = template && seat ? renderAd(template, adGames, seat, window.location.origin) : null;

  return (
    <>
      <AdminTitle sub="Pick a style, then copy each box into the matching box on Craigslist.">Craigslist ads</AdminTitle>
      <Card>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <Label htmlFor="cl-game">Ad for</Label>
            <Select
              id="cl-game"
              value={gameId ?? ""}
              onChange={(e) => {
                setTemplateId(null);
                setParams(e.target.value ? { game: e.target.value } : {});
              }}
            >
              <option value="">All games for sale ({forSale.length})</option>
              {forSale.map((g) => <option key={g.id} value={g.id}>One game: {formatDate(g.date, "MMM D")} vs. {teamName(g.opponent)}</option>)}
              {game && !forSale.includes(game) && <option value={game.id}>One game: {formatDate(game.date, "MMM D")} vs. {teamName(game.opponent)} (not for sale)</option>}
            </Select>
          </div>
          <div>
            <Label htmlFor="cl-template">Ad style</Label>
            <Select id="cl-template" value={template?.id ?? ""} onChange={(e) => setTemplateId(Number(e.target.value))}>
              {choices.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </Select>
          </div>
        </div>
      </Card>

      {!seat ? (
        <p className="mt-6 text-muted-foreground">Add your seats first (Seats & photos).</p>
      ) : !template ? (
        <p className="mt-6 text-muted-foreground">No {scope === "game" ? "one-game" : "all-games"} ad styles yet. Add one below.</p>
      ) : adGames.length === 0 ? (
        <p className="mt-6 text-muted-foreground">No games are for sale right now, so there's nothing to advertise.</p>
      ) : ad && (
        <div className="mt-6 space-y-5">
          <CopyBox label="Posting title" value={ad.title} rows={2} />
          <CopyBox label="City or neighborhood" value={ad.location} rows={2} />
          <CopyBox label="Description" value={ad.body} rows={Math.min(30, ad.body.split("\n").length + 2)} />
          <p className="text-sm text-muted-foreground">
            Then on Craigslist choose <b>for sale → tickets</b>, and set the price to the cheapest ticket. You can edit the text in these boxes before copying.
          </p>
        </div>
      )}

      <div className="mt-10">
        <Button variant="secondary" onClick={() => setShowTemplates((s) => !s)}>{showTemplates ? "Hide ad styles" : "Edit ad styles"}</Button>
        {showTemplates && (
          <div className="mt-4 space-y-4">
            <Card>
              <h2 className="mb-2 text-lg">Words that get filled in</h2>
              <ul className="grid gap-x-6 gap-y-1 text-sm md:grid-cols-2">
                {CL_PLACEHOLDERS.map(([k, v]) => <li key={k}><code className="rounded bg-muted px-1">{k}</code> {v}</li>)}
              </ul>
            </Card>
            <ResourceEditor
              resource="cl_templates"
              noun="ad style"
              sortable
              fields={[
                { name: "name", label: "Name", type: "text", required: true },
                { name: "scope", label: "Used for", type: "select", options: [{ value: "all", label: "All games" }, { value: "game", label: "One game" }] },
                { name: "title", label: "Posting title", type: "text", required: true },
                { name: "location", label: "City or neighborhood", type: "text" },
                { name: "body", label: "Description", type: "textarea", required: true },
                { name: "game_line", label: "Game line (repeated once per game where {{games}} is)", type: "text" },
              ]}
              columns={[
                { label: "Name", render: (r) => <b className="text-navy">{String(r.name)}</b> },
                { label: "Used for", render: (r) => (r.scope === "game" ? "One game" : "All games") },
              ]}
            />
          </div>
        )}
      </div>
    </>
  );
}

function CopyBox({ label, value, rows }: { label: string; value: string; rows: number }) {
  const [text, setText] = useState(value);
  const [copied, setCopied] = useState(false);
  // Pick up a new ad when the game or style changes.
  const [last, setLast] = useState(value);
  if (value !== last) {
    setLast(value);
    setText(value);
  }
  const id = `copy-${label.replace(/\W+/g, "-").toLowerCase()}`;
  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <Label htmlFor={id}>{label}</Label>
        <Button
          size="sm"
          onClick={async () => {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          }}
        >
          {copied ? "Copied ✓" : "Copy"}
        </Button>
      </div>
      <Textarea id={id} value={text} onChange={(e) => setText(e.target.value)} rows={rows} className="font-mono text-sm" />
    </div>
  );
}
