"use client";

import React, { useRef, useState } from "react";

type Props = {
  children: React.ReactNode;
  direction: "left" | "right";
  seconds?: number;
  className?: string;
  label?: string;
};

/** Défilement infini. Survol ou toucher = pause. Les enfants sont dupliqués pour la boucle. */
export default function Marquee({ children, direction, seconds = 40, className = "", label }: Props) {
  const [held, setHeld] = useState(false);
  const timer = useRef<number | null>(null);

  const hold = () => {
    if (timer.current) window.clearTimeout(timer.current);
    setHeld(true);
  };
  const release = (delay = 0) => {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setHeld(false), delay);
  };

  return (
    <div
      className={`xp-marquee xp-marquee--${direction} ${held ? "is-held" : ""} ${className}`}
      style={{ "--xp-speed": `${seconds}s` } as React.CSSProperties}
      role="region"
      aria-label={label}
      onMouseEnter={hold}
      onMouseLeave={() => release(0)}
      onPointerDown={hold}
      onPointerUp={() => release(2200)}
      onPointerCancel={() => release(600)}
      onFocus={hold}
      onBlur={() => release(0)}
    >
      <div className="xp-marquee__track">
        <div className="xp-marquee__group">{children}</div>
        <div className="xp-marquee__group" aria-hidden>{children}</div>
      </div>
    </div>
  );
}
