"use client";

import { useEffect, useState, type CSSProperties, type FormEvent, type ReactNode } from "react";
import "./CinemaHome.css";
import { HomeMediaSlot } from "./HomeMediaSlot";
import {
  ChevronDownIcon,
  CloseIcon,
  FeatureIcon,
  GlobeIcon,
  MenuIcon,
  PlayIcon,
  SearchIcon,
  StarIcon,
} from "./HomeIcons";
import { resolveHomeContent, type HomeCard, type HomeSettingsInput } from "./homeTypes";

/**
 * Propriétés de CinemaHome — identiques à l'intégration actuelle (settings, products, brandName),
 * plus quelques propriétés OPTIONNELLES pour l'intégrateur.
 */
export interface CinemaHomeProps {
  /** Réglages de la page d'accueil (clés plates `home_*`, voir 04_HOME_INTEGRATION_GUIDE.txt). */
  settings?: HomeSettingsInput;
  /** Reçu pour compatibilité. Ce design (écran d'accueil) n'affiche pas les produits. */
  products?: ReadonlyArray<unknown>;
  /** Nom du site (utilisé si `home_brand_name` n'est pas renseigné dans les réglages). */
  brandName?: string;
  /** Optionnel : affichage des liens YouTube / Vimeo (renvoyer une <iframe>). */
  renderEmbed?: (url: string, slotId: string) => ReactNode;
  /** Optionnel : actions des boutons qui n'ont pas de lien (recherche, langue, vidéo). */
  onSearchClick?: () => void;
  onLanguageClick?: () => void;
  onWatchClick?: () => void;
}

/** Fond de secours animé (affiché tant qu'aucun fond n'est collé dans l'administration). */
function BackgroundFallback() {
  return (
    <div className="emh-bg__fallback" aria-hidden="true">
      <span className="emh-bg__glow emh-bg__glow--a" />
      <span className="emh-bg__glow emh-bg__glow--b" />
      <span className="emh-bg__glow emh-bg__glow--c" />
      <span className="emh-bg__grain" />
    </div>
  );
}

/** Carte du carrousel. `hidden` = copie dupliquée pour la boucle infinie. */
function DestinationCard({
  card,
  index,
  duplicate,
  renderEmbed,
}: {
  card: HomeCard;
  index: number;
  duplicate: boolean;
  renderEmbed?: CinemaHomeProps["renderEmbed"];
}) {
  const style = { "--emh-hue": 168 + index * 34 } as CSSProperties;
  return (
    <article
      className="emh-card"
      style={style}
      data-home-card={card.id}
      aria-hidden={duplicate ? true : undefined}
    >
      {/* Emplacement média propre à ce cadre : image / MP4 / WebM par URL */}
      <HomeMediaSlot
        slotId={card.id}
        variant="card"
        url={card.mediaUrl}
        renderEmbed={renderEmbed}
      >
        <span className="emh-card__placeholder" />
      </HomeMediaSlot>
      <span className="emh-card__shade" aria-hidden="true" />
      <div className="emh-card__body">
        <div className="emh-card__texts">
          <h3 className="emh-card__title" data-home-text={`${card.id}-title`}>
            {card.title}
          </h3>
          <p className="emh-card__subtitle" data-home-text={`${card.id}-subtitle`}>
            {card.subtitle}
          </p>
        </div>
        <span className="emh-card__rating" data-home-text={`${card.id}-rating`}>
          <StarIcon className="emh-card__star" />
          {card.rating}
        </span>
      </div>
    </article>
  );
}

export default function CinemaHome({
  settings,
  brandName,
  renderEmbed,
  onSearchClick,
  onLanguageClick,
  onWatchClick,
}: CinemaHomeProps) {
  const content = resolveHomeContent(settings, brandName);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchValue, setSearchValue] = useState("");
  const [languageOpen, setLanguageOpen] = useState(false);
  const [selectedLocale, setSelectedLocale] = useState(String(settings?.home_locale || "fr"));
  const languages = [{code:"fr",flag:"🇫🇷",label:"Français"},{code:"en",flag:"🇬🇧",label:"English"},{code:"mg",flag:"🇲🇬",label:"Malagasy"},{code:"es",flag:"🇪🇸",label:"Español"},{code:"de",flag:"🇩🇪",label:"Deutsch"},{code:"pt",flag:"🇵🇹",label:"Português"}];
  useEffect(() => {
    const saved = document.cookie.split("; ").find((item) => item.startsWith("emp_locale="))?.split("=")[1];
    if (saved && languages.some((item) => item.code === saved)) setSelectedLocale(saved);
  }, []);
  function chooseLanguage(code: string) {
    setSelectedLocale(code);
    document.cookie = `emp_locale=${code}; Path=/; Max-Age=31536000; SameSite=Lax`;
    setLanguageOpen(false);
    window.location.reload();
  }
  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = searchValue.trim();
    if (query) window.location.href = `/explore?q=${encodeURIComponent(query)}`;
  }

  const titleLines = content.title.split(/\r?\n/).filter((line) => line.trim().length > 0);



  return (
    <section className="emh-home" data-home-root="cinema-home" aria-label={content.brandName}>
      {/* ───────── 1. GRAND ARRIÈRE-PLAN (emplacement indépendant) ───────── */}
      <div className="emh-bg" aria-hidden="true">
        <HomeMediaSlot
          slotId="background"
          variant="background"
          url={content.backgroundUrl}
          renderEmbed={renderEmbed}
        >
          <BackgroundFallback />
        </HomeMediaSlot>
      </div>
      <div className="emh-bg__shade" aria-hidden="true" />

      {/* ───────── 2. EN-TÊTE ───────── */}
      <header className="emh-header">
        <a className="emh-brand" href="/" data-home-action="brand" aria-label={content.brandName}>
          {/* Emplacement du logo : image par URL (masqué si vide) */}
          {content.logoUrl ? (
            <HomeMediaSlot slotId="logo" variant="logo" url={content.logoUrl} alt="" />
          ) : null}
          <span className="emh-brand__name" data-home-text="brand-name">
            {content.brandName}
          </span>
        </a>

        <nav className="emh-nav" aria-label="Navigation principale">
          {content.nav.map((item) => (
            <a
              key={item.id}
              className="emh-nav__link"
              href={item.href}
              data-home-action={item.id}
              data-home-text={`${item.id}-label`}
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="emh-tools">
          <button
            type="button"
            className="emh-iconbtn"
            data-home-action="search"
            aria-label={content.searchLabel}
            onClick={() => { if (onSearchClick) onSearchClick(); else setSearchOpen((open) => !open); }}
          >
            <SearchIcon />
          </button>
          <button
            type="button"
            className="emh-lang"
            data-home-action="language"
            aria-label="Langue"
            aria-expanded={languageOpen}
            aria-haspopup="listbox"
            onClick={() => { if (onLanguageClick) onLanguageClick(); else setLanguageOpen((open) => !open); }}
          >
            <GlobeIcon className="emh-lang__globe" />
            <span data-home-text="language-label">{languages.find((item) => item.code === selectedLocale)?.flag} {languages.find((item) => item.code === selectedLocale)?.label || content.languageLabel}</span>
            <ChevronDownIcon className="emh-lang__chevron" />
          </button>
          {languageOpen && (
            <div className="emh-language-menu" role="listbox" aria-label="Choisir la langue">
              {languages.map((item) => (
                <button key={item.code} type="button" role="option" aria-selected={selectedLocale === item.code}
                  onClick={() => chooseLanguage(item.code)}>
                  <span>{item.flag}</span><span>{item.label}</span>
                </button>
              ))}
            </div>
          )}
          <button
            type="button"
            className="emh-iconbtn emh-burger"
            data-home-action="menu-toggle"
            aria-label={menuOpen ? "Fermer le menu" : "Ouvrir le menu"}
            aria-expanded={menuOpen}
            aria-controls="emh-mobile-nav"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <CloseIcon /> : <MenuIcon />}
          </button>
        </div>

        <nav
          id="emh-mobile-nav"
          className={`emh-mobile-nav${menuOpen ? " is-open" : ""}`}
          aria-label="Menu mobile"
        >
          {content.nav.map((item) => (
            <a
              key={item.id}
              className="emh-mobile-nav__link"
              href={item.href}
              data-home-action={`${item.id}-mobile`}
              onClick={() => setMenuOpen(false)}
            >
              {item.label}
            </a>
          ))}
        </nav>
      </header>

      {searchOpen && <form className="emh-search-panel" onSubmit={submitSearch}><label htmlFor="emh-home-search">Rechercher un produit ou une catégorie</label><div><input id="emh-home-search" autoFocus value={searchValue} onChange={(event) => setSearchValue(event.target.value)} placeholder="Ex. LUTs, transitions, presets…"/><button type="submit" disabled={!searchValue.trim()}>Rechercher</button><button type="button" className="emh-search-close" aria-label="Fermer la recherche" onClick={() => setSearchOpen(false)}>×</button></div></form>}\n\n      {/* ───────── 3. CONTENU PRINCIPAL ───────── */}
      <main className="emh-main">
        {/* Hero */}
        <div className="emh-hero">
          <p className="emh-eyebrow emh-reveal" style={{ "--emh-d": 150 } as CSSProperties}>
            <span className="emh-eyebrow__line" aria-hidden="true" />
            <span data-home-text="eyebrow">{content.eyebrow}</span>
          </p>

          <h1 className="emh-title" data-home-text="title" style={{ "--emh-title-size": Number(settings?.home_title_size) > 0 ? `${Number(settings?.home_title_size)}px` : undefined, "--emh-title-width": Number(settings?.home_title_width) > 0 ? `${Number(settings?.home_title_width)}px` : undefined } as CSSProperties}>
            {titleLines.map((line, index) => (
              <span
                key={`${index}-${line}`}
                className="emh-title__line emh-reveal"
                style={{ "--emh-d": 260 + index * 130 } as CSSProperties}
              >
                {line}
              </span>
            ))}
          </h1>

          <span className="emh-rule emh-reveal" aria-hidden="true" style={{ "--emh-d": 700 } as CSSProperties} />

          <div className="emh-actions emh-reveal" style={{ "--emh-d": 820 } as CSSProperties}>
            <a className="emh-btn emh-btn--primary" href={content.exploreHref} data-home-action="explore">
              <span data-home-text="explore-label">{content.exploreLabel}</span>
            </a>
          </div>
        </div>

        {/* Rangée basse : carrousel à gauche + avantages à droite */}
        <div className="emh-lower">
          <section className="emh-popular emh-reveal" style={{ "--emh-d": 980 } as CSSProperties} aria-label={content.popularTitle}>
            <div className="emh-popular__head">
              <h2 className="emh-popular__title" data-home-text="popular-title">
                {content.popularTitle}
              </h2>
              <a className="emh-popular__all" href={content.viewAllHref} data-home-action="view-all">
                <span data-home-text="view-all-label">{content.viewAllLabel}</span>
              </a>
            </div>

            {content.cards.length > 0 ? (
              <div className="emh-marquee" data-home-marquee="cards">
                <div className="emh-marquee__track">
                  <div className="emh-marquee__group">
                    {content.cards.map((card, index) => (
                      <DestinationCard key={card.id} card={card} index={index} duplicate={false} renderEmbed={renderEmbed} />
                    ))}
                  </div>
                  <div className="emh-marquee__group" aria-hidden="true">
                    {content.cards.map((card, index) => (
                      <DestinationCard
                        key={`${card.id}-copy`}
                        card={{ ...card, id: `${card.id}-copy` }}
                        index={index}
                        duplicate
                        renderEmbed={renderEmbed}
                      />
                    ))}
                  </div>
                </div>
              </div>
            ) : null}
          </section>

          <ul className="emh-features emh-reveal" style={{ "--emh-d": 1080 } as CSSProperties} aria-label="Nos avantages">
            {content.features.map((feature) => (
              <li key={feature.id} className="emh-feature" data-home-feature={feature.id}>
                <FeatureIcon name={feature.icon} className="emh-feature__icon" />
                <span className="emh-feature__label" data-home-text={`${feature.id}-label`}>
                  {feature.label}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </main>

      {/* ───────── 4. BARRE DE CHIFFRES ───────── */}
      <footer className="emh-stats emh-reveal" style={{ "--emh-d": 1180 } as CSSProperties}>
        <ul className="emh-stats__list">
          {content.stats.map((stat, index) => (
            <li
              key={stat.id}
              className={`emh-stat${index === content.stats.length - 1 ? " emh-stat--last" : ""}`}
              data-home-stat={stat.id}
            >
              <span className="emh-stat__value" data-home-text={`${stat.id}-value`}>
                {stat.value}
              </span>
              <span className="emh-stat__label" data-home-text={`${stat.id}-label`}>
                {stat.label}
              </span>
            </li>
          ))}
        </ul>
        {content.starsCount > 0 ? (
          <div className="emh-stars" role="img" aria-label={`${content.starsCount} étoiles sur 5`}>
            {Array.from({ length: content.starsCount }).map((_, index) => (
              <StarIcon key={index} className="emh-stars__star" />
            ))}
          </div>
        ) : null}
      </footer>
    </section>
  );
}
