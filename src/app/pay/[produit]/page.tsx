import {notFound} from "next/navigation";
import {db} from "@/lib/server";
export const dynamic="force-dynamic";
export default async function Pay({params}:{params:Promise<{produit:string}>}){
 const {produit}=await params;
 const {data:p}=await db().from("emp_products").select("id,name,price_ariary,price_eur_cents,image_url").eq("id",produit).eq("published",true).maybeSingle();
 if(!p)notFound();
 return <main className="wrap"><header className="top">EDIT MARKET PRO <b style={{color:"#ffd43b"}}>MALGASY</b></header><section className="hero">{p.image_url?<img src={p.image_url} alt={"Miniature — "+p.name} style={{display:"block",width:"100%",maxWidth:720,aspectRatio:"16 / 9",objectFit:"cover",borderRadius:16,margin:"0 auto 24px"}}/>:null}<h1>{p.name}</h1><p className="muted">Choisis ton moyen de paiement · Paiement 100 % sécurisé</p><div className="grid">
  <a className="paychoice paychoice-stripe panel" href={"/pay/"+p.id+"/stripe"}><span className="logo">Stripe</span><b>Clients internationaux</b><strong>{(p.price_eur_cents/100).toFixed(2)} €</strong><span>Payer par carte bancaire</span></a>
  <a className="paychoice paychoice-papi panel" href={"/pay/"+p.id+"/papi"}><span className="logo">Papi.mg</span><b>Clients de Madagascar</b><strong>{new Intl.NumberFormat("fr-FR").format(p.price_ariary)} Ar</strong><span>MVola · Orange Money · Airtel Money</span></a>
 </div><p className="muted">Tes informations de paiement sont protégées. Le paiement est confirmé par le fournisseur avant l'accès au téléchargement.</p></section></main>;
}