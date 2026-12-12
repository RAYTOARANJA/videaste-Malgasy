import {notFound} from "next/navigation";
import {db} from "@/lib/server";

export const dynamic="force-dynamic";

const fluidStyles = String.raw`
.paychoice-stage{position:relative;isolation:isolate}
.paychoice-stage .grid{position:relative;z-index:1}
.paychoice{z-index:1}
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
/* Floating liquid-glass security lock: decorative only, never blocks either payment link. */
.paychoice-lock-orbit{position:absolute;inset:-34px -5%;z-index:3;pointer-events:none;overflow:visible;perspective:900px}
.paychoice-lock{position:absolute;left:50%;top:50%;width:48px;height:58px;display:block;filter:drop-shadow(0 12px 18px rgba(0,0,0,.48));transform-style:preserve-3d;will-change:transform,opacity}
.paychoice-lock--front{animation:paychoice-lock-front 12s cubic-bezier(.45,0,.55,1) infinite}
.paychoice-lock--back{width:36px;height:44px;opacity:.2;filter:blur(.6px) drop-shadow(0 5px 12px rgba(0,0,0,.5));animation:paychoice-lock-back 12s cubic-bezier(.45,0,.55,1) infinite}
.paychoice-lock svg{width:100%;height:100%;overflow:visible}
.paychoice-lock__body{fill:url(#paychoice-lock-glass);stroke:rgba(255,255,255,.9);stroke-width:1.1}
.paychoice-lock__shackle{fill:none;stroke:url(#paychoice-lock-metal);stroke-width:5;stroke-linecap:round}
.paychoice-lock__shine{fill:none;stroke:rgba(255,255,255,.9);stroke-width:1.5;stroke-linecap:round;opacity:.78}
.paychoice-lock__keyhole{fill:rgba(15,20,30,.76);stroke:rgba(255,255,255,.68);stroke-width:.7}
@keyframes paychoice-lock-front{
  0%{transform:translate3d(-155px,-32px,70px) rotate(-18deg) rotateY(-22deg) scale(.88);opacity:0}
  12%{opacity:.82}
  30%{transform:translate3d(-70px,48px,110px) rotate(12deg) rotateY(18deg) scale(1.02);opacity:.9}
  52%{transform:translate3d(35px,-34px,125px) rotate(-8deg) rotateY(-16deg) scale(1.08);opacity:.86}
  72%{transform:translate3d(125px,38px,85px) rotate(16deg) rotateY(20deg) scale(.96);opacity:.8}
  88%{opacity:.55}
  100%{transform:translate3d(170px,-28px,40px) rotate(24deg) rotateY(28deg) scale(.84);opacity:0}
}
@keyframes paychoice-lock-back{
  0%{transform:translate3d(160px,35px,-100px) rotate(18deg) scale(.8);opacity:0}
  12%{opacity:.2}
  30%{transform:translate3d(65px,-34px,-120px) rotate(-12deg) scale(.92);opacity:.2}
  52%{transform:translate3d(-35px,44px,-135px) rotate(10deg) scale(.86);opacity:.16}
  72%{transform:translate3d(-125px,-32px,-100px) rotate(-17deg) scale(.82);opacity:.2}
  88%{opacity:.12}
  100%{transform:translate3d(-170px,30px,-80px) rotate(-24deg) scale(.78);opacity:0}
}
@keyframes payment-fluid-drift{0%{transform:translate3d(-7%,-5%,0) rotate(-9deg) scale(.92)}50%{transform:translate3d(5%,4%,0) rotate(8deg) scale(1.08)}100%{transform:translate3d(-2%,8%,0) rotate(15deg) scale(1.02)}}
@keyframes payment-fluid-sheen{0%,100%{transform:translateX(-48%) rotate(-12deg);opacity:.08}45%,65%{transform:translateX(38%) rotate(-12deg);opacity:.23}}
@media(max-width:700px){.paychoice-fluid:before,.paychoice-fluid:after{filter:blur(23px) url(#payment-fluid-warp)}.paychoice-lock-orbit{inset:-22px -2%}.paychoice-lock{width:38px;height:47px}.paychoice-lock--back{width:30px;height:37px}}
@media(prefers-reduced-motion:reduce){.paychoice-fluid:before,.paychoice-fluid:after,.paychoice-fluid__sheen,.paychoice-lock{animation:none!important}.paychoice-lock--front{transform:translate3d(125px,-22px,80px) rotate(12deg);opacity:.42}.paychoice-lock--back{display:none}}
`;

function FloatingGlassLock(){
 return <div className="paychoice-lock-orbit" aria-hidden="true">
  <svg width="0" height="0" style={{position:"absolute"}}>
   <defs>
    <linearGradient id="paychoice-lock-glass" x1="0" y1="0" x2="1" y2="1">
     <stop offset="0" stopColor="#fff" stopOpacity=".78"/>
     <stop offset=".34" stopColor="#dceaff" stopOpacity=".28"/>
     <stop offset=".7" stopColor="#8aa7d8" stopOpacity=".16"/>
     <stop offset="1" stopColor="#fff" stopOpacity=".48"/>
    </linearGradient>
    <linearGradient id="paychoice-lock-metal" x1="0" y1="0" x2="1" y2="1">
     <stop offset="0" stopColor="#fff"/><stop offset=".5" stopColor="#b8c9e8"/><stop offset="1" stopColor="#fff"/>
    </linearGradient>
   </defs>
  </svg>
  <span className="paychoice-lock paychoice-lock--back"><LockArtwork/></span>
  <span className="paychoice-lock paychoice-lock--front"><LockArtwork/></span>
 </div>;
}

function LockArtwork(){
 return <svg viewBox="0 0 64 76" fill="none">
  <path className="paychoice-lock__shackle" d="M18 31V22a14 14 0 0 1 28 0v9"/>
  <path className="paychoice-lock__shine" d="M21 29V22a11 11 0 0 1 20-6"/>
  <path className="paychoice-lock__body" d="M12 30.5Q12 27 16 27h32q4 0 4 4v32q0 5-5 6H17q-5 0-5-5z"/>
  <path d="M16 34q0-3 3-3h25q4 0 4 4v20q-11 9-29 6z" fill="rgba(255,255,255,.16)"/>
  <path d="M19 34l5-3M45 62l3-4" className="paychoice-lock__shine"/>
  <circle className="paychoice-lock__keyhole" cx="32" cy="45" r="4.3"/>
  <path className="paychoice-lock__keyhole" d="M30 48h4l2 8h-8z"/>
  <path d="M17 29h30" stroke="white" strokeOpacity=".75" strokeWidth="1"/>
 </svg>;
}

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
   <div className="paychoice-stage">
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
    <FloatingGlassLock/>
   </div>
   <p className="muted">Tes informations de paiement sont protégées. Le paiement est confirmé par le fournisseur avant l'accès au téléchargement.</p>
  </section>
 </main>;
}
