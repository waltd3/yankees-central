import type { Quote, QuotePerson } from "@shared/schema";
import { useApi } from "@/lib/api";
import { ErrorNote, Loading, PageTitle } from "@/components/ui";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

type Group = QuotePerson & { quotes: Quote[] };

export default function Quotes() {
  const { data, isLoading, error } = useApi<Group[]>("/quotes");
  const groups = (data ?? []).filter((g) => g.quotes.length);

  return (
    <>
      <PageTitle sub="Yogi, Casey, John Sterling and more.">Quotes</PageTitle>
      {isLoading ? (
        <Loading />
      ) : error ? (
        <ErrorNote error={error} />
      ) : !groups.length ? (
        <p className="text-muted-foreground">No quotes yet.</p>
      ) : (
        <Tabs defaultValue={String(groups[0].id)}>
          <TabsList variant="line" className="mb-6 h-auto w-full flex-wrap justify-start gap-x-2 border-b">
            {groups.map((g) => (
              <TabsTrigger
                key={g.id}
                value={String(g.id)}
                className="flex-none px-3 py-2 font-display text-lg font-semibold uppercase tracking-wider data-active:text-navy"
              >
                {g.name}
              </TabsTrigger>
            ))}
          </TabsList>
          {groups.map((g) => (
            <TabsContent key={g.id} value={String(g.id)} className="text-base">
              {g.description && <p className="mb-6 max-w-2xl text-lg text-muted-foreground">{g.description}</p>}
              <ul className="grid gap-x-10 md:grid-cols-2">
                {g.quotes.map((q) => (
                  <li key={q.id} className="border-b border-dashed py-4 break-inside-avoid">
                    <QuoteText text={q.text} />
                    {q.note && <p className="mt-1 text-sm text-muted-foreground">{q.note}</p>}
                  </li>
                ))}
              </ul>
            </TabsContent>
          ))}
        </Tabs>
      )}
    </>
  );
}

/**
 * Sterling's calls are typed as "Jorge Posada - Georgie Juiced One" (several
 * calls split by " / "). Show the player, then each call in quotes. Anything
 * else is a plain quote.
 */
const CALL = /^((?:[A-Z][\w.']*\s?){1,3}) - (.+)$/;

function QuoteText({ text }: { text: string }) {
  const m = CALL.exec(text);
  if (!m) return <blockquote className="font-serif text-2xl leading-snug text-navy">“{text}”</blockquote>;
  const calls = m[2].split(" / ").map((c) => `“${c.trim()}”`).join(" / ");
  return (
    <blockquote className="font-serif text-2xl leading-snug text-navy">
      {m[1].trim()} - {calls}
    </blockquote>
  );
}
