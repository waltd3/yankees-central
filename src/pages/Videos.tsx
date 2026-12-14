import { NavLink, useParams } from "react-router";
import type { Video, VideoCategory } from "@shared/schema";
import { useApi } from "@/lib/api";
import { YouTube } from "@/components/YouTube";
import { cx, ErrorNote, Loading, PageTitle } from "@/components/ui";

export default function Videos() {
  const { id } = useParams();
  const { data, isLoading, error } = useApi<{ videos: Video[]; categories: VideoCategory[] }>(id ? `/videos?category=${id}` : "/videos");
  const category = data?.categories.find((c) => String(c.id) === id);

  return (
    <>
      <PageTitle eyebrow={category?.name} sub="Shot from our seats and around the Stadium.">
        Videos
      </PageTitle>
      {isLoading ? (
        <Loading />
      ) : error ? (
        <ErrorNote error={error} />
      ) : (
        <>
          {data!.categories.length > 0 && (
            <nav aria-label="Video categories" className="-mt-4 mb-10">
              <ul className="flex flex-wrap gap-x-1 border-b">
                <li><CatLink to="/videos" label="All videos" end /></li>
                {data!.categories.map((c) => (
                  <li key={c.id}><CatLink to={`/videos/category/${c.id}`} label={c.name} /></li>
                ))}
              </ul>
            </nav>
          )}
          {data!.videos.length === 0 && <p className="text-muted-foreground">No videos here yet.</p>}
          <div className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {data!.videos.map((v) => (
              <article key={v.id} className={cx(v.vertical ? "mx-auto w-full max-w-xs" : "sm:col-span-2 lg:col-span-2")}>
                <YouTube id={v.youtube_id} title={v.title} vertical={v.vertical} />
                <h2 className="mt-3 text-xl">{v.title}</h2>
                {v.description && <p className="mt-1 text-muted-foreground">{v.description}</p>}
              </article>
            ))}
          </div>
        </>
      )}
    </>
  );
}

function CatLink({ to, label, end }: { to: string; label: string; end?: boolean }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        cx(
          "relative block px-3 py-2 font-display text-lg font-semibold tracking-wider uppercase no-underline",
          isActive ? "text-navy after:absolute after:inset-x-3 after:-bottom-px after:h-0.5 after:bg-stitch" : "text-muted-foreground hover:text-navy",
        )
      }
    >
      {label}
    </NavLink>
  );
}
