"use client";

import {useEffect, useRef, useState} from "react";
import {Unbounded} from "next/font/google";
import "./DownloadRobotVerification.css";

const unbounded = Unbounded({subsets: ["latin"], weight: ["800"], display: "swap"});

declare global {
  interface Window {
    turnstile?: {
      render: (container: HTMLElement, options: Record<string, unknown>) => string;
      reset: (widgetId?: string) => void;
      remove: (widgetId?: string) => void;
    };
  }
}

type Props = {token: string; linkId: string; preview?: boolean; free?: boolean};

export default function DownloadRobotVerification({token, linkId, preview = false, free = false}: Props) {
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState("");
  const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("Confirmez que vous êtes humain pour accéder à votre téléchargement.");
  const widgetId = useRef<string | null>(null);
  const completedRef = useRef(false);

  useEffect(() => {
    if (preview) {
      setVisible(true);
      return;
    }

    const begin = () => {
      completedRef.current = false;
      setError("");
      setOk(false);
      setBusy(false);
      setStatus("Confirmez que vous êtes humain pour accéder à votre téléchargement.");
      setVisible(true);
    };

    window.addEventListener("download:verification-start", begin);
    return () => window.removeEventListener("download:verification-start", begin);
  }, [preview]);

  async function consume(proof: string) {
    setError("");
    setBusy(true);
    setStatus("Vérification en cours…");

    try {
      const response = await fetch("/api/downloads/consume", {
        method: "POST",
        headers: {"Content-Type": "application/json", Accept: "application/json"},
        body: JSON.stringify({token, linkId, turnstileToken: proof, mode: free ? "free" : "paid"}),
        cache: "no-store"
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result?.error || "Vérification impossible. Veuillez réessayer.");
      }

      const destination = new URL(String(result?.url || ""));
      if (!["https:", "http:"].includes(destination.protocol)) {
        throw new Error("Lien de téléchargement invalide.");
      }

      setStatus("Vérification confirmée. Ouverture du téléchargement…");
      setOk(true);
      window.setTimeout(() => window.location.assign(destination.href), 1100);
    } catch (cause) {
      completedRef.current = false;
      setBusy(false);
      setStatus("La vérification n'a pas abouti. Veuillez réessayer.");
      setError(cause instanceof Error ? cause.message : "Une erreur est survenue. Réessayez.");
      if (widgetId.current && window.turnstile) {
        window.turnstile.reset(widgetId.current);
      }
    }
  }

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
      if (cancelled || !window.turnstile || widgetId.current) return;
      const target = document.getElementById("dl-robot-turnstile");
      if (!target) return;

      widgetId.current = window.turnstile.render(target, {
        sitekey: siteKey,
        action: "download",
        theme: "dark",
        size: "flexible",
        callback: (proof: string) => {
          if (completedRef.current) return;
          completedRef.current = true;
          void consume(proof);
        },
        "expired-callback": () => {
          completedRef.current = false;
          setStatus("La vérification a expiré. Cochez à nouveau la case.");
        },
        "error-callback": () => {
          completedRef.current = false;
          setError("Le service de vérification rencontre un problème. Réessayez.");
        }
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

  if (!visible) return null;

  const state = ok ? "is-ok" : busy ? "is-busy" : error ? "is-error" : "";

  return (
    <div className={"dl-robot-overlay " + state} role="dialog" aria-modal="true" aria-labelledby="dl-robot-title">
      <section className="dlr-stage">
        <div className="dlr-emblem" aria-hidden="true">
          <span className="dlr-ring" />
          <span className="dlr-ring" />
          <span className="dlr-tile">
            <svg viewBox="0 0 64 64">
              {ok
                ? <path key="ok" d="M16 33l11 11 21-23" />
                : <path key="shield" d="M32 10l18 7v14c0 11-8 18-18 23-10-5-18-12-18-23V17zM24 32l6 6 11-12" />}
            </svg>
          </span>
        </div>
        <h1 id="dl-robot-title" className={unbounded.className}>{ok ? "Accès autorisé" : "Vérification"}</h1>
        <p className="dlr-status" aria-live="polite">{preview ? "La vérification Cloudflare apparaîtra ici." : status}</p>
        <div className="dlr-slot">
          {preview
            ? <div className="dlr-preview">Vérification anti-robot Cloudflare</div>
            : <div id="dl-robot-turnstile" className="dlr-turnstile" />}
        </div>
        <div className="dlr-bar" aria-hidden="true"><span /></div>
        {error && <p className="dlr-error" role="alert">{error}</p>}
        <p className="dlr-foot">Téléchargement sécurisé</p>
      </section>
    </div>
  );
}
