"use client";
/* eslint-disable @next/next/no-img-element */
import React, { useEffect, useRef, useState } from "react";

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
  autoplay?: boolean;
};

/** Les médias animés ne sont activés qu'à proximité de la zone visible. */
export default function Media({ url, alt = "", className = "", autoplay = true }: Props) {
  const { kind, src } = detectMedia(url);
  const mediaRef = useRef<HTMLElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [near, setNear] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [motionAllowed, setMotionAllowed] = useState(true);

  useEffect(() => {
    setMotionAllowed(
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
      !(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData
    );
  }, []);

  useEffect(() => {
    if (kind === "none" || kind === "image") return;
    const node = mediaRef.current;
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
  }, [kind, src]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !loaded) return;
    if (autoplay && near && motionAllowed) {
      void video.play().catch(() => undefined);
    } else {
      video.pause();
    }
  }, [autoplay, near, loaded, motionAllowed]);

  if (kind === "none") return <div className={`xp-media xp-media--empty ${className}`} />;

  if (kind === "image")
    return <img className={`xp-media ${className}`} src={src} alt={alt} loading={className.includes("xp-hero__bgmedia") ? "eager" : "lazy"} fetchPriority={className.includes("xp-hero__bgmedia") ? "high" : "auto"} decoding="async" draggable={false} />;

  if (kind === "video")
    return (
      <video
        ref={(node) => { mediaRef.current = node; videoRef.current = node; }}
        className={`xp-media ${className}`}
        src={loaded ? src : undefined}
        muted
        loop
        playsInline
        autoPlay={false}
        preload={loaded ? "metadata" : "none"}
        aria-label={alt}
      />
    );

  const params = autoplay && motionAllowed ? "autoplay=1&mute=1&loop=1&controls=0&playsinline=1" : "controls=1";
  const embed =
    kind === "youtube"
      ? `https://www.youtube-nocookie.com/embed/${src}?${params}&playlist=${src}&modestbranding=1&rel=0`
      : `https://player.vimeo.com/video/${src}?${autoplay && motionAllowed ? "autoplay=1&muted=1&loop=1&background=1" : ""}`;

  return (
    <iframe
      ref={(node) => { mediaRef.current = node; }}
      className={`xp-media xp-media--embed ${className}`}
      src={near ? embed : "about:blank"}
      title={alt || "video"}
      allow="autoplay; fullscreen; picture-in-picture"
      loading="lazy"
    />
  );
}
