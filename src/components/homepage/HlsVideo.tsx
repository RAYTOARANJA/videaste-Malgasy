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

const isHlsSource = (src: string) => {
  try {
    return new URL(src, "https://hls.invalid").pathname.toLowerCase().endsWith(".m3u8");
  } catch {
    return /\.m3u8(?:$|[?#])/i.test(src);
  }
};

const isMotionArray = (src: string) => {
  try {
    return new URL(src, "https://hls.invalid").hostname.toLowerCase() === "cms-public-artifacts.motionarray.com";
  } catch {
    return false;
  }
};

const proxyUrl = (src: string) => "/api/video-proxy?url=" + encodeURIComponent(src);

const hlsConfig = {
  enableWorker: true,
  lowLatencyMode: false,
  autoStartLoad: false,
  capLevelToPlayerSize: true,
  startLevel: -1,
  maxBufferLength: 20,
  maxMaxBufferLength: 40,
  maxBufferSize: 40 * 1000 * 1000,
  backBufferLength: 30,
  abrEwmaDefaultEstimate: 500_000,
  abrBandWidthFactor: 0.8,
  abrBandWidthUpFactor: 0.7,
  manifestLoadingMaxRetry: 3,
  manifestLoadingRetryDelay: 500,
  manifestLoadingMaxRetryTimeout: 8_000,
  levelLoadingMaxRetry: 3,
  levelLoadingRetryDelay: 500,
  levelLoadingMaxRetryTimeout: 8_000,
  fragLoadingMaxRetry: 4,
  fragLoadingRetryDelay: 500,
  fragLoadingMaxRetryTimeout: 10_000,
};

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
  const [ready, setReady] = useState(false);
  const hlsSource = isHlsSource(src);
  const motionArray = isMotionArray(src);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !src) return;

    let disposed = false;
    let usingProxy = false;
    let hls: any = null;
    let mediaRecoveryAttempts = 0;
    let proxyNetworkRecoveryAttempts = 0;

    setReady(false);

    const attachNative = (url: string) => {
      video.onerror = () => {
        if (disposed || !motionArray || usingProxy) return;
        // Native HLS (for example Safari) gets the same direct-first policy.
        usingProxy = true;
        video.onerror = null;
        video.src = proxyUrl(src);
        video.load();
      };
      video.src = url;
      video.load();
      setReady(true);
    };

    const startHls = async () => {
      const module = await import("hls.js");
      const Hls = module.default;
      if (disposed) return;

      if (!Hls.isSupported()) {
        if (video.canPlayType("application/vnd.apple.mpegurl")) {
          attachNative(src);
        }
        return;
      }

      const createPlayer = (source: string, isProxy: boolean) => {
        if (disposed) return;
        const instance = new Hls(hlsConfig);
        hls = instance;
        hlsRef.current = instance;

        instance.on(Hls.Events.MANIFEST_PARSED, () => {
          if (disposed) return;
          setReady(true);
          if (active) instance.startLoad();
        });

        instance.on(Hls.Events.ERROR, (_event: unknown, data: any) => {
          if (disposed || !data.fatal) return;

          // Recover decoding/buffer errors before abandoning the current stream.
          if (data.type === Hls.ErrorTypes.MEDIA_ERROR && mediaRecoveryAttempts < 2) {
            mediaRecoveryAttempts += 1;
            instance.recoverMediaError();
            return;
          }

          // HLS.js has already exhausted its configured retries at this point.
          // Only Motion Array network/CORS failures are allowed to use our proxy.
          if (
            data.type === Hls.ErrorTypes.NETWORK_ERROR &&
            motionArray &&
            !isProxy
          ) {
            usingProxy = true;
            instance.destroy();
            if (hlsRef.current === instance) hlsRef.current = null;
            createPlayer(proxyUrl(src), true);
            return;
          }

          // Give the proxied stream one additional network restart, then stop
          // instead of creating an endless retry/fallback loop.
          if (data.type === Hls.ErrorTypes.NETWORK_ERROR && isProxy && proxyNetworkRecoveryAttempts < 1) {
            proxyNetworkRecoveryAttempts += 1;
            instance.startLoad();
            return;
          }

          instance.destroy();
          if (hlsRef.current === instance) hlsRef.current = null;
        });

        instance.loadSource(source);
        instance.attachMedia(video);
      };

      // Start with Motion Array itself. Vercel only receives video traffic
      // if the direct HLS request ultimately fails.
      createPlayer(src, false);
    };

    if (!hlsSource) {
      attachNative(src);
    } else {
      void startHls().catch(() => {
        if (!disposed && video.canPlayType("application/vnd.apple.mpegurl")) {
          attachNative(src);
        }
      });
    }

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
      crossOrigin={hlsSource ? "anonymous" : undefined}
      aria-label={title}
    />
  );
}
