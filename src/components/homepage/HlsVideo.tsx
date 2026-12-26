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
  const [ready, setReady] = useState(false);
  const hlsSource = isHlsSource(src);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !src) return;
    let disposed = false;
    let hls: { destroy: () => void; startLoad: () => void; recoverMediaError: () => void; on: (event: string, callback: (_event: unknown, data: { fatal?: boolean; type?: string }) => void) => void } | null = null;
    setReady(false);

    const start = async () => {
      if (!hlsSource) {
        video.src = src;
        setReady(true);
        return;
      }
      try {
        const module = await import("hls.js");
        const Hls = module.default;
        if (disposed) return;
        if (Hls.isSupported()) {
          const instance = new Hls({ enableWorker: true, lowLatencyMode: false });
          hls = instance;
          instance.on(Hls.Events.MANIFEST_PARSED, () => {
            if (!disposed) setReady(true);
          });
          instance.on(Hls.Events.ERROR, (_event, data) => {
            if (!data.fatal) return;
            if (data.type === Hls.ErrorTypes.NETWORK_ERROR) instance.startLoad();
            else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) instance.recoverMediaError();
            else instance.destroy();
          });
          instance.loadSource(src);
          instance.attachMedia(video);
        } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
          video.src = src;
          setReady(true);
        }
      } catch {
        if (!disposed && video.canPlayType("application/vnd.apple.mpegurl")) {
          video.src = src;
          setReady(true);
        }
      }
    };

    void start();
    return () => {
      disposed = true;
      hls?.destroy();
      video.pause();
      video.removeAttribute("src");
      video.load();
    };
  }, [src, hlsSource]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !ready) return;
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (active && (controls || autoPlay) && !saveData && (!reducedMotion || controls)) {
      void video.play().catch(() => undefined);
    } else if (!active || (!controls && !autoPlay)) {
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
