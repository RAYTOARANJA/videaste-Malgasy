import {db} from "@/lib/server";
import {headers} from "next/headers";
export const dynamic="force-dynamic";
export default async function Home(){
 const requestHeaders=await headers();
 const country=(requestHeaders.get("x-vercel-ip-country")||requestHeaders.get("cf-ipcountry")||"").toUpperCase();
 const isMadagascar=country==="MG",brandName=isMadagascar?"Vidéaste malgache":"Edit Market Pro";
 const {data:products}=await db().from("emp_products").select("id,name,image_url,price_ariary,price_eur_cents,original_price_ariary,original_price_eur_cents").eq("published",true).order("created_at",{ascending:false});
 const formatAr=(n:number)=>new Intl.NumberFormat("fr-FR").format(n)+" Ar";
 const formatEur=(n:number)=>(n/100).toLocaleString("fr-FR",{minimumFractionDigits:2,maximumFractionDigits:2})+" €";
 return <main className="wrap"><header className="top row"><b className="brand">{brandName}</b><a className="btn secondary" href="/admin">Administration</a></header>
 <section className="hero"><h1>Vos ressources créatives,<br/>en quelques clics.</h1><p className="muted">Découvrez les produits numériques et payez en toute sécurité.</p></section>
 <section className="stack"><h2>Produits disponibles</h2>
  {products?.length?<div className="grid">{products.map(p=>{const current=isMadagascar?p.price_ariary:p.price_eur_cents,old=isMadagascar?p.original_price_ariary:p.original_price_eur_cents;return <article className="panel stack" key={p.id}>{p.image_url?<img src={p.image_url} alt={"Miniature — "+p.name} style={{display:"block",width:"100%",aspectRatio:"16 / 9",objectFit:"cover",borderRadius:12}}/>:null}<h3>{p.name}</h3><div className="row"><b>{isMadagascar?formatAr(current):formatEur(current)}</b>{old&&old>current?<del className="muted">{isMadagascar?formatAr(old):formatEur(old)}</del>:null}</div><a className="btn" href={"/product/"+p.id}>Voir le produit</a></article>})}</div>:<div className="panel"><p>Aucun produit disponible pour le moment. Revenez bientôt !</p></div>}
 </section><footer className="muted" style={{padding:"32px 0"}}>Paiement sécurisé · Assistance : editmarketpronew@gmail.com</footer></main>;
}