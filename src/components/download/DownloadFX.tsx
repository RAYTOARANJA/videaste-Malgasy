"use client";

import React, { useEffect, useRef, useState } from "react";
import { DownloadFX as Engine, type Phase } from "./engine";
import "./download.css";

export type DownloadFXProps = {
  /** Lien de redirection / téléchargement (modifiable depuis l'admin) */
  downloadUrl: string;
  /** Mot final affiché à la place de « Apple Music » */
  label?: string;
  /** "click" : la tuile Download attend le clic, puis anime le mot, puis redirige.
   *  "auto"  : toute l'animation se joue seule, puis le mot est cliquable. */
  mode?: "click" | "auto";
  /** délai (ms) entre la fin de l'animation et la redirection */
  redirectDelayMs?: number;
  openInNewTab?: boolean;
  /** police du mot (ex. unbounded.style.fontFamily) */
  fontFamily?: string;
  background?: string;
  /** remplace la redirection (utile pour tester) */
  onRedirect?: (url: string) => void;
};

export default function DownloadFX({
  downloadUrl,
  label = "Télécharger",
  mode = "click",
  redirectDelayMs = 700,
  openInNewTab = false,
  fontFamily = '"Unbounded", "Arial Black", sans-serif',
  background = "#000",
  onRedirect,
}: DownloadFXProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fx = useRef<Engine | null>(null);
  const [phase, setPhase] = useState<Phase>("intro");
  const [fallback, setFallback] = useState(false);
  const redirected = useRef(false);

  const go = React.useCallback(() => {
    if (redirected.current) return;
    redirected.current = true;
    if (onRedirect) { onRedirect(downloadUrl); return; }
    if (openInNewTab) window.open(downloadUrl, "_blank", "noopener");
    else window.location.assign(downloadUrl);
  }, [downloadUrl, onRedirect, openInNewTab]);

  const goRef = useRef(go);
  goRef.current = go;
  const clicked = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const e = new Engine(canvas, {
      text: label,
      fontFamily,
      mode,
      reducedMotion: reduced,
      onPhase: setPhase,
      onDone: () => {
        // redirection automatique seulement si le client a déjà cliqué (ou en mode auto sans clic requis)
        if (clicked.current) window.setTimeout(() => goRef.current(), redirectDelayMs);
      },
    });
    fx.current = e;
    e.init().then((ok) => { if (!ok) setFallback(true); });
    return () => e.destroy();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [label, fontFamily, mode]);

  const onClick = () => {
    clicked.current = true;
    const e = fx.current;
    if (!e) return;
    if (e.getPhase() === "tile") e.click();
    else if (e.getPhase() === "text") goRef.current();
    else if (e.getPhase() === "intro" && mode === "auto") { /* le clic pendant l'intro redirigera à la fin */ }
  };

  if (fallback) {
    return (
      <div className="dl-root" style={{ background }}>
        <a className="dl-fallback" href={downloadUrl}>{label}</a>
      </div>
    );
  }

  return (
    <div className="dl-root" style={{ background }} data-phase={phase}>
      <canvas ref={canvasRef} className="dl-canvas" aria-hidden />
      <h1 className="dl-sr">{label}</h1>
      <button
        type="button"
        className="dl-hit"
        data-phase={phase}
        aria-label={label}
        disabled={phase === "intro" || phase === "busy"}
        onClick={onClick}
        onMouseEnter={() => fx.current?.setHover(true)}
        onMouseLeave={() => fx.current?.setHover(false)}
        onFocus={() => fx.current?.setHover(true)}
        onBlur={() => fx.current?.setHover(false)}
      />
      <noscript>
        <a className="dl-fallback" href={downloadUrl}>{label}</a>
      </noscript>
    </div>
  );
}
