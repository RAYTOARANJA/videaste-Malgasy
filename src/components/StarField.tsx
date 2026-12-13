"use client";

import { useEffect, useRef } from "react";

type Ctx = CanvasRenderingContext2D;

const LOOP = 1170; // boucle du GIF (ms)
const SLOW = LOOP * 3; // boucle lente des lueurs
const TAU = Math.PI * 2;

function makeRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

function mix(c: number[], w: number) {
  return c.map((v) => Math.round(v + (255 - v) * w));
}

function rgba(c: number[], a: number) {
  return "rgba(" + c.join(",") + "," + Math.max(0, Math.min(1, a)) + ")";
}

function frac(x: number) {
  return x - Math.floor(x);
}

/* Lueur de base : dégradé qui monte depuis le bas */
function baseGlow(ctx: Ctx, W: number, H: number, base: number[], height: number, k: number) {
  const top = H * (1 - height);
  const g = ctx.createLinearGradient(0, top, 0, H);
  g.addColorStop(0, rgba(base, 0));
  g.addColorStop(0.5, rgba(base, 0.18 * k));
  g.addColorStop(1, rgba(mix(base, 0.4), 0.95 * k));
  ctx.fillStyle = g;
  ctx.fillRect(0, top, W, H - top);
}

/* Animation commune aux 3 cadres : fond ambiant, rideaux de lumière qui dérivent et respirent */
function drawAmbient(ctx: Ctx, W: number, H: number, base: number[], t: number) {
  const b = 0.85 + 0.15 * Math.sin((t / SLOW) * TAU);
  baseGlow(ctx, W, H, base, 0.6, b);
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < 5; i++) {
    const ph = (t / SLOW) * TAU + i * 1.4;
    const cx = W * (0.1 + 0.2 * i) + Math.sin(ph) * W * 0.08;
    const wd = W * (0.2 + 0.05 * Math.sin(ph * 2));
    const hh = H * (0.55 + 0.18 * Math.sin(ph + i));
    const a = 0.2 + 0.12 * Math.sin(ph * 1.5);
    ctx.save();
    ctx.translate(cx, H);
    ctx.scale(wd, hh);
    const rg = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    rg.addColorStop(0, rgba(mix(base, 0.3), a));
    rg.addColorStop(0.6, rgba(base, a * 0.35));
    rg.addColorStop(1, rgba(base, 0));
    ctx.fillStyle = rg;
    ctx.fillRect(-1, -1, 2, 1);
    ctx.restore();
  }
  ctx.globalCompositeOperation = "source-over";
  // poussière lumineuse qui flotte
  for (let j = 0; j < 14; j++) {
    const u = frac(t / (5200 + (j % 4) * 700) + frac(j * 0.7071));
    const x = frac(j * 0.618 + 0.3) * W + Math.sin(u * TAU + j) * W * 0.03;
    const y = H - u * H * 0.7;
    ctx.fillStyle = rgba(mix(base, 0.6), 0.5 * Math.sin(u * Math.PI));
    ctx.beginPath();
    ctx.arc(x, y, 0.8, 0, TAU);
    ctx.fill();
  }
}

type Props = {
  /** Couleur de l'opérateur, ex: [255, 98, 0] */
  rgb: [number, number, number];
  /** Graine pour que chaque cadre ait un ciel différent */
  seed?: number;
};

type Star = {
  x: number; y: number; s: number; col: number[];
  cross: boolean; ph: number; m: number; a: number;
};

export default function StarField({ rgb, seed = 11 }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current;
    const card = cv?.parentElement;
    if (!cv || !card) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const base = [...rgb];
    const light = mix(base, 0.5);
    const white = [255, 255, 255];
    let stars: Star[] = [];
    let W = 0, H = 0, raf = 0;

    const build = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = card.clientWidth;
      H = card.clientHeight;
      cv.width = W * dpr;
      cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const r = makeRandom(seed);
      const n = Math.round((W * H) / 170);
      stars = [];
      for (let i = 0; i < n; i++) {
        const k = r();
        const col = k < 0.55 ? white : k < 0.85 ? light : base;
        const q = r();
        let s: number;
        let cross = false;
        if (q < 0.8) s = 0.3 + r() * 0.5;
        else if (q < 0.97) s = 0.8 + r() * 0.5;
        else { s = 0.9 + r() * 0.4; cross = true; }
        stars.push({
          x: r() * W, y: r() * H, s, col, cross,
          ph: r() * TAU, m: 1 + Math.floor(r() * 2), a: 0.35 + r() * 0.65,
        });
      }
    };

    const draw = (t: number) => {
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, W, H);
      drawAmbient(ctx, W, H, base, reduce ? 0 : t);
      const p = ((t % LOOP) / LOOP) * TAU;
      for (const st of stars) {
        const tw = reduce ? 1 : 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(p * st.m + st.ph));
        const a = st.a * tw;
        const c = st.col.join(",");
        ctx.fillStyle = `rgba(${c},${a})`;
        ctx.beginPath();
        ctx.arc(st.x, st.y, st.s, 0, TAU);
        ctx.fill();
        if (st.cross) {
          const L = 2 + st.s * 3 * tw;
          ctx.strokeStyle = `rgba(${c},${a * 0.9})`;
          ctx.lineWidth = 0.6;
          ctx.beginPath();
          ctx.moveTo(st.x - L, st.y); ctx.lineTo(st.x + L, st.y);
          ctx.moveTo(st.x, st.y - L); ctx.lineTo(st.x, st.y + L);
          ctx.stroke();
        }
      }
    };

    const loop = (t: number) => {
      draw(t);
      if (!reduce) raf = requestAnimationFrame(loop);
    };

    build();
    raf = requestAnimationFrame(loop);
    const ro = new ResizeObserver(() => { build(); if (reduce) draw(0); });
    ro.observe(card);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, [rgb, seed]);

  return <canvas ref={ref} className="papi-stars" aria-hidden="true" />;
}
