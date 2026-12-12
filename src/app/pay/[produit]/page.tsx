import {notFound} from "next/navigation";
import {db} from "@/lib/server";

export const dynamic="force-dynamic";

const fluidStyles = String.raw`
.paychoice-fluid{position:absolute!important;z-index:0!important;inset:0;overflow:hidden;border-radius:inherit;pointer-events:none;isolation:isolate;opacity:.92;background:linear-gradient(145deg,rgba(8,12,28,.9),rgba(5,8,19,.96))}
.paychoice-fluid:before,.paychoice-fluid:after{content:"";position:absolute;inset:-28%;border-radius:44%;filter:blur(27px) url(#payment-fluid-warp);will-change:transform;background-size:180% 180%;mix-blend-mode:screen}
.paychoice-fluid:before{opacity:.8;animation:payment-fluid-drift 13s ease-in-out infinite alternate}
.paychoice-fluid:after{inset:-36%;opacity:.56;filter:blur(34px) url(#payment-fluid-warp);animation:payment-fluid-drift 17s ease-in-out infinite alternate-reverse}
.paychoice-fluid--stripe:before{background-image:radial-gradient(ellipse at 25% 35%,rgba(99,91,255,.9) 0,rgba(99,91,255,.42) 18%,transparent 49%),radial-gradient(ellipse at 76% 72%,rgba(83,58,253,.82) 0,rgba(83,58,253,.28) 22%,transparent 54%),radial-gradient(ellipse at 62% 12%,rgba(10,37,64,.96) 0,rgba(10,37,64,.48) 30%,transparent 64%)}
.paychoice-fluid--stripe:after{background-image:radial-gradient(ellipse at 72% 24%,rgba(99,91,255,.64),transparent 44%),radial-gradient(ellipse at 18% 78%,rgba(10,37,64,.94),transparent 52%),radial-gradient(ellipse at 50% 50%,rgba(83,58,253,.5),transparent 62%)}
.paychoice-fluid--papi:before{background-image:radial-gradient(ellipse at 28% 35%,rgba(255,255,255,.92) 0,rgba(255,255,255,.42) 17%,transparent 48%),radial-gradient(ellipse at 78% 72%,rgba(125,211,252,.9) 0,rgba(125,211,252,.36) 23%,transparent 55%),radial-gradient(ellipse at 60% 10%,rgba(56,189,248,.72) 0,rgba(56,189,248,.26) 32%,transparent 64%)}
.paychoice-fluid--papi:after{background-image:radial-gradient(ellipse at 72% 24%,rgba(255,255,255,.7),transparent 45%),radial-gradient(ellipse at 18% 78%,rgba(56,189,248,.75),transparent 52%),radial-gradient(ellipse at 50% 50%,rgba(186,230,253,.58),transparent 62%)}
.paychoice-fluid__sheen{position:absolute;inset:-45%;opacity:.2;background:linear-gradient(112deg,transparent 34%,rgba(255,255,255,.5) 48%,transparent 58%);transform:translateX(-45%) rotate(-12deg);animation:payment-fluid-sheen 9s ease-in-out infinite;pointer-events:none}
.paychoice-stripe{border-color:rgba(99,91,255,.38);background:linear-gradient(145deg,rgba(10,17,39,.72),rgba(5,8,19,.8))}
.paychoice-papi{border-color:rgba(125,211,252,.38);background:linear-gradient(145deg,rgba(13,25,40,.72),rgba(5,10,20,.8))}
.paychoice-stripe:before,.paychoice-papi:before{display:none}
.paychoice-stripe:hover{border-color:rgba(140,132,255,.86);box-shadow:0 20px 55px rgba(67,61,220,.25),0 0 34px rgba(99,91,255,.18)}
.paychoice-papi:hover{border-color:rgba(186,230,253,.9);box-shadow:0 20px 55px rgba(56,189,248,.2),0 0 34px rgba(186,230,253,.18)}
.paychoice>*:not(.paychoice-fluid){z-index:1}
.paychoice-fluid__sheen{z-index:0}
@keyframes payment-fluid-drift{0%{transform:translate3d(-7%,-5%,0) rotate(-9deg) scale(.92)}50%{transform:translate3d(5%,4%,0) rotate(8deg) scale(1.08)}100%{transform:translate3d(-2%,8%,0) rotate(15deg) scale(1.02)}}
@keyframes payment-fluid-sheen{0%,100%{transform:translateX(-48%) rotate(-12deg);opacity:.08}45%,65%{transform:translateX(38%) rotate(-12deg);opacity:.23}}
@media(max-width:700px){.paychoice-fluid:before,.paychoice-fluid:after{filter:blur(23px) url(#payment-fluid-warp)}}
@media(prefers-reduced-motion:reduce){.paychoice-fluid:before,.paychoice-fluid:after,.paychoice-fluid__sheen{animation:none!important}}
`;

export default async function Pay({params}:{params:Promise<{produit:string}>}){
 const {produit}=await params;
 const {data:p}=await db().from("emp_products").select("id,name,price_ariary,price_eur_cents,image_url").eq("id",produit).eq("published",true).maybeSingle();
 if(!p)notFound();
 return <main className="wrap">
  <style>{fluidStyles}</style>
  <svg aria-hidden="true" width="0" height="0" style={{position:"absolute",overflow:"hidden"}} focusable="false">
   <filter id="payment-fluid-warp" x="-20%" y="-20%" width="140%" height="140%">
    <feTurbulence type="fractalNoise" baseFrequency=".009 .014" numOctaves="2" seed="8" result="noise">
     <animate attributeName="baseFrequency" values=".008 .012;.014 .019;.008 .012" dur="13s" repeatCount="indefinite"/>
    </feTurbulence>
    <feDisplacementMap in="SourceGraphic" in2="noise" scale="34" xChannelSelector="R" yChannelSelector="G"/>
   </filter>
  </svg>
  <header className="top">EDIT MARKET PRO <b style={{color:"#ffd43b"}}>MALGASY</b></header>
  <section className="hero">
   {p.image_url?<img src={p.image_url} alt={"Miniature — "+p.name} style={{display:"block",width:"100%",maxWidth:720,aspectRatio:"16 / 9",objectFit:"cover",borderRadius:16,margin:"0 auto 24px"}}/>:null}
   <h1>{p.name}</h1>
   <p className="muted">Choisis ton moyen de paiement · Paiement 100 % sécurisé</p>
   <div className="grid">
    <a className="paychoice paychoice-stripe panel" href={"/pay/"+p.id+"/stripe"}>
     <span className="paychoice-fluid paychoice-fluid--stripe" aria-hidden="true"><span className="paychoice-fluid__sheen"/></span>
     <span className="logo">Stripe</span><b>Clients internationaux</b><strong>{(p.price_eur_cents/100).toFixed(2)} €</strong><span>Payer par carte bancaire</span>
    </a>
    <a className="paychoice paychoice-papi panel" href={"/pay/"+p.id+"/papi"}>
     <span className="paychoice-fluid paychoice-fluid--papi" aria-hidden="true"><span className="paychoice-fluid__sheen"/></span>
     <span className="logo">Papi.mg</span><b>Clients de Madagascar</b><strong>{new Intl.NumberFormat("fr-FR").format(p.price_ariary)} Ar</strong><span>MVola · Orange Money · Airtel Money</span>
    </a>
   </div>
   <p className="muted">Tes informations de paiement sont protégées. Le paiement est confirmé par le fournisseur avant l'accès au téléchargement.</p>
  </section>
 </main>;
}
