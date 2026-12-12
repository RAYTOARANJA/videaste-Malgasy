"use client";

import { useEffect, useRef } from "react";
import "./TechText.css";

type TechTextProps = {
  text: string;
  className?: string;
  color?: string;
  fontWeight?: number;
  dashLength?: number;
  dashGap?: number;
  specks?: number;
  speed?: number;
  reach?: number;
  softness?: number;
  sweep?: boolean;
  clickKick?: boolean;
  guides?: boolean;
};

export default function TechText({
  text,
  className = "",
  color = "currentColor",
  fontWeight = 760,
  dashLength = 4,
  dashGap = 2,
  specks = 8,
  speed = 0.55,
  reach = 110,
  softness = 0.72,
  sweep = true,
  clickKick = true,
  guides = false,
}: TechTextProps) {
  const hostRef = useRef<HTMLSpanElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!host || !canvas || !ctx || !text) return;

    let frame = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let pointerX = -10000;
    let pointerY = -10000;
    let hovering = false;
    let kick = 0;
    let lastTime = 0;
    let disposed = false;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const particles = Array.from({ length: Math.max(0, Math.min(specks, 24)) }, (_, i) => ({
      x: ((i * 47 + 19) % 97) / 97,
      y: ((i * 29 + 11) % 83) / 83,
      phase: i * 1.7,
      size: 0.7 + (i % 3) * 0.45,
    }));

    const resize = () => {
      const style = window.getComputedStyle(host);
      const fontSize = Math.max(12, parseFloat(style.fontSize) || 64);
      const fontFamily = style.fontFamily || "Inter, sans-serif";
      const font = `${fontWeight} ${fontSize}px ${fontFamily}`;
      ctx.font = font;
      const measured = ctx.measureText(text).width;
      width = Math.ceil(measured + fontSize * 0.12);
      height = Math.ceil(fontSize * 1.2);
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = (time: number) => {
      if (disposed) return;
      const dt = Math.min(40, time - (lastTime || time));
      lastTime = time;
      const fontSize = Math.max(12, parseFloat(window.getComputedStyle(host).fontSize) || 64);
      const baseline = height * 0.82;
      const centerY = height * 0.52;
      const sweepX = reducedMotion || !sweep
        ? width * 0.5
        : ((time * 0.00012 * speed) % 1.35 - 0.17) * width;
      const focusX = hovering ? pointerX : sweepX;
      const focusY = hovering ? pointerY : centerY;
      const radius = hovering ? reach * 0.72 : reach;
      const bounceY = kick > 0 ? Math.sin(kick * Math.PI) * fontSize * 0.08 : 0;
      kick = Math.max(0, kick - dt / 460);

      ctx.clearRect(0, 0, width, height);
      ctx.save();
      ctx.font = `${fontWeight} ${fontSize}px ${window.getComputedStyle(host).fontFamily}`;
      ctx.textBaseline = "alphabetic";
      ctx.lineJoin = "round";
      ctx.fillStyle = color === "currentColor" ? window.getComputedStyle(host).color : color;
      ctx.fillText(text, 0, baseline - bounceY);
      ctx.restore();

      if (radius > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(Math.max(0, focusX - radius), 0, Math.min(width, focusX + radius) - Math.max(0, focusX - radius), height);
        ctx.clip();
        ctx.font = `${fontWeight} ${fontSize}px ${window.getComputedStyle(host).fontFamily}`;
        ctx.textBaseline = "alphabetic";
        ctx.lineWidth = Math.max(1, fontSize * 0.018);
        ctx.strokeStyle = color === "currentColor" ? window.getComputedStyle(host).color : color;
        ctx.setLineDash([dashLength, dashGap]);
        ctx.globalAlpha = hovering ? 0.92 : 0.5;
        ctx.strokeText(text, 0, baseline - bounceY);
        ctx.restore();

        // Softly fade the technical outline toward the edges of the reveal area.
        ctx.save();
        const gradient = ctx.createRadialGradient(focusX, focusY, 2, focusX, focusY, radius);
        gradient.addColorStop(0, `rgba(255,255,255,${softness})`);
        gradient.addColorStop(1, "rgba(255,255,255,0)");
        ctx.globalCompositeOperation = "destination-in";
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
      }

      if (guides || particles.length) {
        ctx.save();
        particles.forEach((particle) => {
          const pulse = 0.3 + (Math.sin(time * 0.0012 + particle.phase) + 1) * 0.24;
          const px = particle.x * width;
          const py = particle.y * height;
          if (Math.abs(px - focusX) < radius * 0.85 || guides) {
            ctx.globalAlpha = pulse;
            ctx.fillStyle = color === "currentColor" ? window.getComputedStyle(host).color : color;
            ctx.beginPath();
            ctx.arc(px, py, particle.size, 0, Math.PI * 2);
            ctx.fill();
          }
        });
        ctx.restore();
      }

      if (!reducedMotion) frame = window.requestAnimationFrame(draw);
    };

    const onPointerMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointerX = event.clientX - rect.left;
      pointerY = event.clientY - rect.top;
      hovering = true;
    };
    const onPointerLeave = () => { hovering = false; };
    const onClick = () => { if (clickKick) kick = 1; };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    host.addEventListener("pointermove", onPointerMove);
    host.addEventListener("pointerleave", onPointerLeave);
    host.addEventListener("click", onClick);
    frame = window.requestAnimationFrame(draw);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      host.removeEventListener("pointermove", onPointerMove);
      host.removeEventListener("pointerleave", onPointerLeave);
      host.removeEventListener("click", onClick);
    };
  }, [text, color, fontWeight, dashLength, dashGap, specks, speed, reach, softness, sweep, clickKick, guides]);

  return (
    <span ref={hostRef} className={`tech-text ${className}`} aria-label={text}>
      <canvas ref={canvasRef} className="tech-text-canvas" aria-hidden="true" />
      <span className="tech-text-accessible">{text}</span>
    </span>
  );
}
