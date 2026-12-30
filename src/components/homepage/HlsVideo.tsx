"use client";

import { useEffect, useRef, useState } from "react";

type Props = {
  src: string;
  className?: string;
  active?: boolean;
  controls?: boolean;
  autoPlay?: boolean;
  muted?: boolean;
  loop?: boolean;
  playsInline?: boolean;
  poster?: string;
  preload?: "none" | "metadata" | "auto";
  title?: string;
};

const isHlsSource = (src: string) => /\\.m3u8(?:$|[?#])/i.test(src);
const isMotionArray = (src: string) => {
  try { return new URL(src, window.location.origin).hostname.toLowerCase() === "cms-public-artifacts.motionarray.com"; }
  catch { return false; }
};
const proxyUrl = (src: string) => "/api/video-proxy?url=" + encodeURIComponent(src);

export default function HlsVideo({
  src,
  className,
  active = true,
  controls = false,
  autoPlay = false,
  muted = true,
  loop = false,
  playsInline = true,
  poster,
  preload = "metadata",
  title,
}: Props) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hlsRef = useRef<any>(null);
  const directFailedRef = useRef(false);
  const [ready, setReady] = useState(false);
  const hlsSource = isHlsSource(src);
  const motionArray = isMotionArray(src);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !src) return;
    let disposed = false;
    let usingProxy = false;
    let hls: any = null;
    directFailedRef.current = false;
    setReady(false);

    const attachNative = (url: string) => {
      video.onerror = () => {
        if (!disposed && motionArray && !usingProxy) {
          usingProxy = true;
          directFailedRef.current = true;
          video.onerror = null;
          video.src = proxyUrl(src);
          video.load();
        }
      };
      video.src = url;
      setReady(true);
    };

    const start = async () => {
      if (!hlsSource) {
        attachNative(src);
        return;
      }
      try {
        const module = await import("hls.js");
        const Hls = module.default;
        if (disposed) return;
        if (Hls.isSupported()) {
          const instance = new Hls({
            enableWorker: true,
            lowLatencyMode: false,
            autoStartLoad: false,
            capLevelToPlayerSize: true,
            maxBufferLength: 15,
            maxMaxBufferLength: 30,
            backBufferLength: 20,
            manifestLoadingMaxRetry: 2,
            levelLoadingMaxRetry: 2,
            fragLoadingMaxRetry: 3,
          });
          hls = instance;
          hlsRef.current = instance;
          instance.on(Hls.Events.MANIFEST_PARSED, () => {
            if (!disposed) {
              setReady(true);
              if (active) instance.startLoad();
            }
          });
          instance.on(Hls.Events.ERROR, (_event: unknown, data: any) => {
            if (!data.fatal || disposed) return;
            // Try Motion Array CDN directly first. Only route through Vercel
            // after a real fatal direct-playback failure (typically CORS).
            if (motionArray && !usingProxy) {
              usingProxy = true;
              directFailedRef.current = true;
              instance.destroy();
              hlsRef.current = null;
              const fallback = new Hls({
                enableWorker: true,
                lowLatencyMode: false,
                autoStartLoad: false,
                capLevelToPlayerSize: true,
                maxBufferLength: 15,
                maxMaxBufferLength: 30,
                backBufferLength: 20,
              });
              hls = fallback;
              hlsRef.current = fallback;
              fallback.on(Hls.Events.MANIFEST_PARSED, () => {
                if (!disposed) {
                  setReady(true);
                  if (active) fallback.startLoad();
                }
              });
              fallback.on(Hls.Events.ERROR, (_e: unknown, d: any) => {
                if (d.fatal && !disposed) fallback.destroy();
              });
              fallback.loadSource(proxyUrl(src));
              fallback.attachMedia(video);
              return;
            }
            if (data.type === Hls.ErrorTypes.NETWORK_ERROR) instance.startLoad();
            else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) instance.recoverMediaError();
            else instance.destroy();
          });
          // Direct CDN first: video segments are delivered by Motion Array,
          // not by our Vercel bandwidth, whenever their CORS policy permits it.
          instance.loadSource(src);
          instance.attachMedia(video);
        } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
          attachNative(src);
        }
      } catch {
        if (!disposed && video.canPlayType("application/vnd.apple.mpegurl")) attachNative(src);
      }
    };

    void start();
    return () => {
      disposed = true;
      hls?.destroy();
      hlsRef.current = null;
      video.onerror = null;
      video.pause();
      video.removeAttribute("src");
      video.load();
    };
  }, [src, hlsSource, motionArray]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !ready) return;
    if (!active) {
      hlsRef.current?.stopLoad?.();
      video.pause();
      return;
    }
    hlsRef.current?.startLoad?.();
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (autoPlay && !saveData && (!reducedMotion || controls)) {
      void video.play().catch(() => undefined);
    } else if (!autoPlay) {
      video.pause();
    }
  }, [active, ready, controls, autoPlay]);

  return (
    <video
      ref={videoRef}
      className={className}
      controls={controls}
      autoPlay={false}
      muted={muted}
      loop={loop}
      playsInline={playsInline}
      poster={poster}
      preload={preload}
      aria-label={title}
    />
  );
}
