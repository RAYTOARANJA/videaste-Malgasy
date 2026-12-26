/**
 * homeTypes.ts
 * Types, valeurs par défaut et "résolveur" de contenu pour la nouvelle page d'accueil.
 *
 * Ce fichier ne contient AUCUNE logique métier : il lit simplement l'objet `settings`
 * déjà reçu par CinemaHome (clés plates préfixées `home_`) et le transforme en un objet
 * `HomeContent` propre et typé. Si une clé est absente ou vide, la valeur par défaut est utilisée.
 */

/** Objet `settings` tel que reçu par CinemaHome (clés plates, valeurs inconnues). */
export type HomeSettingsInput = Record<string, unknown> | null | undefined;

/** Type de média détecté à partir d'une URL. */
export type HomeMediaKind = "none" | "image" | "video" | "embed";

/** Icônes disponibles pour les 4 blocs d'avantages. */
export type HomeFeatureIcon = "shield" | "support" | "calendar" | "lock";

export interface HomeNavItem {
  id: string;
  label: string;
  href: string;
}

export interface HomeCard {
  id: string;
  title: string;
  subtitle: string;
  rating: string;
  /** URL d'une image, d'une vidéo MP4 ou d'une vidéo WebM. Vide = dégradé de secours. */
  mediaUrl: string;
}

export interface HomeFeature {
  id: string;
  icon: HomeFeatureIcon;
  label: string;
}

export interface HomeStat {
  id: string;
  value: string;
  label: string;
}

export interface HomeContent {
  brandName: string;
  /** URL de l'image du logo. Vide = seul le nom du site est affiché. */
  logoUrl: string;
  /** URL du grand fond (image, MP4, YouTube, Vimeo...). Vide = fond de secours animé. */
  backgroundUrl: string;
  nav: HomeNavItem[];
  languageLabel: string;
  searchLabel: string;
  eyebrow: string;
  /** Les retours à la ligne (\n) créent des lignes séparées dans le titre. */
  title: string;
  exploreLabel: string;
  exploreHref: string;
  watchTitle: string;
  watchSubtitle: string;
  /** Si renseigné, le bloc "Voir la vidéo" devient un lien. Sinon c'est un bouton. */
  watchHref: string;
  popularTitle: string;
  viewAllLabel: string;
  viewAllHref: string;
  cards: HomeCard[];
  features: HomeFeature[];
  stats: HomeStat[];
  /** Nombre d'étoiles pleines affichées à côté de la dernière statistique (0 à 5). */
  starsCount: number;
}

/** Nombre d'emplacements prévus pour chaque liste (clés `home_<bloc>_<n>_...`). */
export const HOME_NAV_SLOTS = 5;
export const HOME_CARD_SLOTS = 6;
export const HOME_FEATURE_SLOTS = 4;
export const HOME_STAT_SLOTS = 4;

const FEATURE_ICONS: HomeFeatureIcon[] = ["shield", "support", "calendar", "lock"];

/** Valeurs par défaut (modifiables depuis l'administration via les clés `home_*`). */
export const HOME_DEFAULTS = {
  logoUrl: "",
  backgroundUrl: "",
  languageLabel: "FR",
  searchLabel: "Rechercher",
  eyebrow: "Le monde vous attend",
  title: "Des aventures\nqui restent\navec vous",
  exploreLabel: "Explorer",
  exploreHref: "/explore",
  watchTitle: "Voir la vidéo",
  watchSubtitle: "Découvrez-nous en action",
  watchHref: "",
  popularTitle: "Destinations populaires",
  viewAllLabel: "Voir tout",
  viewAllHref: "/explore",
  starsCount: 5,
  nav: [
    { label: "Destinations", href: "#" },
    { label: "Expériences", href: "#" },
    { label: "Voyages", href: "#" },
    { label: "À propos", href: "#" },
    { label: "Blog", href: "#" },
  ],
  cards: [
    { title: "Santorin", subtitle: "Grèce", rating: "4.8" },
    { title: "Maldives", subtitle: "Océan Indien", rating: "4.9" },
    { title: "Alpes suisses", subtitle: "Suisse", rating: "4.7" },
    { title: "Bali", subtitle: "Indonésie", rating: "4.8" },
    { title: "Lisbonne", subtitle: "Portugal", rating: "4.8" },
    { title: "Kyoto", subtitle: "Japon", rating: "4.9" },
  ],
  features: [
    "Meilleur prix garanti",
    "Assistance 24h/24 et 7j/7",
    "Réservations flexibles",
    "Paiements sécurisés",
  ],
  stats: [
    { value: "500+", label: "Destinations" },
    { value: "10K+", label: "Clients satisfaits" },
    { value: "150+", label: "Experts" },
    { value: "4.9", label: "Note moyenne" },
  ],
} as const;

/* ------------------------------------------------------------------ */
/* Aides de lecture                                                    */
/* ------------------------------------------------------------------ */

function readText(source: Record<string, unknown>, key: string, fallback: string): string {
  const value = source[key];
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : fallback;
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
  }
  return fallback;
}

function readUrl(source: Record<string, unknown>, key: string): string {
  const value = source[key];
  return typeof value === "string" ? value.trim() : "";
}

function readBool(source: Record<string, unknown>, key: string, fallback: boolean): boolean {
  const value = source[key];
  if (typeof value === "boolean") return value;
  if (typeof value === "string") {
    const lowered = value.trim().toLowerCase();
    if (lowered === "false" || lowered === "0" || lowered === "non") return false;
    if (lowered === "true" || lowered === "1" || lowered === "oui") return true;
  }
  if (typeof value === "number") return value !== 0;
  return fallback;
}

function readInt(source: Record<string, unknown>, key: string, fallback: number, min: number, max: number): number {
  const value = source[key];
  const parsed = typeof value === "number" ? value : typeof value === "string" ? Number.parseInt(value, 10) : Number.NaN;
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, Math.round(parsed)));
}

/**
 * Détecte le type de média d'une URL.
 * IMPORTANT : cette fonction ne fait que DÉTECTER. L'affichage des liens YouTube / Vimeo
 * (conversion en lien "embed") est volontairement laissé au développeur chargé de l'intégration.
 */
export function detectMediaKind(url: string | null | undefined): HomeMediaKind {
  if (!url) return "none";
  const clean = url.trim();
  if (clean.length === 0) return "none";

  const lower = clean.toLowerCase();
  if (
    lower.includes("youtube.com/") ||
    lower.includes("youtu.be/") ||
    lower.includes("youtube-nocookie.com/") ||
    lower.includes("vimeo.com/")
  ) {
    return "embed";
  }

  const withoutQuery = lower.split("#")[0].split("?")[0];
  if (/\.(mp4|webm|mov|m4v|ogv|m3u8)$/.test(withoutQuery)) return "video";
  return "image";
}

/* ------------------------------------------------------------------ */
/* Résolveur principal                                                 */
/* ------------------------------------------------------------------ */

export function resolveHomeContent(settings: HomeSettingsInput, brandNameProp?: string): HomeContent {
  const s: Record<string, unknown> = settings && typeof settings === "object" ? settings : {};

  const brandName = readText(s, "home_brand_name", (brandNameProp ?? "").trim() || "Edit Market Pro");

  const nav: HomeNavItem[] = [];
  for (let i = 1; i <= HOME_NAV_SLOTS; i += 1) {
    const base = HOME_DEFAULTS.nav[i - 1];
    nav.push({
      id: `nav-${i}`,
      label: readText(s, `home_nav_${i}_label`, base.label),
      href: readText(s, `home_nav_${i}_href`, base.href),
    });
  }

  const cards: HomeCard[] = [];
  for (let i = 1; i <= HOME_CARD_SLOTS; i += 1) {
    if (!readBool(s, `home_card_${i}_enabled`, true)) continue;
    const base = HOME_DEFAULTS.cards[i - 1];
    cards.push({
      id: `card-${i}`,
      title: readText(s, `home_card_${i}_title`, base.title),
      subtitle: readText(s, `home_card_${i}_subtitle`, base.subtitle),
      rating: readText(s, `home_card_${i}_rating`, base.rating),
      mediaUrl: readUrl(s, `home_card_${i}_media_url`),
    });
  }

  const features: HomeFeature[] = [];
  for (let i = 1; i <= HOME_FEATURE_SLOTS; i += 1) {
    features.push({
      id: `feature-${i}`,
      icon: FEATURE_ICONS[i - 1],
      label: readText(s, `home_feature_${i}_label`, HOME_DEFAULTS.features[i - 1]),
    });
  }

  const stats: HomeStat[] = [];
  for (let i = 1; i <= HOME_STAT_SLOTS; i += 1) {
    const base = HOME_DEFAULTS.stats[i - 1];
    stats.push({
      id: `stat-${i}`,
      value: readText(s, `home_stat_${i}_value`, base.value),
      label: readText(s, `home_stat_${i}_label`, base.label),
    });
  }

  return {
    brandName,
    logoUrl: readUrl(s, "home_logo_url"),
    backgroundUrl: readUrl(s, "home_bg_url"),
    nav,
    languageLabel: readText(s, "home_language_label", HOME_DEFAULTS.languageLabel),
    searchLabel: readText(s, "home_search_label", HOME_DEFAULTS.searchLabel),
    eyebrow: readText(s, "home_eyebrow", HOME_DEFAULTS.eyebrow),
    title: readText(s, "home_title", HOME_DEFAULTS.title),
    exploreLabel: readText(s, "home_explore_label", HOME_DEFAULTS.exploreLabel),
    exploreHref: readText(s, "home_explore_href", HOME_DEFAULTS.exploreHref),
    watchTitle: readText(s, "home_watch_title", HOME_DEFAULTS.watchTitle),
    watchSubtitle: readText(s, "home_watch_subtitle", HOME_DEFAULTS.watchSubtitle),
    watchHref: readUrl(s, "home_watch_href"),
    popularTitle: readText(s, "home_popular_title", HOME_DEFAULTS.popularTitle),
    viewAllLabel: readText(s, "home_view_all_label", HOME_DEFAULTS.viewAllLabel),
    viewAllHref: readText(s, "home_view_all_href", HOME_DEFAULTS.viewAllHref),
    cards,
    features,
    stats,
    starsCount: readInt(s, "home_stars_count", HOME_DEFAULTS.starsCount, 0, 5),
  };
}
