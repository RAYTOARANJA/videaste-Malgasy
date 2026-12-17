"use client";

/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CategoryData } from "@/lib/category-data";
import { mediaFromUrl } from "@/lib/media";
import "./CategoryPage.css";
import SearchBar from "@/components/SearchBar";

const PAGE_SIZE = 6;

// Dégradés de secours quand aucune image n'a été uploadée
const GRADS = [
  "linear-gradient(145deg,#303030 0%,#111111 58%,#050505 100%)",
  "linear-gradient(135deg,#262626 0%,#151515 52%,#080808 100%)",
  "linear-gradient(135deg,#383838 0%,#191919 48%,#090909 100%)",
  "linear-gradient(145deg,#202020 0%,#0b0b0b 62%,#303030 100%)",
  "linear-gradient(135deg,#292929 0%,#101010 58%,#050505 100%)",
  "linear-gradient(135deg,#343434 0%,#171717 55%,#080808 100%)",
];
const SUB_GRADS = [
  "linear-gradient(135deg,#252525 0%,#111111 62%,#050505 100%)",
  "linear-gradient(135deg,#303030 0%,#151515 55%,#080808 100%)",
  "linear-gradient(135deg,#202020 0%,#090909 62%,#292929 100%)",
  "linear-gradient(135deg,#383838 0%,#171717 55%,#080808 100%)",
  "linear-gradient(135deg,#292929 0%,#101010 60%,#050505 100%)",
  "linear-gradient(135deg,#343434 0%,#141414 58%,#070707 100%)",
];
const cssUrl = (u: string) => `url("${u.replace(/"/g, "%22")}")`;

const NAV: { key: string; label: string; href: string; icon: string; on?: boolean }[] = [
  { key: "ref_nav_home", label: "Accueil", href: "/", icon: "M3 11l9-8 9 8v10H3z" },
  { key: "ref_nav_explorer", label: "Explorer", href: "/explore", icon: "M5 21V10M12 21V4M19 21v-8" },
];


export default function CategoryPage({ data, initialSubcategory, initialSearch }: { data: CategoryData; initialSubcategory?: string; initialSearch?: string }) {
  const [sub, setSub] = useState<string | null>(initialSubcategory ?? null);
  const [type, setType] = useState("Tous");
  const [page, setPage] = useState(0);
  const [term, setTerm] = useState(initialSearch ?? "");
  const [fading, setFading] = useState(false);
  const [railOpen, setRailOpen] = useState(false);
  const subsRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  // Produits filtrés : sous-catégorie (si choisie) + type + recherche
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
  const visible = filtered.slice(current * PAGE_SIZE, current * PAGE_SIZE + PAGE_SIZE);
  const activeSub = data.subs.find((s) => s.id === sub) ?? null;

  // Fondu doux quand le contenu de la grille change
  const swap = useCallback((fn: () => void) => {
    setFading(true);
    window.setTimeout(() => {
      fn();
      setFading(false);
    }, 280);
  }, []);

  // Animation de scroll des sous-catégories : la carte au centre grossit
  const fx = useCallback(() => {
    const box = subsRef.current;
    if (!box) return;
    const r = box.getBoundingClientRect();
    const c = r.top + r.height / 2;
    box.querySelectorAll<HTMLElement>(".sub").forEach((el) => {
      const b = el.getBoundingClientRect();
      const d = Math.min(1, Math.abs(b.top + b.height / 2 - c) / (r.height / 1.6));
      el.style.transform = `scale(${1 - d * 0.14})`;
      el.style.opacity = String(1 - d * 0.5);
    });
  }, []);
  useEffect(() => {
    fx();
    window.addEventListener("resize", fx);
    return () => window.removeEventListener("resize", fx);
  }, [fx, data.subs, sub]);

  const media = mediaFromUrl(data.heroUrl);
  const handle = "@" + data.name.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "");
  const tx = (key: string, fallback: string) => {
    const value = data.texts?.[key];
    if (typeof value !== "string" || !value.trim()) return fallback;
    return value.replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").trim();
  };
  const packMedia = mediaFromUrl(tx("ref_pack_media", ""));
  const safeFreeColor = (value: string) => {
    const color = value.trim().toLowerCase();
    if (/yellow|gold|#ffdb00|#ffd[0-9a-f]{3}|#ff[ef][0-9a-f]{2}/i.test(color)) {
      return "rgba(255,255,255,.16)";
    }
    return value;
  };

  return (
    <div className="cat-page">
      <div className="shell">
        <aside className={`side${railOpen ? " open" : ""}`}>
          <button
            className="rail-toggle"
            type="button"
            aria-label={railOpen ? "Réduire le menu" : "Développer le menu"}
            aria-expanded={railOpen}
            onClick={() => setRailOpen((open) => !open)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3" /><path d="M9 4v16" /></svg>
          </button>
          <div className="logo" style={{ fontSize: `${Math.min(40, Math.max(8, Number(tx("ref_logo_font_size", "15")) || 15))}px`, letterSpacing: `${Math.min(12, Math.max(-2, Number(tx("ref_logo_letter_spacing", "0")) || 0))}px`, maxWidth: "100%" }}>{data.logoUrl ? <img src={data.logoUrl} alt={tx("ref_logo_name", "Edit Market")} className="logo-image" /> : <i />}<span>{tx("ref_logo_name", `${tx("ref_logo_top", "Edit")} ${tx("ref_logo_bottom", "Market")}`)}</span></div>
          {NAV.map((n) => (
            <Link key={n.label} href={n.href} className={`nav${n.on ? " on" : ""}`}>
              <svg viewBox="0 0 24 24"><path d={n.icon} /></svg>
              <span>{tx(n.key, n.label)}</span>
            </Link>
          ))}
        </aside>

        <section className="main">
          <div className="hero">
            <div className="stars" />
            {media.type === "image" && <img className="bg" src={media.src} alt="" />}
            {media.type === "video" && <video className="bg" src={media.src} autoPlay muted loop playsInline />}
            {media.type === "embed" && <iframe className="bg" src={media.src} allow="autoplay" title={data.name} />}
            <div className="hero-copy">
              <h1>{data.name}</h1>
              {data.description ? <p>{data.description}</p> : null}
            </div>
          </div>

          <SearchBar
            placeholder={tx("ref_search_placeholder", "Rechercher une vidéo")}
            submitLabel={tx("ref_search_submit", "Rechercher")}
            value={term}
            onQueryChange={(value) => { setTerm(value); setPage(0); }}
          />

          <h2 className="t">
            {activeSub ? activeSub.name : tx("ref_recent_title", "Produits récents")}
            {activeSub && (
              <button className="rs" onClick={() => swap(() => { setSub(null); setPage(0); })}>
                {tx("ref_show_all", "Tout afficher")}
              </button>
            )}
          </h2>

          <div className="chips">
            {["Tous", ...data.types].map((t) => (
              <button key={t} className={`chip${t === type ? " on" : ""}`} onClick={() => swap(() => { setType(t); setPage(0); })}>
                {t === "Tous" ? tx("ref_all_filter", "Tous") : t}
              </button>
            ))}
            <button className="chip f" type="button" onClick={() => swap(() => { setSub(null); setType("Tous"); setTerm(""); setPage(0); })}>
              <svg width="9" height="9" viewBox="0 0 24 24" fill="#111"><path d="M3 4h18l-7 9v7l-4-2v-5z" /></svg>
              {tx("ref_filter_button", "Filtre")}
            </button>
          </div>

          <div ref={gridRef} key={`${sub}-${type}-${current}`} className={`grid${fading ? " out" : ""}`}>
            {visible.length === 0 && (
              <p style={{ gridColumn: "1/-1", fontSize: 11, padding: "20px 0" }}>
                {tx("ref_empty_products", "Aucun produit ici pour le moment. Essaie un autre filtre.")}
              </p>
            )}
            {visible.map((p, i) => (
              <Link key={p.id} href={p.href} className="card" style={{ animationDelay: `${i * 70}ms`, display: "block", color: "inherit", textDecoration: "none" }}>
                <div className="th" style={{position:"relative"}}>
                  <b style={{ background: p.thumbUrl ? `${cssUrl(p.thumbUrl)} center/cover` : GRADS[(i + current) % GRADS.length] }} />
                  <div className="play" />
                  <span style={{position:"absolute",top:9,right:9,zIndex:3,padding:"5px 9px",borderRadius:6,background:p.isFree?safeFreeColor(p.freeColor):"rgba(255,255,255,.14)",color:p.isFree?safeFreeColor(p.freeColor)==="rgba(255,255,255,.16)"?"#fff":p.freeColor:"#fff",fontFamily:p.isFree?p.freeFont:"Arial, sans-serif",fontSize:p.isFree?p.freeSize:11,fontWeight:900,letterSpacing:".07em",textTransform:"uppercase",boxShadow:"0 3px 14px rgba(0,0,0,.35)"}}>{p.isFree?p.freeLabel:"👑 PREMIUM"}</span>
                </div>
                <div className="cb">
                  <div className="av" style={{ background: `hsl(${(p.name.length * 47 + i * 61) % 360} 70% 55%)` }} />
                  <div className="au">{p.author}</div>
                  <h3>{p.name}</h3>
                  <div className="meta">
                    <span>{tx("ref_price_label", "Prix")}<strong>{p.price}</strong></span>
                    <span>{tx("ref_duration_label", "Durée")}<strong>{p.duration}</strong></span>
                  </div>
                </div>
              </Link>
            ))}
          </div>

          <div className="pager">
            <button disabled={current === 0} onClick={() => swap(() => setPage(current - 1))}>{tx("ref_previous", "Précédent")}</button>
            <span>{current + 1} / {pages}</span>
            <button disabled={current >= pages - 1} onClick={() => swap(() => setPage(current + 1))}>{tx("ref_next", "Suivant")}</button>
          </div>
        </section>

        <aside className="panel" id="subcategories">
          <div className="who">
            <div className="pic" />
            <h4>{data.name}</h4>
            <p>{handle}</p>
            <div className="ic">
              <i title={tx("ref_icon_favorites", "Favoris")}><svg viewBox="0 0 24 24"><path d="M12 21s-8-5-8-11a4.5 4.5 0 018-2.5A4.5 4.5 0 0120 10c0 6-8 11-8 11z" /></svg></i>
              <i title={tx("ref_icon_share", "Partager")}><svg viewBox="0 0 24 24"><path d="M4 12v7h16v-7M12 3v12M7 8l5-5 5 5" /></svg></i>
              <i title={tx("ref_icon_alerts", "Alertes")}><svg viewBox="0 0 24 24"><path d="M6 17V11a6 6 0 0112 0v6l2 2H4zM10 21h4" /></svg></i>
            </div>
          </div>
          <div className="feat">
            {packMedia.type === "image" && <img className="feat-media" src={packMedia.src} alt="" />}
            {packMedia.type === "video" && <video className="feat-media" src={packMedia.src} autoPlay muted loop playsInline />}
            {packMedia.type === "embed" && <iframe className="feat-media" src={packMedia.src} allow="autoplay; fullscreen" title={tx("ref_pack_title", "Nouveautés de la semaine")} />}
            <div className="feat-overlay" />
            <small style={{ fontSize: `${Math.min(24, Math.max(6, Number(tx("ref_pack_label_size", "7")) || 7))}px` }}>{tx("ref_pack_label", "Pack du moment")}</small>
            <b style={{ fontSize: `${Math.min(28, Math.max(6, Number(tx("ref_pack_title_size", "7")) || 7))}px` }}>{tx("ref_pack_title", "Nouveautés de la semaine")}</b>
          </div>
          <h5>{tx("ref_subcategories_title", "Sous-catégories")}</h5>
          <div className="subs" ref={subsRef} onScroll={() => requestAnimationFrame(fx)}>
            {data.subs.map((s, i) => {
              const bg = s.thumbUrl ? cssUrl(s.thumbUrl) : SUB_GRADS[i % SUB_GRADS.length];
              return (
                <button
                  key={s.id}
                  type="button"
                  className={`sub${s.id === sub ? " on" : ""}`}
                  style={{ border: 0, textAlign: "left", font: "inherit" }}
                  onClick={() => swap(() => { setSub(s.id === sub ? null : s.id); setType("Tous"); setPage(0); })}
                >
                  <div className="im" style={{ backgroundImage: bg }} />
                  <i className="av" style={{ backgroundImage: s.avatarUrl ? cssUrl(s.avatarUrl) : bg }} />
                  <span>{s.name}</span>
                  <em className="go">{tx("ref_view_button", "Voir")}</em>
                </button>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
}
