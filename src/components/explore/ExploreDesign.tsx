/* eslint-disable @next/next/no-img-element */
import React from "react";
import Link from "next/link";
import "./explore.css";
import HeroCarousel from "./HeroCarousel";
import Marquee from "./Marquee";
import Media from "./Media";
import ScrollReveal from "./ScrollReveal";
import { Icon, MailIcon, PhoneIcon, PinIcon } from "./Icons";
import { defaultExploreContent } from "./defaults";
import type { ExploreContent } from "./types";


type DeepPartial<T> = { [K in keyof T]?: T[K] extends Array<infer U> ? U[] : T[K] extends object ? DeepPartial<T[K]> : T[K] };

function merge<T>(base: T, over?: DeepPartial<T>): T {
  if (!over) return base;
  const out: Record<string, unknown> = { ...(base as Record<string, unknown>) };
  for (const k of Object.keys(over)) {
    const v = (over as Record<string, unknown>)[k];
    const b = (base as Record<string, unknown>)[k];
    if (v === undefined || v === null) continue;
    out[k] = v && typeof v === "object" && !Array.isArray(v) && b && typeof b === "object" && !Array.isArray(b)
      ? merge(b, v as never)
      : v;
  }
  return out as T;
}

export type ExploreDesignProps = {
  /** Résultats de recherche affichés immédiatement sous le Hero. */
  results?: React.ReactNode;
  /** Paramètres dynamiques (admin). Tout champ absent retombe sur la valeur par défaut. */
  content?: DeepPartial<ExploreContent>;
};

const Pill = ({ href, label, light = false }: { href: string; label: string; light?: boolean }) => (
  <Link href={href || "#"} className={`xp-pill ${light ? "xp-pill--light" : ""}`}>
    <span>{label}</span>
  </Link>
);

export default function ExploreDesign({ content, results }: ExploreDesignProps) {
  const c = merge(defaultExploreContent, content);

  return (
    <main className="xp-root">
      <ScrollReveal />
      <div className="xp-home-return"><Link href="/"><span aria-hidden="true">←</span> Retour à l’accueil</Link></div>
      <HeroCarousel brand={c.brand} hero={c.hero} />
      {results}

      {/* À PROPOS */}
      <section className="xp-panel xp-about" data-section="about">
        <div className="xp-about__text">
          <h2 className="xp-h2">{c.about.title}</h2>
          <p className="xp-muted">{c.about.text}</p>
          <ul className="xp-features">
            {c.about.features.map((f, i) => (
              <li key={i}>
                <span className="xp-features__icon"><Icon name={f.icon} /></span>
                <b>{f.title}</b>
                <span className="xp-muted">{f.text}</span>
              </li>
            ))}
          </ul>
          <Pill href={c.about.button.href} label={c.about.button.label} />
        </div>
        <div className="xp-about__media">
          <Media url={c.about.imageUrl} alt="" className="xp-about__img" />
          <div className="xp-glass xp-about__badge">
            <small>{c.about.badgeLabel}</small>
            <b>{c.about.badgeValue}</b>
            <span>{c.about.badgeText}</span>
          </div>
        </div>
      </section>

      {/* SERVICES */}
      <section className="xp-panel xp-services" data-section="services">
        <h2 className="xp-h2 xp-services__title">{c.services.title}</h2>
        <div className="xp-services__grid">
          {c.services.items.map((s, i) => (
            <div className="xp-service" key={s.id || i}>
              <Media url={s.videoUrl || s.imageUrl} alt="" className="xp-service__media" />
            </div>
          ))}
        </div>
      </section>

      {/* GALERIES — images seules, défilement horizontal configurable */}
      {(c.gallery.sections?.length ? c.gallery.sections : [{ id: "gallery-default", eyebrow: undefined, title: c.gallery.title, description: undefined, caption: undefined, imageUrls: c.gallery.items.map((item) => item.imageUrl), speedSeconds: c.gallery.speedSeconds, direction: "left" as const }]).map((gallery) => (
        <section className="xp-panel xp-gallery" data-section="gallery" key={gallery.id}>
          {gallery.eyebrow ? <span className="xp-eyebrow">{gallery.eyebrow}</span> : null}
          <h2 className="xp-h2 xp-gallery__title">{gallery.title}</h2>
          {gallery.description ? <p className="xp-muted">{gallery.description}</p> : null}
          <Marquee direction={gallery.direction || "left"} seconds={gallery.speedSeconds || c.gallery.speedSeconds} label={gallery.title}>
            {(gallery.imageUrls || []).map((url, index) => (
              <figure className="xp-frame" key={gallery.id + "-" + index}>
                <img src={url} alt={gallery.caption || ""} loading="lazy" draggable={false} />
              </figure>
            ))}
          </Marquee>
          {gallery.caption ? <p className="xp-muted">{gallery.caption}</p> : null}
        </section>
      ))}

      {/* SOUS-CATÉGORIES — cadres cliquables, infini vers la droite */}
      <section className="xp-panel xp-subs" data-section="subcategories">
        <div className="xp-subs__head">
          <div>
            <h2 className="xp-h2">{c.subcategories.title}</h2>
            {c.subcategories.text && <p className="xp-muted">{c.subcategories.text}</p>}
          </div>

        </div>
        <Marquee direction={c.subcategories.direction || "right"} seconds={(c.subcategories.speedSeconds || 40) * 1.7} label={c.subcategories.title}>
          {c.subcategories.items.map((s) => (
            <Link href={s.href || "#"} className="xp-frame xp-frame--link" key={s.id}>
              <Media url={s.mediaUrl} alt={s.title} />
              <span className="xp-frame__title">{s.title}</span>
            </Link>
          ))}
        </Marquee>
      </section>

      {/* PRODUIT EN VEDETTE */}
      <section className="xp-panel xp-featured" data-section="featured">
        <div className="xp-featured__text">
          {c.featured.eyebrow && <span className="xp-eyebrow">{c.featured.eyebrow}</span>}
          <h2 className="xp-h2">{c.featured.title}</h2>
          <p className="xp-muted">{c.featured.description}</p>
          <ul className="xp-details">
            {c.featured.details.map((d, i) => (
              <li key={i}><PinIcon /> {d}</li>
            ))}
          </ul>
          <Pill href={c.featured.href} label={c.featured.buttonLabel} />
        </div>
        <div className="xp-featured__media">
          <Media url={c.featured.mediaUrl} alt={c.featured.title} className="xp-featured__asset" />
          {c.featured.price ? (
            <div className="xp-glass xp-featured__price" aria-label={c.featured.isFree ? `Accès gratuit : ${c.featured.price}` : `Prix du produit : ${c.featured.price}`}>
              {c.featured.isFree ? <><small>ACCÈS GRATUIT</small><b style={{color:c.featured.freeColor||"#ffdb00",fontFamily:c.featured.freeFont||"Arial, sans-serif",fontSize:c.featured.freeSize||13,textTransform:"uppercase"}}>{c.featured.price}</b></> : <div className="xp-featured__price-row"><span className="xp-featured__crown" role="img" aria-label="Produit premium">👑</span><b>{c.featured.price}</b></div>}
            </div>
          ) : null}
        </div>
      </section>

      {/* TÉMOIGNAGE */}
      <section className="xp-panel xp-quote" data-section="quote">
        <h2 className="xp-h2 xp-quote__title">{c.quote.title}</h2>
        <figure className="xp-quote__card">
          <span className="xp-quote__mark" aria-hidden>“</span>
          <blockquote>
            <p>{c.quote.text}</p>
            <div className="xp-stars" aria-label={c.quote.rating}>
              <span>★★★★★</span> <small>{c.quote.rating}</small>
            </div>
          </blockquote>
          <figcaption>
            <span><b>{c.quote.author}</b><small>{c.quote.place}</small></span>
            {c.quote.avatarUrl ? <img className="xp-quote__avatar" src={c.quote.avatarUrl} alt="" /> : null}
          </figcaption>
        </figure>
      </section>

      {/* CONTACT */}
      <section className="xp-panel xp-contact" data-section="contact">
        <div className="xp-contact__text">
          <h2 className="xp-h2">{c.contact.title}</h2>
          <p className="xp-muted">{c.contact.text}</p>
          <div className="xp-contact__lines">
            {c.contact.phone ? <a href={`tel:${c.contact.phone.replace(/\s/g, "")}`}><PhoneIcon /><span>{c.contact.phone}</span></a> : null}
            <a href={`mailto:${c.contact.email}`}><MailIcon /><span>{c.contact.email}</span></a>
            <p><PinIcon /><span>{c.contact.address}</span></p>
          </div>
        </div>
        <div className="xp-contact__media">
          <Media url={c.contact.videoUrl} alt="" />
          <Link href={c.contact.button.href || "#"} className="xp-pill xp-pill--light xp-contact__cta">
            <span>{c.contact.button.label}</span>
          </Link>
        </div>
      </section>

      {/* PIED DE PAGE */}
      <footer className="xp-footer" data-section="footer">
        <span>{c.brand.siteName}</span>
        <span>{c.footer.copyright}</span>
        <nav>
          {c.footer.links.map((l, i) => (
            <Link href={l.href || "#"} key={i}>{l.label}</Link>
          ))}
        </nav>
      </footer>
    </main>
  );
}
