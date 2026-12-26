"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { detectMediaKind } from "./homeTypes";
import HlsVideo from "./HlsVideo";

export type HomeMediaVariant = "background" | "card" | "logo";

export interface HomeMediaSlotProps {
  slotId: string;
  variant: HomeMediaVariant;
  url?: string;
  alt?: string;
  renderEmbed?: (url: string, slotId: string) => ReactNode;
  children?: ReactNode;
}

function embedUrl(raw: string): string {
  try {
    const url = new URL(raw);
    const host = url.hostname.replace(/^www\./, "").toLowerCase();
    if (host === "youtu.be") {
      const id = url.pathname.split("/").filter(Boolean)[0];
      return id ? \`https://www.youtube-nocookie.com/embed/\${id}?autoplay=1&mute=1&loop=1&playlist=\${id}&controls=0&rel=0&playsinline=1\` : "";
    }
    if (host.endsWith("youtube.com") || host.endsWith("youtube-nocookie.com")) {
      const id = url.searchParams.get("v") || url.pathname.split("/").filter(Boolean).pop();
      return id ? \`https://www.youtube-nocookie.com/embed/\${id}?autoplay=1&mute=1&loop=1&playlist=\${id}&controls=0&rel=0&playsinline=1\` : "";
    }
    if (host === "vimeo.com" || host.endsWith(".vimeo.com")) {
      const id = url.pathname.split("/").filter(Boolean).pop();
      return id && /^\d+$/.test(id) ? \`https://player.vimeo.com/video/\${id}?autoplay=1&muted=1&loop=1&background=1&title=0&byline=0&portrait=0\` : "";
    }
  } catch { return ""; }
  return "";
}

/** Charge les médias de cartes à l'approche de l'écran et suspend les vidéos hors champ. */
export function HomeMediaSlot({ slotId, variant, url, alt = "", renderEmbed, children }: HomeMediaSlotProps) {
  const kind = detectMediaKind(url);
  const cleanUrl = url ? url.trim() : "";
  const isHls = /\.m3u8(?:$|[?#])/i.test(cleanUrl);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [near, setNear] = useState(variant !== "card");
  const [loaded, setLoaded] = useState(variant !== "card");

  useEffect(() => {
    if (variant !== "card" || (kind !== "video" && kind !== "embed")) return;
    const node = containerRef.current;
    if (!node) return;
    if (!("IntersectionObserver" in window)) {
      setNear(true);
      setLoaded(true);
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      const visible = Boolean(entries[0]?.isIntersecting);
      setNear(visible);
      if (visible) setLoaded(true);
    }, { rootMargin: "180px 0px", threshold: 0.01 });
    observer.observe(node);
    return () => observer.disconnect();
  }, [variant, kind, cleanUrl]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !loaded || isHls) return;
    if (near && !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
        !(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) {
      void video.play().catch(() => undefined);
    } else {
      video.pause();
    }
  }, [near, loaded, isHls]);

  let content: ReactNode = null;
  let showFallback = false;

  if (kind === "image") {
    content = (
      // eslint-disable-next-line @next/next/no-img-element
      <img className="emh-media__el" src={cleanUrl} alt={alt} decoding="async" loading={variant === "background" ? "eager" : "lazy"} fetchPriority={variant === "background" ? "high" : "auto"} />
    );
  } else if (kind === "video" && isHls) {
    content = <HlsVideo src={loaded ? cleanUrl : ""} className="emh-media__el" active={near && loaded} autoPlay muted loop playsInline preload={loaded ? "metadata" : "none"} />;
  } else if (kind === "video") {
    content = (
      <video
        ref={videoRef}
        className="emh-media__el"
        src={loaded ? cleanUrl : undefined}
        muted
        loop
        playsInline
        autoPlay={false}
        preload={loaded ? "metadata" : "none"}
        aria-hidden="true"
        tabIndex={-1}
      />
    );
  } else if (kind === "embed") {
    const src = embedUrl(cleanUrl);
    if (src) {
      content = <iframe src={near ? src : "about:blank"} title={\`Média \${slotId}\`} allow="autoplay; fullscreen; picture-in-picture" loading="lazy" />;
    } else if (renderEmbed && near) {
      content = renderEmbed(cleanUrl, slotId);
    } else if (renderEmbed) {
      content = <div className="emh-media__el" aria-hidden="true" />;
    } else {
      showFallback = true;
    }
  } else {
    showFallback = true;
  }

  return (
    <div
      ref={containerRef}
      className={\`emh-media emh-media--\${variant}\`}
      data-home-media={slotId}
      data-media-kind={kind}
      data-media-url={cleanUrl || undefined}
    >
      {showFallback ? children : null}
      {content}
    </div>
  );
}
