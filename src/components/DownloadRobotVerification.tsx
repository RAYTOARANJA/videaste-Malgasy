"use client";

import {useEffect, useRef, useState} from "react";
import "./DownloadRobotVerification.css";

declare global {
  interface Window {
    turnstile?: {
      render: (container: HTMLElement, options: Record<string, unknown>) => string;
      reset: (widgetId?: string) => void;
      remove: (widgetId?: string) => void;
    };
  }
}

type Props = {token: string; linkId: string; preview?: boolean};

export default function DownloadRobotVerification({token, linkId, preview = false}: Props) {
  const [visible, setVisible] = useState(false);
  const [started, setStarted] = useState(false);
  const [challengeToken, setChallengeToken] = useState("");
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState("Cliquez sur le robot blanc pour commencer.");
  const [error, setError] = useState("");
  const [verified, setVerified] = useState(false);
  const widgetId = useRef<string | null>(null);
  const startedAt = useRef(0);
  const challengeRef = useRef("");
  const completedRef = useRef(false);

  useEffect(() => {
    const begin = () => {
      setVisible(true);
      setStarted(false);
      setChallengeToken("");
      challengeRef.current = "";
      completedRef.current = false;
      setProgress(0);
      setError("");
      setVerified(false);
      setMessage("Cliquez sur le robot blanc pour commencer.");
    };
    window.addEventListener("download:verification-start", begin);
    return () => window.removeEventListener("download:verification-start", begin);
  }, []);

  useEffect(() => {
    if (!visible || preview) return;
    const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
    if (!siteKey) {
      setError("La vérification de sécurité n'est pas configurée. Contactez le support.");
      return;
    }
    let cancelled = false;
    let script = document.querySelector<HTMLScriptElement>('script[data-turnstile="download"]');
    const render = () => {
      if (cancelled || !window.turnstile) return;
      const target = document.getElementById("dl-robot-turnstile");
      if (!target || widgetId.current) return;
      widgetId.current = window.turnstile.render(target, {
        sitekey: siteKey,
        action: "download",
        theme: "dark",
        callback: (value: string) => {
          challengeRef.current = value;
          setChallengeToken(value);
        },
        "expired-callback": () => {
          challengeRef.current = "";
          setChallengeToken("");
        },
        "error-callback": () => setError("La vérification a échoué. Réessayez.")
      });
    };
    if (!script) {
      script = document.createElement("script");
      script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async = true;
      script.defer = true;
      script.dataset.turnstile = "download";
      document.head.appendChild(script);
    }
    script.addEventListener("load", render);
    if (window.turnstile) render();
    return () => {
      cancelled = true;
      script?.removeEventListener("load", render);
      if (widgetId.current && window.turnstile) {
        window.turnstile.remove(widgetId.current);
        widgetId.current = null;
      }
    };
  }, [visible, preview]);

  useEffect(() => {
    if (!started || preview) return;
    let raf = 0;
    let requestInFlight = false;
    const animate = () => {
      const elapsed = (performance.now() - startedAt.current) / 4000;
      const next = Math.min(92, Math.floor(elapsed * 92));
      setProgress(next);
      if (next < 92) {
        raf = requestAnimationFrame(animate);
        return;
      }
      if (challengeRef.current && !requestInFlight && !completedRef.current) {
        requestInFlight = true;
        completedRef.current = true;
        void consume(challengeRef.current);
      } else if (!completedRef.current) {
        setMessage("Terminez la vérification de sécurité ci-dessous.");
        raf = requestAnimationFrame(animate);
      }
    };
    raf = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(raf);
  }, [started, challengeToken, preview]);

  async function consume(proof: string) {
    setMessage("Vérification confirmée. Préparation de votre téléchargement…");
    try {
      const response = await fetch("/api/downloads/consume", {
        method: "POST",
        headers: {"Content-Type": "application/json", Accept: "application/json"},
        body: JSON.stringify({token, linkId, turnstileToken: proof}),
        cache: "no-store"
      });
      const result = await response.json();
      const destination = new URL(String(result?.url || ""));
      if (!response.ok || !["https:", "http:"].includes(destination.protocol)) {
        throw new Error(result?.error || "Téléchargement indisponible. Réessayez.");
      }
      setProgress(100);
      setVerified(true);
      setMessage("Vous êtes bien vérifié. Redirection en cours…");
      window.setTimeout(() => window.location.assign(destination.href), 900);
    } catch (e) {
      completedRef.current = false;
      setError(e instanceof Error ? e.message : "Une erreur est survenue. Réessayez.");
      setMessage("La vérification n'a pas abouti.");
    }
  }

  function start() {
    if (started || error || preview) return;
    startedAt.current = performance.now();
    setStarted(true);
    setMessage("Analyse de votre navigateur. Ne fermez pas cette page.");
  }

  if (!visible) return null;
  if (preview) return <div className="dl-robot-overlay"><section className="dl-robot-card"><p>Aperçu de la vérification anti-robot</p><div className="dl-robot-scene"><div className="dl-robot"><span className="dl-robot-eye left"/><span className="dl-robot-eye right"/><span className="dl-robot-core"/></div></div><p>Animation de démonstration — aucun téléchargement ne sera déclenché.</p></section></div>;

  return <div className="dl-robot-overlay" role="dialog" aria-modal="true" aria-labelledby="dl-robot-title">
    <section className="dl-robot-card">
      <span className="dl-robot-badge">Vérification de sécurité</span>
      <h1 id="dl-robot-title">{verified ? "Vérifié !" : started ? "Vérification en cours…" : "Vérifions que vous n'êtes pas un robot"}</h1>
      <p className="dl-robot-description">{message}</p>
      <button type="button" className={"dl-robot-scene" + (started ? " scanning" : "") + (verified ? " verified" : "")} onClick={start} disabled={started || !!error || verified} aria-label="Démarrer la vérification en cliquant sur le robot">
        <span className="dl-robot-aura"/>
        <span className="dl-robot">
          <span className="dl-robot-visor"><i className="dl-robot-eye left"/><i className="dl-robot-eye right"/></span>
          <span className="dl-robot-body-core"/>
          <span className="dl-robot-arm left"/>
          <span className="dl-robot-arm right"/>
          <span className="dl-robot-chest">✦</span>
        </span>
        <span className="dl-robot-floor"/>
        <span className="dl-robot-shield">✓</span>
      </button>
      {started && <div className="dl-robot-progress"><span style={{width: progress + "%"}}/></div>}
      {started && <p className="dl-robot-percent">{progress}%</p>}
      {!started && <p className="dl-robot-hint">Cliquez sur le robot blanc pour continuer.</p>}
      <div id="dl-robot-turnstile" className="dl-robot-turnstile"/>
      {error && <p className="dl-robot-error" role="alert">{error}</p>}
      {verified && <span className="dl-robot-check">✓</span>}
      <p className="dl-robot-footnote">Protection anti-robot sécurisée.</p>
    </section>
  </div>;
}
