"use client";

/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import CategoryMedia from "@/components/CategoryMedia";
import type { CategoryData, CategoryProduct } from "@/lib/category-data";
import "./CategoryPage.css";

const PAGE_SIZE = 6;

type Tx = (key: string, fallback: string) => string;

const clamp = (value: string, min: number, max: number, fallback: number) =>
  Math.min(max, Math.max(min, Number(value) || fallback));

/** Les anciennes couleurs jaunes enregistrées dans l'admin sont remplacées par du blanc. */
const neutralColor = (value: string) =>
  /yellow|gold|#ffdb00|#ffd[0-9a-f]{3}|#ff[ef][0-9a-f]{2}/i.test(value) ? "#ffffff" : value;

function ProductCard({ product, index, tx }: { product: CategoryProduct; index: number; tx: Tx }) {
  const [active, setActive] = useState(false);
  return (
    <Link
      href={product.href}
      className="emc-card emc-shine"
      style={{ animationDelay: `${index * 80}ms` }}
      onMouseEnter={() => setActive(true)}
      onMouseLeave={() => setActive(false)}
      onFocus={() => setActive(true)}
      onBlur={() => setActive(false)}
    >
      <CategoryMedia url={product.videoUrl} poster={product.thumbUrl} title={product.name} active={active} />
      <span className="emc-fade" />
      <span
        className="emc-badge emc-glass"
        style={product.isFree ? { color: neutralColor(product.freeColor), fontFamily: product.freeFont, fontSize: product.freeSize } : undefined}
      >
        {product.isFree ? product.freeLabel : "PREMIUM"}
      </span>
      <span className="emc-card-body">
        <b>{product.name}</b>
        <span className="emc-card-meta">
          {product.author} · {tx("ref_duration_label", "Durée")} {product.duration}
        </span>
        {product.description ? <span className="emc-card-desc">{product.description}</span> : null}
        <span className="emc-card-foot">
          <span>
            <small>{tx("ref_price_label", "Prix")}</small> {product.price}
          </span>
          <span className="emc-pill emc-glass">{tx("ref_product_button", "Voir le produit")}</span>
        </span>
      </span>
    </Link>
  );
}

export default function CategoryPage({ data, initialSubcategory, initialSearch }: { data: CategoryData; initialSubcategory?: string; initialSearch?: string }) {
  const [sub, setSub] = useState<string | null>(initialSubcategory ?? null);
  const [type, setType] = useState("Tous");
  const [page, setPage] = useState(0);
  const [term, setTerm] = useState(initialSearch ?? "");
  const [subTerm, setSubTerm] = useState("");
  const rail = useRef<HTMLDivElement>(null);
  const halted = useRef(false);
  const drag = useRef<{ x: number; left: number } | null>(null);
  const moved = useRef(false);

  const tx: Tx = (key, fallback) => {
    const value = data.texts?.[key];
    if (typeof value !== "string" || !value.trim()) return fallback;
    return value.replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").trim();
  };

  const filtered = useMemo(
    () =>
      data.products.filter(
        (p) =>
          (sub === null || p.subId === sub) &&
          (type === "Tous" || p.type === type) &&
          p.name.toLowerCase().includes(term.toLowerCase())
      ),
    [data.products, sub, type, term]
  );
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages - 1);
  const visible = filtered.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE);
  const activeSub = data.subs.find((s) => s.id === sub) ?? null;
  const shownSubs = data.subs.filter((s) => s.name.toLowerCase().includes(subTerm.toLowerCase()));
  const initials = data.name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();

  // Conserve la recherche (q) et la sous-catégorie dans l'URL
  useEffect(() => {
    const url = new URL(window.location.href);
    if (term) url.searchParams.set("q", term);
    else url.searchParams.delete("q");
    if (sub) url.searchParams.set("subcategory", sub);
    else url.searchParams.delete("subcategory");
    window.history.replaceState(window.history.state, "", url);
  }, [term, sub]);

  // Défilement automatique doux, arrêté dès que le client touche au carrousel
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let direction = 1;
    const timer = window.setInterval(() => {
      const el = rail.current;
      if (!el || halted.current || el.scrollWidth <= el.clientWidth) return;
      if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 2) direction = -1;
      if (el.scrollLeft <= 0) direction = 1;
      el.scrollLeft += direction;
    }, 30);
    return () => window.clearInterval(timer);
  }, []);

  const halt = () => {
    halted.current = true;
  };
  const scrollRail = (direction: number) => {
    halt();
    rail.current?.scrollBy({ left: direction * 320, behavior: "smooth" });
  };
  // Glisser à la souris (au doigt, le défilement natif du téléphone s'applique)
  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    halt();
    moved.current = false;
    if (e.pointerType === "mouse" && e.button === 0) drag.current = { x: e.clientX, left: e.currentTarget.scrollLeft };
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    const dx = e.clientX - drag.current.x;
    if (Math.abs(dx) > 5) moved.current = true;
    e.currentTarget.scrollLeft = drag.current.left - dx;
  };
  const onUp = () => {
    drag.current = null;
  };

  const chooseSub = (id: string | null) => {
    halt();
    setSub(id);
    setType("Tous");
    setPage(0);
  };
  const reset = () => {
    chooseSub(null);
    setTerm("");
    setSubTerm("");
  };

  return (
    <div id="emc">
      <header className="emc-top">
        <Link
          href="/"
          className="emc-brand"
          style={{
            fontSize: clamp(tx("ref_logo_font_size", ""), 8, 40, 18),
            letterSpacing: clamp(tx("ref_logo_letter_spacing", ""), -2, 12, 0),
          }}
        >
          {data.logoUrl ? <img src={data.logoUrl} alt="" /> : null}
          <span>{tx("ref_logo_name", `${tx("ref_logo_top", "Edit")} ${tx("ref_logo_bottom", "Market")}`)}</span>
        </Link>
        <nav>
          <Link href="/" className="emc-pill emc-glass">{tx("ref_nav_home", "Accueil")}</Link>
          <Link href="/explore" className="emc-pill emc-glass emc-on">{tx("ref_nav_explorer", "Explorer")}</Link>
        </nav>
      </header>

      <section className="emc-hero">
        <div className="emc-identity">
          <div className="emc-emblem">
            <i />
            <span>{data.categoryLogoUrl ? <img src={data.categoryLogoUrl} alt={data.name} /> : initials}</span>
          </div>
          <div>
            <div className="emc-crumb">
              <Link href="/explore">{tx("ref_nav_explorer", "Explorer")}</Link> / {data.name}
            </div>
            <h1>{data.name}</h1>
            {data.description ? <p>{data.description}</p> : null}
          </div>
        </div>
        <div className="emc-screen">
          <CategoryMedia url={data.heroUrl} title={data.name} always />
        </div>
      </section>

      {data.subs.length > 0 && (
        <section>
          <div className="emc-head">
            <h2>{tx("ref_subcategories_title", "Sous-catégories")}</h2>
            <input
              type="search"
              value={subTerm}
              onChange={(e) => { halt(); setSubTerm(e.target.value); }}
              placeholder={tx("ref_sub_search", "Chercher…")}
              aria-label="Chercher une sous-catégorie"
            />
            <button type="button" className="emc-arrow" onClick={() => scrollRail(-1)} aria-label="Défiler à gauche">‹</button>
            <button type="button" className="emc-arrow" onClick={() => scrollRail(1)} aria-label="Défiler à droite">›</button>
          </div>
          <div
            className="emc-rail"
            ref={rail}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerLeave={onUp}
            onWheel={halt}
            onTouchStart={halt}
            onFocus={halt}
          >
            {shownSubs.map((s, i) => (
              <button
                key={s.id}
                type="button"
                className={`emc-sub emc-shine${s.id === sub ? " emc-on" : ""}`}
                style={{ animationDelay: `${i * 80}ms` }}
                aria-pressed={s.id === sub}
                onClick={() => { if (!moved.current) chooseSub(s.id === sub ? null : s.id); }}
              >
                <CategoryMedia url={s.mediaUrl} poster={s.thumbUrl} title={s.name} />
                <span className="emc-fade" />
                <b>{s.name}</b>
                <span className="emc-tag emc-glass">{s.id === sub ? "✓" : tx("ref_view_button", "Voir")}</span>
              </button>
            ))}
            {shownSubs.length === 0 && <p>Aucune sous-catégorie trouvée.</p>}
          </div>
        </section>
      )}

      <div className="emc-tools">
        <div className="emc-chips">
          {["Tous", ...data.types].map((t) => (
            <button key={t} type="button" className={`emc-pill${t === type ? " emc-on" : ""}`} aria-pressed={t === type} onClick={() => { setType(t); setPage(0); }}>
              {t === "Tous" ? tx("ref_all_filter", "Tous") : t}
            </button>
          ))}
          <button type="button" className="emc-pill" onClick={reset}>{tx("ref_filter_button", "Réinitialiser")}</button>
        </div>
        <input
          type="search"
          value={term}
          onChange={(e) => { setTerm(e.target.value); setPage(0); }}
          placeholder={tx("ref_search_placeholder", "Rechercher une vidéo")}
          aria-label={tx("ref_search_placeholder", "Rechercher une vidéo")}
        />
      </div>

      <section>
        <div className="emc-head">
          <h2>{activeSub ? activeSub.name : tx("ref_recent_title", "Produits récents")}</h2>
          {activeSub && (
            <button type="button" className="emc-pill" onClick={() => chooseSub(null)}>{tx("ref_show_all", "Tout afficher")}</button>
          )}
        </div>
        <div className="emc-grid" key={`${sub}-${type}-${current}`}>
          {visible.map((p, i) => (
            <ProductCard key={p.id} product={p} index={i} tx={tx} />
          ))}
        </div>
        {visible.length === 0 && <p>{tx("ref_empty_products", "Aucun produit ici pour le moment. Essaie un autre filtre.")}</p>}
      </section>

      <div className="emc-pager">
        <button type="button" className="emc-pill" disabled={current === 0} onClick={() => setPage(current - 1)}>{tx("ref_previous", "Précédent")}</button>
        <span>{current + 1} / {pages}</span>
        <button type="button" className="emc-pill" disabled={current >= pages - 1} onClick={() => setPage(current + 1)}>{tx("ref_next", "Suivant")}</button>
      </div>
    </div>
  );
}
