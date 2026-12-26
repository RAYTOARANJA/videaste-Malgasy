"use client";

import { useEffect } from "react";

const TARGETS = [
  ".xp-about__text", ".xp-about__media", ".xp-services__title", ".xp-service",
  ".xp-gallery", ".xp-subs", ".xp-featured__text", ".xp-featured__media",
  ".xp-quote", ".xp-contact", ".xp-footer",
].join(",");

export default function ScrollReveal() {
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const timers: number[] = [];
    const elements = Array.from(document.querySelectorAll<HTMLElement>(TARGETS))
      // Ce qui est déjà à l'écran reste visible (pas de clignotement).
      .filter((el) => el.getBoundingClientRect().top > window.innerHeight);

    const clean = (el: HTMLElement) => {
      el.classList.remove("xp-reveal", "is-visible");
      el.style.transitionDelay = "";
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target as HTMLElement;
          el.classList.add("is-visible");
          observer.unobserve(el);
          // Rend à l'élément ses transitions d'origine après l'animation.
          timers.push(window.setTimeout(() => clean(el), 1400));
        });
      },
      { threshold: 0.1 }
    );

    elements.forEach((el, i) => {
      if (el.matches(".xp-service")) el.style.transitionDelay = `${(i % 4) * 90}ms`;
      el.classList.add("xp-reveal");
      observer.observe(el);
    });

    return () => {
      observer.disconnect();
      timers.forEach((t) => window.clearTimeout(t));
      elements.forEach(clean);
    };
  }, []);

  return null;
}
