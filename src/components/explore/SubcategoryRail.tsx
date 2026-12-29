"use client";

import React, { useEffect, useRef, useState } from "react";
import Media from "./Media";
import "./subcategory-rail.css";

type Item = { id: string; title: string; mediaUrl?: string; href?: string };

// Vitesse du défilement en pixels par seconde. Plus petit = plus lent.
const SPEED_PX_PER_SECOND = 110;

function Frame({ item, hidden }: { item: Item; hidden?: boolean }) {
  const ref = useRef<HTMLAnchorElement | null>(null);
  const [ratio, setRatio] = useState(1);

  // Le cadre prend le vrai format de l'image ou de la vidéo : rien n'est coupé.
  const adapt = (node: EventTarget | null) => {
    if (node instanceof HTMLImageElement && node.naturalWidth && node.naturalHeight) {
      setRatio(node.naturalWidth / node.naturalHeight);
    } else if (node instanceof HTMLVideoElement && node.videoWidth && node.videoHeight) {
      setRatio(node.videoWidth / node.videoHeight);
    }
  };

  // Cas d'une image déjà chargée avant le démarrage de la page.
  useEffect(() => {
    const img = ref.current?.querySelector("img");
    if (img?.complete) adapt(img);
  }, [item.mediaUrl]);

  return (
    <a
      ref={ref}
      href={item.href && item.href.startsWith("/") ? item.href : "/explore"}
      className="xp-frame xp-frame--link"
      style={{ aspectRatio: String(ratio) }}
      tabIndex={hidden ? -1 : undefined}
      aria-label={`Ouvrir la sous-catégorie ${item.title}`}
      onLoadCapture={(e) => adapt(e.target)}
      onLoadedMetadataCapture={(e) => adapt(e.target)}
    >
      <Media url={item.mediaUrl} alt={item.title} />
      <span className="xp-frame__title">{item.title}</span>
    </a>
  );
}

export default function SubcategoryRail({ items, direction = "right", label }: {
  items: Item[];
  direction?: "left" | "right";
  label?: string;
}) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const groupRef = useRef<HTMLDivElement | null>(null);
  const held = useRef(false);
  const timer = useRef<number | undefined>(undefined);

  const hold = () => {
    window.clearTimeout(timer.current);
    held.current = true;
  };
  const release = (delay = 0) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => { held.current = false; }, delay);
  };

  useEffect(() => {
    const root = rootRef.current;
    const track = trackRef.current;
    const group = groupRef.current;
    if (!root || !track || !group) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      root.style.overflowX = "auto";
      return;
    }

    let frame = 0;
    let last = 0;
    let offset = 0;
    let visible = false;
    const step = (now: number) => {
      const elapsed = last ? Math.min(now - last, 100) / 1000 : 0;
      last = now;
      const width = group.offsetWidth;
      if (width) {
        if (!held.current) offset = (offset + elapsed * SPEED_PX_PER_SECOND) % width;
        const x = direction === "right" ? offset - width : -offset;
        track.style.transform = `translate3d(${x}px, 0, 0)`;
      }
      if (visible) frame = requestAnimationFrame(step);
    };
    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      visible = entry.isIntersecting;
      last = 0;
      if (visible) frame = requestAnimationFrame(step);
    });
    observer.observe(root);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.clearTimeout(timer.current);
    };
  }, [direction, items.length]);

  return (
    <div
      ref={rootRef}
      className="xp-marquee emp-subs"
      role="region"
      aria-label={label}
      onMouseEnter={hold}
      onMouseLeave={() => release()}
      onPointerDown={hold}
      onPointerUp={() => release(2200)}
      onPointerCancel={() => release(600)}
      onFocus={hold}
      onBlur={() => release()}
    >
      <div ref={trackRef} className="emp-subs__track">
        <div ref={groupRef} className="xp-marquee__group">
          {items.map((item) => <Frame key={item.id} item={item} />)}
        </div>
        <div className="xp-marquee__group" aria-hidden>
          {items.map((item) => <Frame key={item.id} item={item} hidden />)}
        </div>
      </div>
    </div>
  );
}
