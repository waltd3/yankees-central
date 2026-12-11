import { ArrowUpRight } from "lucide-react";
import type { Link as LinkRow } from "@shared/schema";
import { useApi } from "@/lib/api";
import { ErrorNote, Loading, PageTitle } from "@/components/ui";

export default function Links() {
  const { data, isLoading, error } = useApi<LinkRow[]>("/links");
  return (
    <>
      <PageTitle sub="Other Yankees sites and stories worth a look.">Links</PageTitle>
      {isLoading ? (
        <Loading />
      ) : error ? (
        <ErrorNote error={error} />
      ) : data!.length === 0 ? (
        <p className="text-muted-foreground">No links yet.</p>
      ) : (
        <ul className="max-w-3xl divide-y rounded-lg border bg-white">
          {data!.map((l) => (
            <li key={l.id}>
              <a href={l.url} target="_blank" rel="noopener" className="group flex gap-4 px-5 py-4 text-ink no-underline hover:bg-accent/50 hover:text-ink">
                <div className="min-w-0 flex-1">
                  <h2 className="text-2xl group-hover:text-steel">{l.title}</h2>
                  {l.description && <p className="mt-1 text-muted-foreground">{l.description}</p>}
                  <p className="mt-1 text-sm font-semibold text-steel">{hostOf(l.url)}</p>
                </div>
                <ArrowUpRight className="mt-1 size-5 shrink-0 text-muted-foreground group-hover:text-steel" />
              </a>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "site";
  }
}
