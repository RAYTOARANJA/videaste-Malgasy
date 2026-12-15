/* eslint-disable @next/next/no-img-element */
import React from "react";

export type MediaKind = "image" | "video" | "youtube" | "vimeo" | "none";

export function detectMedia(url?: string): { kind: MediaKind; src: string } {
  if (!url) return { kind: "none", src: "" };
  const u = url.trim();
  const yt = u.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,})/i);
  if (yt) return { kind: "youtube", src: yt[1] };
  const vm = u.match(/vimeo\.com\/(?:video\/)?(\d+)/i);
  if (vm) return { kind: "vimeo", src: vm[1] };
  if (/\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(u)) return { kind: "video", src: u };
  return { kind: "image", src: u };
}

type Props = {
  url?: string;
  alt?: string;
  className?: string;
  /** vidéo en lecture automatique silencieuse en boucle (fonds, cartes) */
  autoplay?: boolean;
};

/** Affiche image, mp4, YouTube ou Vimeo à partir d'un simple lien. */
export default function Media({ url, alt = "", className = "", autoplay = true }: Props) {
  const { kind, src } = detectMedia(url);
  if (kind === "none") return <div className={`xp-media xp-media--empty ${className}`} />;

  if (kind === "image")
    return <img className={`xp-media ${className}`} src={src} alt={alt} loading="lazy" draggable={false} />;

  if (kind === "video")
    return (
      <video
        className={`xp-media ${className}`}
        src={src}
        muted
        loop
        playsInline
        autoPlay={autoplay}
        preload="metadata"
        aria-label={alt}
      />
    );

  const params = autoplay ? "autoplay=1&mute=1&loop=1&controls=0&playsinline=1" : "controls=1";
  const embed =
    kind === "youtube"
      ? `https://www.youtube-nocookie.com/embed/${src}?${params}&playlist=${src}&modestbranding=1&rel=0`
      : `https://player.vimeo.com/video/${src}?${autoplay ? "autoplay=1&muted=1&loop=1&background=1" : ""}`;

  return (
    <iframe
      className={`xp-media xp-media--embed ${className}`}
      src={embed}
      title={alt || "video"}
      allow="autoplay; fullscreen; picture-in-picture"
      loading="lazy"
    />
  );
}
