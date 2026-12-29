"use client";

import React, { useEffect, useRef, useState } from "react";
import Media from "./Media";
import "./gallery-ring.css";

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
  const count = urls.length;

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

  useEffect(() => {
    if (!visible || count < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setTurn((t) => t + 1), STEP_MS);
    return () => window.clearInterval(timer);
  }, [visible, count]);

  const cardWidth = width < 600 ? width * 0.55 : Math.min(300, width * 0.3);
  const current = count ? (((direction === "right" ? -turn : turn) % count) + count) % count : 0;

  return (
    <div ref={stageRef} className="emp-ring" role="region" aria-label={label}>
      {width > 0 && urls.map((url, i) => {
        let d = (((i - current) % count) + count) % count;
        if (d > count / 2) d -= count;
        const distance = Math.abs(d);
        const angle = d * SPREAD;
        const depth = Math.cos(angle);
        const shown = distance <= 4;
        return (
          <figure
            key={i}
            className={`emp-ring__card${d === 0 ? " is-front" : ""}`}
            aria-hidden={!shown}
            style={{
              width: cardWidth,
              left: width / 2 - cardWidth / 2 + Math.sin(angle) * (width / 2 - cardWidth / 2),
              top: 75 - depth * 20,
              opacity: shown ? 1 : 0,
              zIndex: Math.round(depth * 10) + 20,
              transform: `scale(${0.75 + depth * 0.35})`,
              filter: `brightness(${0.65 + depth * 0.35})`,
            }}
          >
            {/* Seuls les cadres proches sont chargés ; seules les vidéos de devant jouent. */}
            {distance <= 5 && <Media url={url} alt={alt} autoplay={visible && distance <= 2} />}
          </figure>
        );
      })}
    </div>
  );
}
