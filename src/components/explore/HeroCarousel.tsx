/* eslint-disable @next/next/no-img-element */
"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Media from "./Media";
import { SearchIcon } from "./Icons";
import type { ExploreContent } from "./types";

type Props = Pick<ExploreContent, "brand" | "hero">;

type Incoming = { idx: number; inset: string; expanded: boolean };


export default function HeroCarousel({ brand, hero }: Props) {
  const cats = hero.categories;
  const n = cats.length;
  const transitionMs = Math.max(200, Math.min(5000, Number(hero.transitionMs) || 1000));
  const cardTransitionMs = Math.max(200, Math.min(3000, Number(hero.cardTransitionMs) || 950));
  const [active, setActive] = useState(0);
  const [base, setBase] = useState(0); // fond affiché
  const [incoming, setIncoming] = useState<Incoming | null>(null);
  const [paused, setPaused] = useState(false);

  const heroRef = useRef<HTMLElement>(null);
  const cardRefs = useRef<Array<HTMLAnchorElement | null>>([]);
  const busy = useRef(false);
  const touchX = useRef<number | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const wheelLock = useRef(0);

  /** Aller à une catégorie : la carte s'agrandit et devient le fond (animation de la 2e vidéo) */
  const go = useCallback(
    (target: number) => {
      if (n < 2) return;
      const idx = ((target % n) + n) % n;
      if (idx === active || busy.current) return;
      busy.current = true;

      const heroEl = heroRef.current;
      const cardEl = cardRefs.current[idx];
      let inset = "inset(40% 40% 20% 40% round 18px)";
      if (heroEl && cardEl) {
        const h = heroEl.getBoundingClientRect();
        const c = cardEl.getBoundingClientRect();
        const t = Math.max(0, c.top - h.top);
        const l = Math.max(0, c.left - h.left);
        const r = Math.max(0, h.right - c.right);
        const b = Math.max(0, h.bottom - c.bottom);
        inset = `inset(${t}px ${r}px ${b}px ${l}px round 18px)`;
      }
      setIncoming({ idx, inset, expanded: false });
      setActive(idx);
      requestAnimationFrame(() =>
        requestAnimationFrame(() => setIncoming((v) => (v ? { ...v, expanded: true } : v)))
      );
      window.setTimeout(() => {
        setBase(idx);
        setIncoming(null);
        busy.current = false;
      }, transitionMs);
    },
    [active, n]
  );

  // Autoplay (respecte prefers-reduced-motion, pause au survol)
  useEffect(() => {
    if (!hero.autoplayMs || n < 2 || paused) return;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const step = hero.direction === "rtl" ? 1 : -1;
    const id = window.setInterval(() => {
      if (!document.hidden) go(active + step);
    }, hero.autoplayMs);
    return () => window.clearInterval(id);
  }, [active, go, hero.autoplayMs, hero.direction, n, paused]);

  // Molette / trackpad au-dessus des cartes : fait défiler le carrousel (sans boutons)
  useEffect(() => {
    const el = stageRef.current;
    if (!el || n < 2 || hero.wheelEnabled === false) return;
    const onWheel = (e: WheelEvent) => {
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (Math.abs(d) < 6) return;
      e.preventDefault();
      const now = Date.now();
      if (now - wheelLock.current < 950) return;
      wheelLock.current = now;
      go(active + (d > 0 ? 1 : -1));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [active, go, n, hero.wheelEnabled]);

  const current = cats[active];
  if (!current) return null;

  return (
    <section
      ref={heroRef}
      className="xp-hero"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      style={{ "--xp-card-transition": `${cardTransitionMs}ms` } as React.CSSProperties}
      onPointerDown={(e) => { if (hero.touchEnabled !== false) touchX.current = e.clientX; }}
      onPointerUp={(e) => {
        if (hero.touchEnabled === false || touchX.current == null) return;
        const dx = e.clientX - touchX.current;
        touchX.current = null;
        if (Math.abs(dx) > 60) go(active + (dx > 0 ? -1 : 1));
      }}
    >
      {/* FONDS */}
      <div className="xp-hero__bg">
        <Media key={`base-${base}`} url={cats[base]?.backgroundMediaUrl} alt="" className="xp-hero__bgmedia" />
      </div>
      {incoming && (
        <div
          className={`xp-hero__bg xp-hero__bg--incoming ${incoming.expanded ? "is-expanded" : ""}`}
          style={{ clipPath: incoming.expanded ? "inset(0px 0px 0px 0px round 0px)" : incoming.inset, transition: `clip-path ${transitionMs}ms cubic-bezier(0.22, 1, 0.36, 1)` }}
        >
          <Media url={cats[incoming.idx]?.backgroundMediaUrl} alt="" className="xp-hero__bgmedia" />
        </div>
      )}
      <div className="xp-hero__shade" />

      {/* FLOU PROGRESSIF haut + bas */}
      <div className="xp-pblur xp-pblur--top" aria-hidden>
        <i /><i /><i /><i /><i />
      </div>
      <div className="xp-pblur xp-pblur--bottom" aria-hidden>
        <i /><i /><i /><i /><i />
      </div>

      {/* LOGO + NOM DU SITE (haut gauche) */}
      <header className="xp-brand">
        {brand.logoUrl ? <img className="xp-brand__logo" src={brand.logoUrl} alt="" /> : null}
        <span className="xp-brand__text">
          <strong>{brand.siteName}</strong>
          <small>{brand.tagline}</small>
        </span>
      </header>

      {/* GRAND TITRE */}
      <h1 className="xp-hero__title" aria-label={brand.heroTitle || brand.siteName} style={brand.heroTitleSize ? ({"--xp-title-size": `${brand.heroTitleSize}px`} as React.CSSProperties) : undefined}>
        <span key={`t-${brand.heroTitle || brand.siteName}`}>{brand.heroTitle || brand.siteName}</span>
      </h1>

      {/* CARROUSEL AU MILIEU DU GRAND CADRE */}
      <div className="xp-carousel" role="group" aria-roledescription="carousel" aria-label="Catégories">
        <div className="xp-carousel__stage" ref={stageRef}>
          {cats.map((c, i) => {
            let rel = i - active;
            if (rel > n / 2) rel -= n;
            if (rel < -n / 2) rel += n;
            const abs = Math.abs(rel);
            const isActive = i === active;
            return (
              <Link
                key={c.id}
                href={c.href || "#"}
                ref={(el) => {
                  cardRefs.current[i] = el;
                }}
                className={`xp-card ${isActive ? "is-active" : ""}`}
                style={
                  {
                    "--rel": rel,
                    "--abs": Math.min(abs, 3),
                    zIndex: 10 - abs,
                    opacity: abs > 2 ? 0 : undefined,
                    pointerEvents: abs > 2 ? "none" : undefined,
                  } as React.CSSProperties
                }
                aria-label={c.title}
                aria-current={isActive}
                tabIndex={abs > 2 ? -1 : 0}
                onClick={(e) => {
                  if (hero.clickEnabled === false) {
                    e.preventDefault();
                    return;
                  }
                  if (!isActive) {
                    e.preventDefault();
                    go(i);
                  }
                }}
              >
                <Media url={c.cardMediaUrl} alt={c.title} className="xp-card__media" />
                <span className="xp-card__label">
                  {c.subtitle && <small>{c.subtitle}</small>}
                  <b>{c.title}</b>
                </span>
              </Link>
            );
          })}
        </div>

        <div className="xp-carousel__meta" aria-live="polite">
          <div className="xp-carousel__name" key={current.id}>
            <span>{current.title}</span>
          </div>
        </div>
      </div>

      {/* TEXTES BAS GAUCHE */}
      <div className="xp-hero__intro">
        <h2>{hero.heading}</h2>
        <p>{hero.text}</p>
        {hero.presentation ? <p className="xp-hero__presentation">{hero.presentation}</p> : null}
        <span className="xp-hero__since">{hero.since}</span>
      </div>

      {/* Nouvelle barre de recherche Explorer — verre sombre */}
      <form className="xp-searchbar" action={hero.search.action} method="get" role="search">
        <span className="xp-searchbar__icon" aria-hidden="true"><SearchIcon /></span>
        <input type="search" name={hero.search.param} placeholder={hero.search.placeholder} aria-label={hero.search.placeholder} autoComplete="off" />
        <button type="submit" aria-label={hero.search.buttonLabel || "Rechercher"}>
          <span>Rechercher</span>
          <SearchIcon />
        </button>
      </form>

      {/* CADRES EN VERRE */}
      <aside className="xp-stats">
        {hero.stats.slice(1).map((s, i) => (
          <div className={`xp-glass ${i === hero.stats.length - 1 ? "xp-glass--text" : ""}`} key={i}>
            <b>{s.value}</b>
            <span>{s.label}</span>
          </div>
        ))}
      </aside>
    </section>
  );
}
