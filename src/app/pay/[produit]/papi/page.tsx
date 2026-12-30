import {notFound,redirect} from "next/navigation";
import {db} from "@/lib/server";
import {headers} from "next/headers";
import PapiProviderCheckout from "@/components/PapiProviderCheckout";
import MvolaCheckoutPanel from "@/components/MvolaCheckoutPanel";
import StarField from "@/components/StarField";
import SiteBrand from "@/components/SiteBrand";

export const dynamic="force-dynamic";
const providers=["MVOLA","ORANGE_MONEY","AIRTEL_MONEY"];

const operatorCards=[
 {key:"ORANGE_MONEY",name:"Orange Money",logoClass:"orange"},
 {key:"MVOLA",name:"MVola",logoClass:"mvola"},
 {key:"AIRTEL_MONEY",name:"Airtel Money",logoClass:"airtel"},
];

const defaultOperatorLogos:Record<string,string>={
 ORANGE_MONEY:"https://ik.imagekit.io/evlo5ptjdr/Mobile%20Money/Orange%20Money.png?updatedAt=1797887056009",
 MVOLA:"https://ik.imagekit.io/evlo5ptjdr/Mobile%20Money/Mvola.png?updatedAt=1797887056012",
 AIRTEL_MONEY:"https://ik.imagekit.io/evlo5ptjdr/Mobile%20Money/Airtel%20Money.png?updatedAt=1797887056007",
};

const pageStyles = String.raw`
.papi-selection{position:relative;isolation:isolate;min-height:100vh;padding-bottom:64px}
.papi-selection:before,.papi-selection:after{content:"";position:fixed;z-index:-1;pointer-events:none;border-radius:50%;filter:blur(2px)}
.papi-selection:before{width:460px;height:460px;top:12%;left:-330px;background:radial-gradient(circle,rgba(255,219,0,.12),transparent 68%)}
.papi-selection:after{width:520px;height:520px;right:-360px;bottom:-220px;background:radial-gradient(circle,rgba(255,219,0,.10),transparent 68%)}
.papi-selection .hero{padding-top:clamp(34px,5vw,64px)}
.papi-selection .hero>p{color:#bdbdbd}
.papi-operator-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(14px,2.2vw,24px);margin:34px 0 27px;align-items:stretch}
.papi-operator-card{--operator-rgb:255,255,255;position:relative;isolation:isolate;display:flex;min-width:0;min-height:280px;flex-direction:column;align-items:center;justify-content:center;gap:15px;overflow:hidden;padding:26px 20px 24px;border:1px solid rgba(var(--operator-rgb),.48);border-radius:23px;background:linear-gradient(150deg,#171717,#090909 72%);color:#fff;text-align:center;box-shadow:0 22px 56px rgba(0,0,0,.32),inset 0 1px rgba(255,255,255,.09),0 0 19px rgba(var(--operator-rgb),.11);backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);transition:transform .35s cubic-bezier(.2,.75,.25,1),border-color .35s,box-shadow .35s}
.papi-operator-card:before{content:"";position:absolute;z-index:-1;inset:0;border-radius:inherit;padding:1px;background:conic-gradient(from var(--papi-angle,0deg),transparent 0deg,rgba(var(--operator-rgb),.12) 48deg,rgba(var(--operator-rgb),.95) 105deg,rgba(255,255,255,.72) 125deg,rgba(var(--operator-rgb),.2) 165deg,transparent 220deg,transparent 360deg);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude;animation:papi-border-rotate 7s linear infinite;pointer-events:none}
.papi-operator-card:after{content:"";position:absolute;z-index:-1;left:8%;right:8%;bottom:-43%;height:78%;border-radius:50%;background:radial-gradient(ellipse at center,rgba(var(--operator-rgb),.34),transparent 70%);filter:blur(28px);opacity:.72;animation:papi-light-breathe 4.8s ease-in-out infinite;pointer-events:none}
.papi-operator-card--orange{--operator-rgb:255,98,0}
.papi-operator-card--mvola{--operator-rgb:255,211,56}
.papi-operator-card--airtel{--operator-rgb:244,62,91}
.papi-operator-card:hover{transform:translateY(-7px) scale(1.012);border-color:rgba(var(--operator-rgb),.9);box-shadow:0 28px 65px rgba(0,0,0,.38),0 0 32px rgba(var(--operator-rgb),.24),inset 0 1px rgba(255,255,255,.13)}
.papi-operator-card:focus-visible{outline:2px solid rgba(var(--operator-rgb),.95);outline-offset:5px}
.papi-logo-slot{width:116px;height:116px;flex:none;display:block;object-fit:contain;padding:10px;border-radius:25px;background-color:rgba(255,255,255,.035);background-image:var(--operator-logo);background-repeat:no-repeat;background-position:center;background-size:contain;border:1px solid rgba(var(--operator-rgb),.28);box-shadow:0 0 30px rgba(var(--operator-rgb),.13),inset 0 1px rgba(255,255,255,.08);transition:transform .35s,box-shadow .35s}
.papi-operator-card:hover .papi-logo-slot{transform:translateY(-2px) scale(1.04);box-shadow:0 0 36px rgba(var(--operator-rgb),.23),inset 0 1px rgba(255,255,255,.1)}
.papi-logo-slot--orange{--operator-logo:url('/payment-logos/orange-money.png')}
.papi-logo-slot--mvola{--operator-logo:url('/payment-logos/mvola.png')}
.papi-logo-slot--airtel{--operator-logo:url('/payment-logos/airtel-money.png')}
.papi-operator-name{font-size:clamp(19px,2vw,23px);font-weight:820;letter-spacing:-.65px;line-height:1.2}
.papi-operator-action{color:#bdbdbd;font-size:12px;font-weight:650;letter-spacing:.15px}
.papi-operator-price{margin-top:2px;color:#fff;font-size:15px;font-weight:800;letter-spacing:.1px}
.papi-return{display:inline-flex;align-items:center;gap:8px;color:#bdbdbd;font-size:13px;transition:color .2s}
.papi-return:hover{color:#fff}
.papi-return:before{content:"";font-size:17px}
@keyframes papi-border-rotate{to{transform:rotate(360deg)}}
@keyframes papi-light-breathe{0%,100%{opacity:.48;transform:translate3d(-2%,0,0) scale(.94)}50%{opacity:.9;transform:translate3d(2%,-5%,0) scale(1.08)}}
@media(max-width:760px){.papi-operator-grid{grid-template-columns:1fr;max-width:460px;margin:28px auto 24px;gap:15px}.papi-operator-card{min-height:220px;padding:22px 18px;display:grid;grid-template-columns:100px minmax(0,1fr);grid-template-rows:auto auto auto;justify-items:start;align-content:center;column-gap:19px;row-gap:8px;text-align:left}.papi-logo-slot{grid-column:1;grid-row:1/4;width:100px;height:100px;align-self:center}.papi-operator-name,.papi-operator-action,.papi-operator-price{grid-column:2}.papi-operator-name{align-self:end}.papi-operator-action{align-self:center}.papi-operator-price{align-self:start}}
@media(max-width:420px){.papi-selection .hero{padding-top:28px}.papi-operator-card{min-height:190px;grid-template-columns:82px minmax(0,1fr);column-gap:15px;padding:19px 15px}.papi-logo-slot{width:82px;height:82px;border-radius:19px}.papi-operator-name{font-size:18px}.papi-operator-action{font-size:11px}.papi-operator-price{font-size:14px}}
@media(prefers-reduced-motion:reduce){.papi-operator-card,.papi-operator-card:before,.papi-operator-card:after,.papi-logo-slot{animation:none!important;transition:none!important}}

/* ===== Ciel étoilé dans les cadres Mobile Money ===== */
.papi-operator-card {
  position: relative;
  overflow: hidden;
  isolation: isolate;
}

/* Le canvas des étoiles est derrière tout le contenu */
.papi-stars {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: 0;
  pointer-events: none;
  border-radius: inherit;
}

/* Tout le contenu du cadre passe au-dessus des étoiles */
.papi-operator-card > *:not(.papi-stars) {
  position: relative;
  z-index: 1;
}

/* Couleur propre à chaque opérateur (utilisée pour la lueur au survol) */
.papi-operator-card--orange { --star-rgb: 255, 98, 0; }
.papi-operator-card--mvola  { --star-rgb: 255, 211, 56; }
.papi-operator-card--airtel { --star-rgb: 244, 62, 91; }

/* Ajoute la lueur étoilée sans retirer les ombres de survol existantes */
.papi-operator-card:hover {
  box-shadow:
    0 28px 65px rgba(0,0,0,.38),
    0 0 32px rgba(var(--operator-rgb),.24),
    inset 0 1px rgba(255,255,255,.13),
    0 0 30px rgba(var(--star-rgb), 0.55);
}
`;

export default async function PapiPay({params,searchParams}:{params:Promise<{produit:string}>;searchParams:Promise<{provider?:string}>}){
 const {produit}=await params,{provider=""}=await searchParams;
 const {data:p}=await db().from("emp_products").select("id,name,price_ariary,image_url,preview_image_url,is_free").eq("id",produit).eq("published",true).maybeSingle();
 if(!p)notFound();
 if(p.is_free===true)redirect("/product/"+p.id);
 const price=new Intl.NumberFormat("fr-FR").format(p.price_ariary);
 const h=await headers();const country=(h.get("x-vercel-ip-country")||h.get("cf-ipcountry")||"").toUpperCase();
 const siteBrand=country==="MG"?"Vidéaste Malgache":"Edit Market Pro";
 const {data:brandAssets}=await db().from("emp_design_assets").select("logo_url").eq("id",1).maybeSingle();
 const logoUrl=typeof brandAssets?.logo_url==="string"?brandAssets.logo_url:"";
 const {data:designRow}=await db().from("emp_checkout_design_settings").select("settings").eq("id",1).maybeSingle();
 const paymentDesign=designRow?.settings?.payment||{};
 const operatorLogos=paymentDesign.logos||{};
 const operatorLogo=(key:string)=>typeof operatorLogos[key]==="string"&&operatorLogos[key].trim()?operatorLogos[key].trim():defaultOperatorLogos[key];
 const paymentVideos=designRow?.settings?.paymentVideos||{};
 const trustLogoUrl=typeof designRow?.settings?.cardSettings?.papi?.logoUrl==="string"?designRow.settings.cardSettings.papi.logoUrl:"";
 if(!provider)return <main className="wrap papi-selection" style={{backgroundColor:"#0d0d0d",color:"#fff"}}>
  <style>{pageStyles}</style>
  <header className="top"><SiteBrand brandName={siteBrand} logoUrl={logoUrl} size={38}/><span>· Paiement sécurisé par PAPI.MG</span></header>
  <section className="hero">
   <h1 style={{color:"#fff"}}>{paymentDesign.title||"Choisis ton service Mobile Money"}</h1><p>{paymentDesign.description||("Choisis ton service Mobile Money · "+price+" Ar")}</p>
   <div className="papi-operator-grid">{operatorCards.map(item=><a style={{background:"#171717",color:"#fff"}} className={"papi-operator-card papi-operator-card--"+item.logoClass} key={item.key} href={"/pay/"+p.id+"/papi?provider="+item.key} aria-label={"Continuer avec "+item.name}>
    <StarField rgb={(item.key==="ORANGE_MONEY"?[255,98,0]:item.key==="MVOLA"?[255,211,56]:[244,62,91]) as [number,number,number]} seed={item.key==="ORANGE_MONEY"?11:item.key==="MVOLA"?23:37} />
    <img className={"papi-logo-slot papi-logo-slot--"+item.logoClass} src={operatorLogo(item.key)} alt={"Logo "+item.name} loading="eager" decoding="async"/>
    <strong className="papi-operator-name">{item.name}</strong>
    <span className="papi-operator-action">{paymentDesign.buttonText||"Continuer avec"} {item.name}</span>
    <span className="papi-operator-price">{price} Ar</span>
   </a>)}</div>
   <a className="papi-return" href={"/pay/"+p.id}>Retour au choix du paiement</a>
  </section>
 </main>;
 if(!providers.includes(provider))redirect("/pay/"+produit+"/papi");
 const imageUrl=typeof p.image_url==="string"&&p.image_url.trim()?p.image_url:typeof p.preview_image_url==="string"?p.preview_image_url:"";
 if(provider==="AIRTEL_MONEY"||provider==="ORANGE_MONEY"){
  const videoKey=provider==="ORANGE_MONEY"?"orange":"airtel";
  const videoUrl=typeof paymentVideos[videoKey]==="string"?paymentVideos[videoKey]:"";
  return <PapiProviderCheckout productId={p.id} productName={p.name} imageUrl={imageUrl} price={price+" Ar"} provider={provider} videoUrl={videoUrl} brandName={siteBrand} logoUrl={logoUrl} trustLogoUrl={trustLogoUrl}/>;
 }
 const videoUrl=typeof paymentVideos.mvola==="string"?paymentVideos.mvola:"";
 return <MvolaCheckoutPanel productId={p.id} productName={p.name} imageUrl={imageUrl} price={price+" Ar"} videoUrl={videoUrl} brandName={siteBrand} logoUrl={logoUrl}/>;
}
