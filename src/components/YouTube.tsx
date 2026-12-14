/** `vertical` is for YouTube Shorts, which are 9:16 instead of 16:9. */
export function YouTube({ id, title, vertical }: { id: string; title: string; vertical?: boolean }) {
  return (
    <div className={`relative w-full overflow-hidden rounded-lg bg-black shadow ${vertical ? "mx-auto aspect-[9/16] max-w-xs" : "aspect-video"}`}>
      <iframe
        className="absolute inset-0 h-full w-full"
        src={`https://www.youtube-nocookie.com/embed/${id}?rel=0`}
        title={title}
        loading="lazy"
        allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; web-share"
        referrerPolicy="strict-origin-when-cross-origin"
        allowFullScreen
      />
    </div>
  );
}
