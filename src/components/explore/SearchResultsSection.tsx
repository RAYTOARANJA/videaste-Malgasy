"use client";

import { useState } from "react";
import ProductCard from "./ProductCard";
import {
  applyFilters,
  DEFAULTS,
  type Category,
  type Filters,
  type Product,
} from "./searchResults";
import "./search-results.css";

type Props = {
  query: string;
  products: Product[];
  categories: Category[];
  isMadagascar: boolean;
};
type Option = [value: string, label: string];

function Select({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: Option[];
  onChange: (v: string) => void;
}) {
  return (
    <label className="xsr-field">
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </label>
  );
}

export default function SearchResultsSection({
  query,
  products,
  categories,
  isMadagascar,
}: Props) {
  const [f, setF] = useState<Filters>(DEFAULTS);
  const [page, setPage] = useState(1);
  const set = (patch: Partial<Filters>) => {
    setF((v) => ({ ...v, ...patch }));
    setPage(1);
  };

  const results = applyFilters(products, f, query, isMadagascar);
  const pages = Math.max(1, Math.ceil(results.length / 6));
  const current = Math.min(page, pages);
  const cats = categories.filter((c) =>
    products.some((p) => p.category_slug === c.slug)
  );
  const softwareCategories = cats.filter((category) =>
    /(after[-\\s]?effects|premiere[-\\s]?pro|davinci|final[-\\s]?cut|apple[-\\s]?motion|3ds[-\\s]?max|maya|cinema[-\\s]?4d|photoshop|lightroom|daz[-\\s]?3d)/i.test(
      category.title + " " + category.slug
    )
  );
  const subs = [
    ...new Set(
      products
        .filter((p) => (!f.category || p.category_slug === f.category) && (!f.software || p.category_slug === f.software))
        .map((p) => p.subcategory)
        .filter((s): s is string => !!s)
    ),
  ].sort((a, b) => a.localeCompare(b, "fr"));

  const chips: [string, Partial<Filters>][] = [];
  if (f.category)
    chips.push([
      cats.find((c) => c.slug === f.category)?.title ?? f.category,
      { category: "", sub: "" },
    ]);
  if (f.software) chips.push(["Logiciel : " + (softwareCategories.find((c) => c.slug === f.software)?.title ?? f.software), { software: "" }]);
  if (f.sub) chips.push([f.sub, { sub: "" }]);
  if (f.price !== "all")
    chips.push([f.price === "free" ? "Gratuit" : "Payant", { price: "all" }]);

  return (
    <section className="xsr-section" aria-label="Résultats de recherche">
      <div className="xsr-heading">
        <div>
          <span className="xsr-eyebrow">EXPLORER LES RESSOURCES</span>
          <h2>Résultats de recherche</h2>
        </div>
        <span className="xsr-count">
          {results.length} {results.length > 1 ? "résultats" : "résultat"}
        </span>
      </div>

      <div className="xsr-bar">
        <Select
          label="Catégorie"
          value={f.category}
          onChange={(v) => set({ category: v, sub: "" })}
          options={[
            ["", "Toutes les catégories"],
            ...cats.map((c): Option => [c.slug, c.title]),
          ]}
        />
        <Select
          label="Logiciel"
          value={f.software}
          onChange={(v) => set({ software: v, sub: "" })}
          options={[
            ["", "Tous les logiciels"],
            ...softwareCategories.map((c): Option => [c.slug, c.title]),
          ]}
        />
        <Select
          label="Sous-catégorie"
          value={f.sub}
          onChange={(v) => set({ sub: v })}
          options={[["", "Toutes"], ...subs.map((s): Option => [s, s])]}
        />
        <Select
          label="Prix"
          value={f.price}
          onChange={(v) => set({ price: v as Filters["price"] })}
          options={[
            ["all", "Tous les prix"],
            ["free", "Gratuit"],
            ["paid", "Payant"],
          ]}
        />
        <Select
          label="Trier par"
          value={f.sort}
          onChange={(v) => set({ sort: v as Filters["sort"] })}
          options={[
            ["relevance", "Pertinence"],
            ["recent", "Plus récents"],
            ["asc", "Prix croissant"],
            ["desc", "Prix décroissant"],
            ["name", "Nom A–Z"],
          ]}
        />
      </div>

      {chips.length > 0 && (
        <div className="xsr-chips">
          {chips.map(([label, patch]) => (
            <button
              key={label}
              className="xsr-btn xsr-chip"
              onClick={() => set(patch)}
              aria-label={`Retirer le filtre ${label}`}
            >
              {label} ×
            </button>
          ))}
          <button className="xsr-link" onClick={() => set(DEFAULTS)}>
            Réinitialiser les filtres
          </button>
        </div>
      )}

      {results.length ? (
        <div className="xsr-grid">
          {results
            .slice((current - 1) * 6, current * 6)
            .map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
        </div>
      ) : (
        <div className="xsr-empty">
          <h3>Aucun résultat trouvé</h3>
          <p>Essayez un autre mot-clé ou modifiez vos filtres.</p>
          <button className="xsr-btn" onClick={() => set(DEFAULTS)}>
            Effacer les filtres
          </button>
        </div>
      )}

      {results.length > 0 && (
        <nav className="xsr-pages" aria-label="Pages de résultats">
          <button
            className="xsr-btn"
            disabled={current === 1}
            onClick={() => setPage(current - 1)}
          >
            Précédent
          </button>
          <span>
            {current} / {pages}
          </span>
          <button
            className="xsr-btn"
            disabled={current === pages}
            onClick={() => setPage(current + 1)}
          >
            Suivant
          </button>
        </nav>
      )}
    </section>
  );
}
