"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from "react";
import HlsVideo from "@/components/homepage/HlsVideo";
import { mediaFromUrl } from "@/lib/media";

type Props = {
  url?: string | null;
  poster?: string | null;
  title: string;
  /** Lit les intégrations YouTube/Vimeo même sans survol (cadre de la catégorie). */
  always?: boolean;
  /** Survol ou focus de la carte parente (YouTube/Vimeo). */
  active?: boolean;
};

export default function CategoryMedia({ url, poster, title, always = false, active = false }: Props) {
  const ref = useRef<HTMLSpanElement>(null);
  const [inView, setInView] = useState(false);
  const [still, setStill] = useState(true);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setStill(query.matches);
    update();
    query.addEventListener("change", update);
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.45 });
    if (ref.current) observer.observe(ref.current);
    return () => {
      query.removeEventListener("change", update);
      observer.disconnect();
    };
  }, []);

  const raw = (url ?? "").trim();
  const isStream = /^https:\/\/.+\.(m3u8|mov|ogg)(?:$|[?#])/i.test(raw);
  const media = isStream ? ({ type: "video", src: raw } as const) : mediaFromUrl(raw);
  const play = inView && !still;
  const image = media.type === "image" ? media.src : poster;

  return (
    <span className="emc-media" ref={ref}>
      {image ? <img src={image} alt="" loading="lazy" decoding="async" draggable={false} /> : null}
      {media.type === "video" && play ? (
        isStream ? (
          <HlsVideo src={media.src} title={title} active={play} autoPlay muted loop playsInline preload="metadata" poster={poster ?? undefined} />
        ) : (
          <video src={media.src} poster={poster ?? undefined} autoPlay muted loop playsInline aria-label={title} />
        )
      ) : null}
      {media.type === "video" && !play && !image && !isStream ? <video src={`${media.src}#t=0.1`} muted playsInline preload="metadata" /> : null}
      {media.type === "embed" && play && (always || active || !image) ? (
        <iframe src={media.src} title={title} allow="autoplay; encrypted-media; picture-in-picture" tabIndex={-1} />
      ) : null}
    </span>
  );
}
