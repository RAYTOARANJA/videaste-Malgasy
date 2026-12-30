"use client";

import React, { useEffect, useRef, useState } from "react";
import Media, { detectMedia } from "./Media";
import "./gallery-ring.css";

/** Image de la ronde : jamais de texte alternatif visible ni d'icône cassée. */
function RingImage({ src, onReady, onFail }: { src: string; onReady: () => void; onFail: () => void }) {
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);

  // Réseau mobile instable : on réessaie deux fois avant d'abandonner.
  useEffect(() => {
    if (!error) return;
    if (attempt >= 2) {
      onFail();
      return;
    }
    const timer = window.setTimeout(() => {
      setError(false);
      setAttempt((a) => a + 1);
    }, 1500 * (attempt + 1));
    return () => window.clearTimeout(timer);
  }, [error, attempt, onFail]);

  if (error) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      key={attempt}
      className={`xp-media emp-ring__img${loaded ? " is-loaded" : ""}`}
      src={src}
      alt=""
      decoding="async"
      draggable={false}
      onLoad={() => {
        setLoaded(true);
        onReady();
      }}
      onError={() => setError(true)}
    />
  );
}

type Props = {
  urls: string[];
  alt?: string;
  label?: string;
  direction?: "left" | "right";
};

const STEP_MS = 1800; // temps entre deux positions de la ronde
const SPREAD = (Math.PI * 2) / 9; // angle entre deux cadres

export default function GalleryRing({ urls, alt = "", label, direction = "left" }: Props) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(0);
  const [turn, setTurn] = useState(0);
  const [visible, setVisible] = useState(false);
  const [ready, setReady] = useState<string[]>([]);
  const [failed, setFailed] = useState<string[]>([]);
  const list = urls.filter((url) => !failed.includes(url));
  const count = list.length;

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const measure = () => setWidth(stage.clientWidth);
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(stage);
    const view = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.2 });
    view.observe(stage);
    return () => {
      resize.disconnect();
      view.disconnect();
    };
  }, []);

  const current = count ? (((direction === "right" ? -turn : turn) % count) + count) % count : 0;
  const nextUrl = count ? list[(current + (direction === "right" ? -1 : 1) + count) % count] : "";
  // La ronde n'avance que si l'image suivante est arrivée.
  const nextReady = ready.includes(nextUrl) || detectMedia(nextUrl).kind !== "image";

  useEffect(() => {
    if (!visible || count < 2 || !nextReady) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setTimeout(() => setTurn((t) => t + 1), STEP_MS);
    return () => window.clearTimeout(timer);
  }, [visible, count, turn, nextReady]);

  // Téléphone, tablette, ordinateur (ordinateur inchangé).
  const phone = width < 600;
  const tablet = !phone && width < 1024;
  const cardWidth = phone ? width * 0.64 : tablet ? width * 0.42 : Math.min(300, width * 0.3);
  const cardHeight = phone || tablet ? Math.round(cardWidth * 0.75) : 190;
  const stageHeight = phone || tablet ? Math.round(cardHeight * 1.1) + 90 : 340;

  return (
    <div ref={stageRef} className="emp-ring" role="region" aria-label={label || alt} style={{ height: stageHeight }}>
      {width > 0 && list.map((url, i) => {
        let d = (((i - current) % count) + count) % count;
        if (d > count / 2) d -= count;
        const distance = Math.abs(d);
        const angle = d * SPREAD;
        const depth = Math.cos(angle);
        const shown = distance <= 4;
        return (
          <figure
            key={url + i}
            className={`emp-ring__card${d === 0 ? " is-front" : ""}`}
            aria-hidden={!shown}
            style={{
              width: cardWidth,
              height: cardHeight,
              left: width / 2 - cardWidth / 2 + Math.sin(angle) * (width / 2 - cardWidth / 2),
              top: 75 - depth * 20,
              opacity: shown ? 1 : 0,
              zIndex: Math.round(depth * 10) + 20,
              transform: `scale(${0.75 + depth * 0.35})`,
              filter: `brightness(${0.65 + depth * 0.35})`,
            }}
          >
            {/* Seuls les cadres proches sont chargés ; seules les vidéos de devant jouent. */}
            {distance <= 5 &&
              (detectMedia(url).kind === "image" ? (
                <RingImage
                  src={detectMedia(url).src}
                  onReady={() => setReady((r) => (r.includes(url) ? r : [...r, url]))}
                  onFail={() => setFailed((f) => (f.includes(url) ? f : [...f, url]))}
                />
              ) : (
                <Media url={url} alt="" autoplay={visible && distance <= 2} />
              ))}
          </figure>
        );
      })}
    </div>
  );
}
