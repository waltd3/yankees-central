import { useEffect } from "react";
import { useLocation } from "react-router";
import { ArrowRight } from "lucide-react";
import type { Seat, SeatPhoto } from "@shared/schema";
import { useApi, useSite } from "@/lib/api";
import { BallparkMap } from "@/components/BallparkMap";
import { PhotoGallery } from "@/components/PhotoGallery";
import { YouTube } from "@/components/YouTube";
import { ButtonLink, ErrorNote, Html, Loading, PageTitle, SectionTitle } from "@/components/ui";

export default function Seats() {
  const { data, isLoading, error } = useApi<{ seats: Seat[]; photos: SeatPhoto[] }>("/seats");
  const site = useSite().data;
  const { hash } = useLocation();
  useEffect(() => {
    if (data && hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [data, hash]);

  if (isLoading) return <Loading />;
  if (error || !data) return <ErrorNote error={error} />;
  const seat = data.seats[0];

  return (
    <>
      <PageTitle sub={seat ? `Section ${seat.section}, Row ${seat.row}, Seats ${seat.seat_numbers}. Yankee Stadium, upper deck, straight behind home plate.` : undefined}>
        Our seats
      </PageTitle>

      <div className="grid gap-12 lg:grid-cols-[1fr_1.1fr]">
        <div>
          {seat?.description && <p className="text-xl leading-relaxed">{seat.description}</p>}
          <BallparkMap section={seat?.section} row={seat?.row} className="mx-auto mt-8 w-full max-w-sm" />
          <p className="mt-3 text-center text-sm text-muted-foreground">A drawing, not the official seating chart.</p>
        </div>

        <section id="clubs" className="scroll-mt-6 self-start border-t-4 border-double border-navy pt-5">
          <p className="eyebrow">Included with every ticket</p>
          <h2 className="mt-1 text-3xl">{site?.included_line ?? "Club access"}</h2>
          <Html html={site?.clubs_html} className="mt-4 text-lg" />
        </section>
      </div>

      {data.photos.length > 0 && (
        <section className="mt-14">
          <SectionTitle>The view, game after game</SectionTitle>
          <PhotoGallery photos={data.photos} />
        </section>
      )}

      {site?.seat_view_video_id && (
        <section className="mt-14 grid items-center gap-8 md:grid-cols-[18rem_1fr]">
          <YouTube id={site.seat_view_video_id} title="The view from our seats" vertical={site.seat_view_video_vertical} />
          <div>
            <h2 className="text-3xl">See it for yourself.</h2>
            <p className="mt-3 max-w-md text-lg text-muted-foreground">The whole Stadium, filmed from our seats. What broker lets you do that?</p>
            <ButtonLink to="/tickets" size="lg" className="mt-6">
              See the games <ArrowRight />
            </ButtonLink>
          </div>
        </section>
      )}
    </>
  );
}
