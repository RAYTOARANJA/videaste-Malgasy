import type { ReactNode } from "react";
import { detectMediaKind } from "./homeTypes";

export type HomeMediaVariant = "background" | "card" | "logo";

export interface HomeMediaSlotProps {
  /**
   * Identifiant stable de l'emplacement (attribut `data-home-media`).
   * Exemples : "background", "logo", "card-1" ... "card-6".
   */
  slotId: string;
  /** Forme d'emplacement (change uniquement le style). */
  variant: HomeMediaVariant;
  /** URL du média. Vide = on affiche `children` (décor de secours). */
  url?: string;
  /** Texte alternatif (images) — vide pour une image purement décorative. */
  alt?: string;
  /**
   * Fonction optionnelle fournie par l'intégrateur pour afficher les liens YouTube / Vimeo
   * (par exemple en renvoyant une <iframe>). Le design ne gère PAS ces liens lui-même.
   */
  renderEmbed?: (url: string, slotId: string) => ReactNode;
  /** Décor de secours affiché tant qu'aucun média exploitable n'est fourni. */
  children?: ReactNode;
}

function embedUrl(raw: string): string {
  try {
    const url = new URL(raw);
    const host = url.hostname.replace(/^www\./, "").toLowerCase();
    if (host === "youtu.be") {
      const id = url.pathname.split("/").filter(Boolean)[0];
      return id ? `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&mute=1&loop=1&playlist=${id}&controls=0&rel=0&playsinline=1` : "";
    }
    if (host.endsWith("youtube.com") || host.endsWith("youtube-nocookie.com")) {
      const id = url.searchParams.get("v") || url.pathname.split("/").filter(Boolean).pop();
      return id ? `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&mute=1&loop=1&playlist=${id}&controls=0&rel=0&playsinline=1` : "";
    }
    if (host === "vimeo.com" || host.endsWith(".vimeo.com")) {
      const id = url.pathname.split("/").filter(Boolean).pop();
      return id && /^\d+$/.test(id) ? `https://player.vimeo.com/video/${id}?autoplay=1&muted=1&loop=1&background=1&title=0&byline=0&portrait=0` : "";
    }
  } catch { return ""; }
  return "";
}

/**
 * Emplacement média réutilisable.
 * - Image par URL            -> <img>
 * - Vidéo MP4 / WebM par URL -> <video> muette, en boucle, lecture automatique
 * - YouTube / Vimeo          -> `renderEmbed` (fourni par l'intégrateur) ou décor de secours
 * - Rien                     -> décor de secours (`children`)
 */
export function HomeMediaSlot({ slotId, variant, url, alt = "", renderEmbed, children }: HomeMediaSlotProps) {
  const kind = detectMediaKind(url);
  const cleanUrl = url ? url.trim() : "";

  let content: ReactNode = null;
  let showFallback = false;

  if (kind === "image") {
    content = (
      // eslint-disable-next-line @next/next/no-img-element
      <img className="emh-media__el" src={cleanUrl} alt={alt} decoding="async" loading={variant === "background" ? "eager" : "lazy"} />
    );
  } else if (kind === "video") {
    content = (
      <video
        className="emh-media__el"
        src={cleanUrl}
        autoPlay
        muted
        loop
        playsInline
        preload={variant === "background" ? "auto" : "metadata"}
        aria-hidden="true"
        tabIndex={-1}
      />
    );
  } else if (kind === "embed") {
    const src = embedUrl(cleanUrl);
    if (src) {
      content = <iframe src={src} title={`Média ${slotId}`} allow="autoplay; fullscreen; picture-in-picture" loading={variant === "background" ? "eager" : "lazy"} />;
    } else if (renderEmbed) {
      content = renderEmbed(cleanUrl, slotId);
    } else {
      showFallback = true;
    }
  } else {
    showFallback = true;
  }

  return (
    <div
      className={`emh-media emh-media--${variant}`}
      data-home-media={slotId}
      data-media-kind={kind}
      data-media-url={cleanUrl || undefined}
    >
      {showFallback ? children : null}
      {content}
    </div>
  );
}
