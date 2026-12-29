"use client";

import React, { useEffect, useRef, useState } from "react";
import Media from "./Media";
import "./services-showcase.css";

type Item = { id?: string; imageUrl?: string; videoUrl?: string };

const CYCLE_MS = 2600;  // durée totale d'un tour de carte
const PAUSE_MS = 800;   // temps de retour avant la carte suivante

export default function ServicesShowcase({ title, items }: { title: string; items: Item[] }) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [active, setActive] = useState<{ index: number; x: number; y: number } | null>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || !items.length) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let next = 0;
    let interval: number | undefined;
    let timeout: number | undefined;

    const show = () => {
      const cards = section.querySelectorAll<HTMLElement>(".xp-service");
      if (!cards.length) return;
      const index = next++ % cards.length;
      const card = cards[index];
      // offset* ignore les transformations : la position d'origine reste exacte.
      setActive({
        index,
        x: section.clientWidth / 2 - card.offsetLeft - card.offsetWidth / 2,
        y: section.clientHeight / 2 - card.offsetTop - card.offsetHeight / 2,
      });
    };
    const stop = () => {
      window.clearInterval(interval);
      window.clearTimeout(timeout);
      interval = undefined;
      setActive(null);
    };
    const start = () => {
      if (interval !== undefined) return;
      timeout = window.setTimeout(show, PAUSE_MS);
      interval = window.setInterval(() => {
        setActive(null);
        timeout = window.setTimeout(show, PAUSE_MS);
      }, CYCLE_MS);
    };

    // L'animation tourne seulement quand le cadre est visible.
    const observer = new IntersectionObserver(
      ([entry]) => (entry.isIntersecting ? start() : stop()),
      { threshold: 0.3 }
    );
    observer.observe(section);
    window.addEventListener("resize", stop);
    window.addEventListener("resize", start);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", stop);
      window.removeEventListener("resize", start);
      stop();
    };
  }, [items.length]);

  return (
    <section
      ref={sectionRef}
      className={`xp-panel xp-services${active ? " is-showcasing" : ""}`}
      data-section="services"
    >
      <h2 className="xp-h2 xp-services__title">{title}</h2>
      <div className="xp-services__grid">
        {items.map((s, i) => {
          const on = active?.index === i;
          return (
            <div
              className={`xp-service${on ? " is-active" : ""}`}
              key={s.id || i}
              style={on ? { transform: `translate(${active.x}px, ${active.y}px) scale(1.14)` } : undefined}
            >
              <Media url={s.videoUrl || s.imageUrl} alt="" className="xp-service__media" />
            </div>
          );
        })}
      </div>
    </section>
  );
}
