"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Media, { detectMedia } from "./Media";
import type { ExploreProduct } from "./types";
import "./featured-3d.css";

export default function FeaturedProduct3D({ product }: { product: ExploreProduct }) {
  // Format réel de la vidéo : le cadre l’adopte, donc aucune bande noire ajoutée par la page.
  const [ratio, setRatio] = useState(16 / 9);
  const { kind, src } = detectMedia(product.mediaUrl);

  const applyRatio = (w?: number, h?: number) => {
    if (w && h) setRatio(w / h);
  };

  useEffect(() => {
    setRatio(16 / 9);
    if (kind !== "vimeo") return;
    let alive = true;
    fetch(`https://vimeo.com/api/oembed.json?url=${encodeURIComponent(`https://vimeo.com/${src}`)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (alive && d?.width && d?.height) setRatio(d.width / d.height);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [kind, src]);

  // Inclinaison 3D qui suit la souris (ignorée au toucher).
  const tilt = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const box = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width - 0.5;
    const y = (e.clientY - box.top) / box.height - 0.5;
    e.currentTarget.style.setProperty("--ry", `${-18 + x * 14}deg`);
    e.currentTarget.style.setProperty("--rx", `${4 - y * 10}deg`);
  };
  const reset = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.style.removeProperty("--ry");
    e.currentTarget.style.removeProperty("--rx");
  };

  // Le jaune par défaut est remplacé par du blanc ; une autre couleur choisie dans /admin est conservée.
  const freeColor = !product.freeColor || product.freeColor.toLowerCase() === "#ffdb00" ? "#fff" : product.freeColor;

  return (
    <section className="xp-panel f3d" data-section="featured">
      <div className="f3d__info">
        {product.eyebrow && <span className="xp-eyebrow">{product.eyebrow}</span>}
        <h2 className="xp-h2">{product.title}</h2>
        <p className="xp-muted">{product.description}</p>
        {product.details.length > 0 && <p className="f3d__meta">{product.details.join(", ")}</p>}
        {product.price ? (
          <div className="f3d__price">
            {!product.isFree && (
              <svg viewBox="0 0 24 24" width="28" height="28" fill="#c9b8ff" role="img" aria-label="Produit premium">
                <path d="M3 7l5 4 4-7 4 7 5-4-2 12H5z" />
              </svg>
            )}
            <b style={product.isFree ? { color: freeColor, fontFamily: product.freeFont } : undefined}>{product.price}</b>
          </div>
        ) : null}
        <Link className="f3d__button" href={product.href}>{product.buttonLabel}</Link>
      </div>

      <div className="f3d__stage" onPointerMove={tilt} onPointerLeave={reset}>
        <div
          className="f3d__screen"
          style={{ "--ratio": ratio } as React.CSSProperties}
          onLoadedMetadataCapture={(e) => {
            const v = e.target as HTMLVideoElement;
            applyRatio(v.videoWidth, v.videoHeight);
          }}
          onLoadCapture={(e) => {
            const img = e.target as HTMLImageElement;
            applyRatio(img.naturalWidth, img.naturalHeight);
          }}
        >
          <Media url={product.mediaUrl} alt={product.title} className="f3d__asset" />
        </div>
      </div>
    </section>
  );
}
