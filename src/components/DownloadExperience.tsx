"use client";

import {useEffect} from "react";
import {Unbounded} from "next/font/google";
import DownloadFX from "./download/DownloadFX";

const unbounded = Unbounded({subsets: ["latin"], weight: ["800"], display: "swap"});

type Props = {
  token?: string;
  linkId?: string;
  preview?: boolean;
  previewBackgroundType?: string;
  previewBackgroundUrl?: string;
};

function safeHttpUrl(value: string) {
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
  } catch {
    return "";
  }
}

export default function DownloadExperience({
  preview = false,
  previewBackgroundType = "color",
  previewBackgroundUrl = ""
}: Props) {
  useEffect(() => {
    let backgroundElement: HTMLElement | null = null;
    let cancelled = false;

    const applyBackground = (type: string, rawUrl: string) => {
      const root = document.querySelector<HTMLElement>(".dl-root");
      const canvas = root?.querySelector<HTMLCanvasElement>(".dl-canvas");
      if (!root || !canvas) return;

      backgroundElement?.remove();
      backgroundElement = null;
      root.style.backgroundColor = "#000";
      root.style.backgroundImage = "";
      root.style.backgroundPosition = "center";
      root.style.backgroundSize = "cover";
      canvas.style.mixBlendMode = "screen";
      canvas.style.zIndex = "1";
      const hit = root.querySelector<HTMLElement>(".dl-hit");
      if (hit) hit.style.zIndex = "2";

      const url = safeHttpUrl(rawUrl);
      if (!url || type === "color") return;

      if (type === "image") {
        root.style.backgroundImage = 'url("' + url.replace(/"/g, "%22") + '")';
        return;
      }

      if (type === "video" || type === "mp4") {
        const video = document.createElement("video");
        video.src = url;
        video.autoplay = true;
        video.loop = true;
        video.muted = true;
        video.playsInline = true;
        video.setAttribute("aria-hidden", "true");
        Object.assign(video.style, {
          position: "absolute", inset: "0", width: "100%", height: "100%",
          objectFit: "cover", zIndex: "0", pointerEvents: "none"
        });
        root.insertBefore(video, canvas);
        backgroundElement = video;
        void video.play().catch(() => {});
        return;
      }

      let embedUrl = "";
      if (type === "youtube") {
        const match = url.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/);
        if (match) embedUrl = "https://www.youtube.com/embed/" + match[1] + "?autoplay=1&mute=1&controls=0&loop=1&playlist=" + match[1] + "&modestbranding=1&playsinline=1";
      } else if (type === "vimeo") {
        const match = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
        if (match) embedUrl = "https://player.vimeo.com/video/" + match[1] + "?background=1&autoplay=1&loop=1&muted=1";
      }

      if (embedUrl) {
        const frame = document.createElement("iframe");
        frame.src = embedUrl;
        frame.allow = "autoplay; fullscreen";
        frame.title = "Arrière-plan vidéo";
        Object.assign(frame.style, {
          position: "absolute", inset: "0", width: "100%", height: "100%",
          border: "0", zIndex: "0", pointerEvents: "none"
        });
        root.insertBefore(frame, canvas);
        backgroundElement = frame;
      }
    };

    if (preview) {
      applyBackground(previewBackgroundType, previewBackgroundUrl);
    } else {
      void fetch("/api/download-settings", {cache: "no-store"})
        .then(async response => {
          if (!response.ok) throw new Error("settings");
          return response.json();
        })
        .then(settings => {
          if (!cancelled) applyBackground(settings.backgroundType || "color", settings.backgroundUrl || "");
        })
        .catch(() => {
          if (!cancelled) applyBackground("color", "");
        });
    }

    // Délégation au document : le lien de secours reste fonctionnel si WebGL échoue.
    const onFallbackClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element) || !target.closest(".dl-fallback")) return;
      event.preventDefault();
      if (!preview) window.dispatchEvent(new Event("download:verification-start"));
    };
    document.addEventListener("click", onFallbackClick, true);

    return () => {
      cancelled = true;
      document.removeEventListener("click", onFallbackClick, true);
      backgroundElement?.remove();
    };
  }, [preview, previewBackgroundType, previewBackgroundUrl]);

  const startVerification = () => {
    if (!preview) window.dispatchEvent(new Event("download:verification-start"));
  };

  return (
    <DownloadFX
      downloadUrl="#"
      label="Télécharger"
      mode="click"
      redirectDelayMs={700}
      openInNewTab={false}
      fontFamily={unbounded.style.fontFamily}
      background="#000"
      onRedirect={startVerification}
    />
  );
}
