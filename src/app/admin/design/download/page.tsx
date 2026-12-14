"use client";

import {useEffect, useMemo, useState} from "react";

type BackgroundType = "color" | "image" | "video" | "youtube" | "vimeo";

export default function DownloadPageSettings() {
  const [type, setType] = useState<BackgroundType>("color");
  const [url, setUrl] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    fetch("/api/admin/download-settings", {cache: "no-store"})
      .then(async response => {
        if (response.status === 401) {
          location.href = "/admin";
          return null;
        }
        if (!response.ok) throw new Error();
        return response.json();
      })
      .then(data => {
        if (!data) return;
        if (["color", "image", "video", "youtube", "vimeo"].includes(data.backgroundType)) {
          setType(data.backgroundType);
        }
        setUrl(data.backgroundUrl || "");
        setLoaded(true);
      })
      .catch(() => setMessage("Impossible de charger les réglages."))
  }, []);

  const previewUrl = useMemo(() => {
    const params = new URLSearchParams({
      preview: "1",
      bgType: type,
      bgUrl: type === "color" ? "" : url
    });
    return "/telecharger?" + params.toString();
  }, [type, url]);

  async function save() {
    if (type !== "color") {
      try {
        const parsed = new URL(url.trim());
        if (!["http:", "https:"].includes(parsed.protocol)) throw new Error();
      } catch {
        setMessage("Saisis une URL HTTP ou HTTPS valide.");
        return;
      }
    }

    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/admin/download-settings", {
        method: "PUT",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({backgroundType: type, backgroundUrl: type === "color" ? "" : url.trim()})
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Enregistrement impossible.");
      setMessage("Fond de la page de téléchargement enregistré.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Enregistrement impossible.");
    } finally {
      setBusy(false);
    }
  }

  return <main className="wrap">
    <header className="top row">
      <b>EDIT MARKET PRO · ADMIN</b>
      <div className="row">
        <a className="btn secondary" href="/admin/design">Personnalisation du design</a>
        <a className="btn secondary" href="/admin/products">Produits</a>
      </div>
    </header>
    <section className="hero">
      <div className="panel" style={{maxWidth: 900, margin: "auto"}}>
        <p className="product-kicker">Personnalisation</p>
        <h1>Page de téléchargement</h1>
        <p className="muted">Garde l’animation 3D et personnalise uniquement l’arrière-plan affiché après le paiement.</p>

        <label className="field">
          Type de fond
          <select value={type} onChange={event => setType(event.target.value as BackgroundType)}>
            <option value="color">Couleur unie (noir)</option>
            <option value="image">Image</option>
            <option value="video">Vidéo MP4</option>
            <option value="youtube">YouTube</option>
            <option value="vimeo">Vimeo</option>
          </select>
        </label>

        <label className="field" style={{marginTop: 18}}>
          URL du fond
          <input
            type="url"
            value={url}
            disabled={type === "color"}
            onChange={event => setUrl(event.target.value)}
            placeholder={type === "color" ? "Désactivé pour le fond uni" : "https://..."}
          />
        </label>

        <p className="muted" style={{fontSize: 13}}>
          Pour les vidéos, utilise un lien MP4 direct, YouTube ou Vimeo. Le lien Dropbox/Google Drive du produit reste dans la rubrique « Liens de téléchargement » de sa fiche produit : il n’est jamais exposé dans cette page de réglages.
        </p>

        <button className="btn" type="button" disabled={busy || !loaded} onClick={save}>
          {busy ? "Enregistrement…" : "Enregistrer le fond"}
        </button>
        {message && <p role="status">{message}</p>}

        <div style={{marginTop: 30}}>
          <h2>Aperçu en direct</h2>
          <p className="muted">L’aperçu ne déclenche aucun téléchargement.</p>
          <iframe
            title="Aperçu de la page de téléchargement"
            src={previewUrl}
            style={{display: "block", width: "100%", height: "min(68vh, 620px)", minHeight: 420, border: "1px solid rgba(148,163,184,.25)", borderRadius: 16, background: "#000"}}
          />
        </div>
      </div>
    </section>
  </main>;
}
