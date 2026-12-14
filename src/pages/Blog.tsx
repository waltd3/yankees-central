import { Link, useParams, useSearchParams } from "react-router";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { Post, PostSummary } from "@shared/schema";
import { formatDate } from "@shared/dates";
import { useApi } from "@/lib/api";
import { ButtonLink, ErrorNote, Html, Loading, PageTitle } from "@/components/ui";

export function BlogList() {
  const [params] = useSearchParams();
  const page = Math.max(1, Number(params.get("page")) || 1);
  const { data, isLoading, error } = useApi<{ posts: PostSummary[]; page: number; hasMore: boolean }>(`/posts?page=${page}`);

  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle sub="Walter's take on the Yankees, written as it happened.">Blog</PageTitle>
      {isLoading ? (
        <Loading />
      ) : error ? (
        <ErrorNote error={error} />
      ) : (
        <>
          {data!.posts.length === 0 && <p className="text-muted-foreground">No posts yet.</p>}
          <div className="divide-y">
            {data!.posts.map((p) => (
              <article key={p.id} className="py-6 first:pt-0">
                <p className="eyebrow">{formatDate(p.published_at, "MMMM D, YYYY")}</p>
                <h2 className="mt-1 text-3xl">
                  <Link to={`/blog/${p.slug}`} className="text-navy no-underline hover:text-steel">
                    {p.title}
                  </Link>
                </h2>
                <p className="mt-2 text-muted-foreground">{p.excerpt}</p>
                <Link to={`/blog/${p.slug}`} className="mt-2 inline-flex items-center gap-1 font-semibold no-underline">
                  Read more <ArrowRight className="size-4" />
                </Link>
              </article>
            ))}
          </div>
          <div className="mt-6 flex justify-between border-t pt-6">
            {page > 1 ? (
              <ButtonLink variant="secondary" to={`/blog?page=${page - 1}`}>
                <ArrowLeft /> Newer posts
              </ButtonLink>
            ) : (
              <span />
            )}
            {data!.hasMore && (
              <ButtonLink variant="secondary" to={`/blog?page=${page + 1}`}>
                Older posts <ArrowRight />
              </ButtonLink>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export function BlogPost() {
  const { slug } = useParams();
  const { data, isLoading, error } = useApi<Post>(`/posts/${slug}`);
  const back = (
    <Link to="/blog" className="inline-flex items-center gap-1.5 font-semibold no-underline">
      <ArrowLeft className="size-4" /> All posts
    </Link>
  );
  if (isLoading) return <Loading />;
  if (error || !data)
    return (
      <div className="space-y-4">
        <ErrorNote error={error} />
        {back}
      </div>
    );
  return (
    <article className="mx-auto max-w-2xl">
      {back}
      <div className="mt-3">
        <PageTitle eyebrow={formatDate(data.published_at, "MMMM D, YYYY")}>{data.title}</PageTitle>
      </div>
      <Html html={data.body} className="text-lg" />
    </article>
  );
}
