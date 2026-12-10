import {notFound} from "next/navigation";
import {db} from "@/lib/server";
import {getPreview} from "@/lib/preview";

export const dynamic = "force-dynamic";

export default async function StripePay({params}:{params:Promise<{produit:string}>}) {
  const {produit} = await params;
  const {data:p} = await db().from("emp_products").select("id,name,price_eur_cents,preview_url").eq("id",produit).eq("published",true).maybeSingle();
  if (!p) notFound();

  const v = getPreview(p.preview_url, true);

  return <main className="wrap">
    <header className="top"><b className="logo">Stripe</b> · Paiement sécurisé</header>
    <section className="hero grid">
      <div className="panel">
        <h1>{p.name}</h1>
        {v.isMp4
          ? <video className="video" src={v.src} autoPlay muted playsInline controls />
          : <iframe className="video" src={v.src} title="Aperçu du produit" allow="autoplay; fullscreen; picture-in-picture" allowFullScreen />}
      </div>
      <div className="panel stack">
        <h2>Clients internationaux</h2>
        <p>Paiement 100 % sécurisé par Stripe · Visa, Mastercard et cartes compatibles.</p>
        <h2>{(p.price_eur_cents/100).toFixed(2)} €</h2>
        <form action="/api/payments/stripe" method="post" className="stack">
          <input type="hidden" name="productId" value={p.id}/>
          <label className="field">Adresse email obligatoire<input type="email" name="email" required maxLength={254}/></label>
          <button className="btn">Continuer vers Stripe</button>
        </form>
      </div>
    </section>
  </main>;
}
