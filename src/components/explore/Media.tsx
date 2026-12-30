"use client";
/* eslint-disable @next/next/no-img-element */
import React, { useEffect, useRef, useState } from "react";
import Hls from "hls.js";
import { mediaFromUrl, videoEmbedUrl } from "@/lib/media";

export type MediaKind = "image" | "video" | "hls" | "youtube" | "vimeo" | "none";

export function detectMedia(url?: string): { kind: MediaKind; src: string } {
  if (!url) return { kind: "none", src: "" };
  const value = url.trim();
  const media = mediaFromUrl(value);
  if (media.type === "none") return { kind: "none", src: "" };
  if (media.type === "embed") {
    const host = new URL(value).hostname.toLowerCase();
    return { kind: host.includes("vimeo.com") ? "vimeo" : "youtube", src: value };
  }
  if (media.type === "video") {
    return { kind: /\\.m3u8(?:[?#]|$)/i.test(value) ? "hls" : "video", src: value };
  }
  return { kind: "image", src: media.src };
}
type Props = {
  url?: string;
  alt?: string;
  className?: string;
  autoplay?: boolean;
};

/** Les médias animés sont chargés à proximité de la zone visible. HLS prend en charge les aperçus Motion Array (.m3u8). */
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

  // Les navigateurs Safari lisent HLS nativement ; les autres utilisent hls.js.
  useEffect(() => {
    const video = videoRef.current;
    if (kind !== "hls" || !loaded || !video) return;

    if (Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: false,
        capLevelToPlayerSize: true,
        maxBufferLength: 15,
        maxMaxBufferLength: 30,
        backBufferLength: 20,
        manifestLoadingMaxRetry: 3,
        levelLoadingMaxRetry: 3,
        fragLoadingMaxRetry: 4,
      });
      hls.loadSource(src);
      hls.attachMedia(video);
      return () => {
        hls.destroy();
        video.pause();
        video.removeAttribute("src");
        video.load();
      };
    }

    if (video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = src;
      video.load();
      return () => {
        video.pause();
        video.removeAttribute("src");
        video.load();
      };
    }
  }, [kind, src, loaded]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !loaded) return;

    const shouldPlay = autoplay && near && motionAllowed;
    const play = () => {
      if (shouldPlay) void video.play().catch(() => undefined);
    };
    const pause = () => video.pause();

    if (shouldPlay) {
      play();
      video.addEventListener("canplay", play);
    } else {
      pause();
    }
    return () => video.removeEventListener("canplay", play);
  }, [autoplay, near, loaded, motionAllowed, kind, src]);

  if (kind === "none") return <div className={`xp-media xp-media--empty ${className}`} />;

  if (kind === "image")
    return <img className={`xp-media ${className}`} src={src} alt={alt} loading={className.includes("xp-hero__bgmedia") ? "eager" : "lazy"} fetchPriority={className.includes("xp-hero__bgmedia") ? "high" : "auto"} decoding="async" draggable={false} />;

  if (kind === "video" || kind === "hls")
    return (
      <video
        ref={(node) => { mediaRef.current = node; videoRef.current = node; }}
        className={`xp-media ${className}`}
        src={kind === "video" && loaded ? src : undefined}
        muted
        loop
        playsInline
        autoPlay={false}
        preload={loaded ? "metadata" : "none"}
        aria-label={alt}
      />
    );

  const embed = videoEmbedUrl(src, {
    autoplay: autoplay && motionAllowed,
    muted: true,
    loop: true,
    background: autoplay && motionAllowed,
    controls: !autoplay || !motionAllowed,
  }) || src;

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
