import type { CategoryData, Product } from "./types";

/**
 * COUCHE DE DONNÉES.
 * Pour l'instant : données de démonstration (identiques à l'aperçu).
 * À FAIRE (ChatGPT) : remplacer par les vraies données Supabase,
 * voir supabase/schema.sql et PROMPT_CHATGPT.md.
 */
const SUBS = [
  { id: "transitions", name: "Transitions" },
  { id: "titres", name: "Titres animés" },
  { id: "luts", name: "LUTs cinéma" },
  { id: "overlays", name: "Overlays" },
  { id: "sons", name: "Effets sonores" },
  { id: "packs", name: "Packs complets" },
];
const NAMES = ["Glitch Néon","Liquid Zoom","Cinéma Doré","Pulse Titre","Flash Cut","Aurora Pack","Whip Pan","Neo Lower Third","Teal & Orange","Dust Overlay","Boom Impact","Social Kit"];
const AUTHORS = ["studio nova", "atelier kali", "lumo films", "vahiny cut"];
const PRICES = ["Gratuit", "4,90 €", "9,90 €", "14,90 €"];
const DURATIONS = ["00:12", "00:25", "01:03", "00:08"];
const TYPES = ["Vidéos", "Templates", "Presets", "Sons", "Gratuit"];

export async function getCategoryData(slug: string): Promise<CategoryData | null> {
  const name = slug
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");

  const bySub: Product[][] = SUBS.map((s, si) =>
    Array.from({ length: 10 }, (_, i) => {
      const n = si * 10 + i;
      return {
        id: `${s.id}-${i}`,
        name: NAMES[(n * 5 + i) % NAMES.length],
        type: TYPES[n % 5],
        subId: s.id,
        author: AUTHORS[n % 4],
        price: PRICES[n % 4],
        duration: DURATIONS[(n + 1) % 4],
        thumbUrl: null,
        href: `/produit/${s.id}-${i}`,
      };
    })
  );
  // produits récents mélangés entre toutes les sous-catégories
  const products: Product[] = [];
  for (let i = 0; i < 10; i++) bySub.forEach((list) => products.push(list[i]));

  return {
    slug,
    name,
    heroUrl: null,
    subs: SUBS.map((s) => ({ ...s, thumbUrl: null })),
    products,
    types: TYPES,
  };
}
