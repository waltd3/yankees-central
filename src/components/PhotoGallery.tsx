import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { SeatPhoto } from "@shared/schema";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "./ui/dialog";

/** Thumbnails that open a full-size viewer with previous / next. */
export function PhotoGallery({ photos }: { photos: SeatPhoto[] }) {
  const [index, setIndex] = useState<number | null>(null);
  const current = index !== null ? photos[index] : null;
  const step = (n: number) => setIndex((i) => (i === null ? i : (i + n + photos.length) % photos.length));
  const nav = "grid size-11 place-items-center rounded-full bg-white/90 text-navy shadow hover:bg-white";

  return (
    <>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {photos.map((p, i) => (
          <button
            key={p.id}
            onClick={() => setIndex(i)}
            className="group overflow-hidden rounded-md border bg-navy"
            aria-label={`Open photo: ${p.caption || `photo ${i + 1}`}`}
          >
            <img src={thumb(p.url)} alt={p.caption} loading="lazy" className="aspect-[4/3] w-full object-cover transition-opacity group-hover:opacity-85" />
          </button>
        ))}
      </div>
      <Dialog open={index !== null} onOpenChange={(o) => !o && setIndex(null)}>
        <DialogContent
          className="w-auto max-w-[95vw] gap-3 border-0 bg-transparent p-0 shadow-none ring-0 sm:max-w-[95vw] [&>button]:bg-white/90 [&>button]:text-navy"
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") step(1);
            if (e.key === "ArrowLeft") step(-1);
          }}
        >
          <DialogTitle className="sr-only">{current?.caption || "Seat photo"}</DialogTitle>
          <DialogDescription className="sr-only">Photo {index !== null ? index + 1 : 0} of {photos.length}. Use the arrow keys to move between photos.</DialogDescription>
          {current && (
            <figure className="relative">
              <img src={current.url} alt={current.caption} className="max-h-[85vh] max-w-[95vw] rounded-md object-contain" />
              {photos.length > 1 && (
                <>
                  <button className={`${nav} absolute top-1/2 left-3 -translate-y-1/2`} onClick={() => step(-1)} aria-label="Previous photo">
                    <ChevronLeft className="size-6" />
                  </button>
                  <button className={`${nav} absolute top-1/2 right-3 -translate-y-1/2`} onClick={() => step(1)} aria-label="Next photo">
                    <ChevronRight className="size-6" />
                  </button>
                </>
              )}
              {current.caption && <figcaption className="mt-2 text-center text-white">{current.caption}</figcaption>}
            </figure>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

/** Built-in photos ship with a small "-sm" copy; uploaded ones are used as is. */
function thumb(url: string): string {
  return url.startsWith("/images/seats/") ? url.replace(/\.jpg$/, "-sm.jpg") : url;
}
