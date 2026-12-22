// src/components/explore/searchResults.ts
export type Product = {
  id: string;
  name: string;
  description: string | null;
  image_url: string | null;
  preview_image_url: string | null;
  price_ariary: number | null;
  price_eur_cents: number | null;
  is_free: boolean;
  category_slug: string | null;
  subcategory: string | null;
  created_at: string;
  category_title: string;
  price_label: string;
};

export type Category = { slug: string; title: string };
export type Filters = {
  category: string;
  software: string;
  sub: string;
  price: "all" | "free" | "paid";
  sort: Sort;
};
export type Sort = "relevance" | "recent" | "asc" | "desc" | "name";

export const DEFAULTS: Filters = {
  category: "",
  software: "",
  sub: "",
  price: "all",
  sort: "relevance",
};

const norm = (s: string | null | undefined) =>
  (s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export function applyFilters(
  list: Product[],
  f: Filters,
  query: string,
  mg: boolean
) {
  const q = norm(query.trim());
  const score = (p: Product) =>
    (norm(p.name).includes(q) ? 4 : 0) +
    (norm(p.subcategory).includes(q) ? 2 : 0) +
    (norm(p.category_title).includes(q) ? 2 : 0) +
    (norm(p.description).includes(q) ? 1 : 0);

  const price = (p: Product) =>
    p.is_free ? 0 : (mg ? p.price_ariary : p.price_eur_cents) ?? Infinity;

  const out = list.filter(
    (p) =>
      (!f.category || p.category_slug === f.category) &&
      (!f.software || p.category_slug === f.software) &&
      (!f.sub || p.subcategory === f.sub) &&
      (f.price === "all" || p.is_free === (f.price === "free"))
  );

  return out.sort((a, b) => {
    if (f.sort === "recent") return b.created_at.localeCompare(a.created_at);
    if (f.sort === "asc") return price(a) - price(b);
    if (f.sort === "desc") {
      const pa = price(a);
      const pb = price(b);
      if (pa === pb) return 0;
      if (pa === Infinity) return 1;
      if (pb === Infinity) return -1;
      return pb - pa;
    }
    if (f.sort === "name") return a.name.localeCompare(b.name, "fr");
    return q ? score(b) - score(a) : 0;
  });
}
