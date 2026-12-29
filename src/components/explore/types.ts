/**
 * TYPES — tous les paramètres modifiables de la page /explore.
 * ChatGPT : branchez le panneau /admin sur ces champs, sans changer le design.
 * Les champs média acceptent : images, MP4/WebM/MOV/M4V, HLS (.m3u8), YouTube et Vimeo.
 */

export type LinkTarget = { label: string; href: string };

/** Catégorie = 1 carte du carrousel principal + 1 fond plein cadre */
export type ExploreCategory = {
  id: string;
  title: string;            // nom affiché (grand titre sous le carrousel)
  subtitle?: string;        // petite ligne (ex. lieu / type)
  cardMediaUrl: string;     // image (ou vidéo) de la carte, format portrait
  backgroundMediaUrl: string; // image (ou vidéo) horizontale affichée en fond
  href: string;             // page du catalogue de la catégorie
};

export type ExploreStat = { value: string; label: string };

export type ExploreFeature = { icon?: "star" | "sofa" | "check" | "home" | "building" | "factory" | "plan"; title: string; text: string };

export type ExploreService = {
  id?: string;
  imageUrl: string;
  videoUrl: string;
};

/** Élément de galerie — image ou URL vidéo (MP4/WebM/MOV/M4V/HLS .m3u8/YouTube/Vimeo), illimité */
export type ExploreGalleryItem = { id: string; imageUrl: string; alt?: string };

/** Cadre cliquable lié à une sous-catégorie — image ou vidéo, illimité */
export type ExploreSubCategory = {
  id: string;
  title: string;
  mediaUrl: string;          // image ou vidéo (youtube/vimeo/mp4)
  href: string;              // lien vers la sous-catégorie
  parentCategoryId?: string; // rattachement à une catégorie
};

export type ExploreProduct = {
  eyebrow?: string;
  title: string;
  description: string;
  details: string[];         // lignes d'infos produit
  price?: string;            // prix réel du produit sélectionné, affiché dans le cadre vitré
  isFree?: boolean;
  freeLabel?: string;
  freeColor?: string;
  freeFont?: string;
  freeSize?: number;
  mediaUrl: string;          // image ou vidéo (lien)
  buttonLabel: string;       // ex. « Voir le produit »
  href: string;              // fiche produit
};

export type ExploreContent = {
  brand: {
    logoUrl?: string;        // logo en haut à gauche
    siteName: string;        // nom du site (en haut à gauche + pied de page)
    heroTitle?: string;      // texte du grand titre au centre du Hero
    heroTitleSize?: number;  // taille du grand titre central en pixels
    tagline: string;         // « Interiors & Architecture »
  };
  hero: {
    heading: string;         // « Designing spaces. Elevating lives. »
    text: string;
    presentation?: string;
    stats: ExploreStat[];    // cadres en verre à droite
    search: { placeholder: string; action: string; param: string; buttonLabel: string }; // barre de recherche (GET action?param=...)
    since: string;
    autoplayMs: number;      // 0 = pas d'autoplay
    direction: "ltr" | "rtl"; // sens de défilement du carrousel
    transitionMs?: number; // durée de l’agrandissement de la carte vers le fond
    cardTransitionMs?: number; // transition de déplacement des petites cartes
    clickEnabled?: boolean;
    touchEnabled?: boolean;
    wheelEnabled?: boolean;
    categories: ExploreCategory[];
  };
  about: {
    title: string;
    text: string;
    features: ExploreFeature[];
    button: LinkTarget;
    imageUrl: string;
    badgeValue: string;      // « 2000 »
    badgeLabel: string;      // « Since »
    badgeText: string;
  };
  services: {
    title: string;
    items: ExploreService[];
  };
  gallery: {
    title: string;
    items: ExploreGalleryItem[]; // défilement infini vers la gauche
    speedSeconds: number;
    direction?: "left" | "right";
    sections?: { id: string; eyebrow?: string; title: string; description?: string; caption?: string; imageUrls: string[]; // URLs d'images ou de vidéos prises en charge par Media
    speedSeconds?: number; direction?: "left" | "right" }[];
  };
  subcategories: {
    title: string;
    text?: string;
    exploreAll: LinkTarget;      // « Explorer tous les projets »
    items: ExploreSubCategory[]; // défilement infini vers la droite
    speedSeconds: number;
    direction?: "left" | "right";
  };
  featured: ExploreProduct;
  quote: {
    title: string;
    text: string;
    author: string;
    place: string;
    avatarUrl: string;
    rating: string;
  };
  contact: {
    title: string;
    text: string;
    phone: string;
    email: string;
    address: string;
    button: LinkTarget;
    videoUrl: string;        // vidéo (lien) du cadre à droite
  };
  footer: {
    copyright: string;
    links: LinkTarget[];
  };
};
