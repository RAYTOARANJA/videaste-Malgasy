import React from "react";
import Media from "./Media";
import "./services-showcase.css";

type Item = { id?: string; imageUrl?: string; videoUrl?: string };

export default function ServicesShowcase({ title, items }: { title: string; items: Item[] }) {
  return (
    <section className="xp-panel xp-services" data-section="services">
      <h2 className="xp-h2 xp-services__title">{title}</h2>
      <div className="xp-services__grid">
        {items.map((s, i) => (
          <div className="xp-service" key={s.id || i} style={{ "--i": i } as React.CSSProperties}>
            <Media url={s.videoUrl || s.imageUrl} alt="" className="xp-service__media" />
          </div>
        ))}
      </div>
    </section>
  );
}
