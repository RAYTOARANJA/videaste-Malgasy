import {db} from "@/lib/server";
import {headers} from "next/headers";
export const dynamic="force-dynamic";
export default async function Home(){
 const requestHeaders = await headers();
 const country = (requestHeaders.get("x-vercel-ip-country") || requestHeaders.get("cf-ipcountry") || "").toUpperCase();
 const brandName = country === "MG" ? "Vidéaste malgache" : "Edit Market Pro";
 const {data:products}=await db().from("emp_products").select("id,name,price_ariary,price_eur_cents").eq("published",true).order("created_at",{ascending:false});
 return <main className="wrap"><header className="top row"><b className="brand">{brandName}</b><a className="btn secondary" href="/admin">Administration</a></header>
 <section className="hero"><h1>Vos ressources créatives,<br/>en quelques clics.</h1><p className="muted">Découvrez les produits numériques et payez en toute sécurité.</p></section>
 <section className="stack"><h2>Produits disponibles</h2>
  {products?.length?<div className="grid">{products.map(p=><article className="panel stack" key={p.id}><h3>{p.name}</h3><div className="row"><b>{new Intl.NumberFormat("fr-FR").format(p.price_ariary)} Ar</b><span>·</span><b>{(p.price_eur_cents/100).toFixed(2)} €</b></div><a className="btn" href={"/pay/"+p.id}>Voir le produit et payer</a></article>)}</div>:<div className="panel"><p>Aucun produit disponible pour le moment. Revenez bientôt !</p></div>}
 </section><footer className="muted" style={{padding:"32px 0"}}>Paiement sécurisé · Assistance : editmarketpronew@gmail.com</footer></main>;
}