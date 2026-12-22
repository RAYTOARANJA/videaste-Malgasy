// src/components/explore/ProductCard.tsx
import Link from "next/link";
import type { Product } from "./searchResults";

export default function ProductCard({ product: p }: { product: Product }) {
  const src = p.preview_image_url || p.image_url;
  const isNew =
    Date.now() - new Date(p.created_at).getTime() < 30 * 86_400_000;

  return (
    <Link href={`/product/${p.id}`} className="xsr-card">
      <div className="xsr-thumb">
        {src ? (
          <img src={src} alt={p.name} loading="lazy" decoding="async" />
        ) : (
          <span>Aperçu indisponible</span>
        )}
        {isNew && (
          <b className="xsr-new" suppressHydrationWarning>
            Nouveau
          </b>
        )}
        <b className="xsr-price">{p.is_free ? "GRATUIT" : p.price_label}</b>
      </div>
      <div className="xsr-body">
        <small>
          {p.category_title}
          {p.subcategory ? ` / ${p.subcategory}` : ""}
        </small>
        <h3>{p.name}</h3>
        <p>{p.description}</p>
        <span>Voir le produit</span>
      </div>
    </Link>
  );
}
