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

type Props = {token: string; linkId: string; preview?: boolean; free?: boolean};

export default function DownloadRobotVerification({token, linkId, preview = false, free = false}: Props) {
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState("");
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
      setStatus("Confirmez que vous êtes humain pour accéder à votre téléchargement.");
      setVisible(true);
    };

    window.addEventListener("download:verification-start", begin);
    return () => window.removeEventListener("download:verification-start", begin);
  }, [preview]);

  async function consume(proof: string) {
    setError("");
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
      window.location.assign(destination.href);
    } catch (cause) {
      completedRef.current = false;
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
        theme: "auto",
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

  return (
    <div className="dl-robot-overlay" role="dialog" aria-modal="true" aria-labelledby="dl-robot-title">
      <section className="dl-robot-card">
        <h1 id="dl-robot-title">Vérification de sécurité</h1>
        <p className="dl-robot-description">{preview
          ? "La vérification Cloudflare standard apparaîtra ici."
          : status}</p>
        {preview ? (
          <div className="dl-robot-preview">Vérification anti-robot Cloudflare</div>
        ) : (
          <div id="dl-robot-turnstile" className="dl-robot-turnstile" />
        )}
        {error && <p className="dl-robot-error" role="alert">{error}</p>}
        <p className="dl-robot-footnote">Votre téléchargement reste protégé.</p>
      </section>
    </div>
  );
}
