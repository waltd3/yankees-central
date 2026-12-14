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
      <PageTitle eyebrow={category?.name} sub="Highlights, the view from our seats and more.">
        Videos
      </PageTitle>
      {isLoading ? (
        <Loading />
      ) : error ? (
        <ErrorNote error={error} />
      ) : (
        <>
          {data!.categories.length > 0 && (
            <nav aria-label="Video categories" className="mb-8">
              <ul className="flex flex-wrap gap-2">
                <li><CatLink to="/videos" label="All videos" end /></li>
                {data!.categories.map((c) => (
                  <li key={c.id}><CatLink to={`/videos/category/${c.id}`} label={c.name} /></li>
                ))}
              </ul>
            </nav>
          )}
          <div className="grid gap-x-8 gap-y-10 md:grid-cols-2">
            {data!.videos.length === 0 && <p className="text-muted-foreground">No videos here yet.</p>}
            {data!.videos.map((v) => (
              <article key={v.id}>
                <YouTube id={v.youtube_id} title={v.title} vertical={v.vertical} />
                <h2 className="mt-3 text-2xl">{v.title}</h2>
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
          "block rounded-full border px-4 py-1.5 font-semibold no-underline",
          isActive ? "border-navy bg-navy text-white hover:text-white" : "bg-white text-navy hover:border-navy",
        )
      }
    >
      {label}
    </NavLink>
  );
}
