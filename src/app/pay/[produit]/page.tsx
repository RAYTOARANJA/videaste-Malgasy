import {notFound,redirect} from "next/navigation";
import {db} from "@/lib/server";
import HlsVideo from "@/components/HlsVideo";

export const dynamic="force-dynamic";
const SAFE_FONTS=["Inter","Poppins","Montserrat","Playfair Display","Roboto","Lora"] as const;
type CardSetting={videoUrl?:string;titleColor?:string;subtitleColor?:string;fontFamily?:string};
type CardSettings={stripe?:CardSetting;papi?:CardSetting};
function safeColor(value:unknown){return typeof value==="string"&&/^#(?:ffdb00|ffffff)$/i.test(value)?value:"#ffffff"}
function safeFont(value:unknown){return typeof value==="string"&&(SAFE_FONTS as readonly string[]).includes(value)?value:"Inter"}
function videoSource(value:unknown):{kind:"youtube"|"vimeo"|"file"|"hls";src:string}|null{
 if(typeof value!=="string"||!value.trim())return null;
 try{
  const url=new URL(value.trim());if(url.protocol!=="https:"&&url.protocol!=="http:")return null;
  const host=url.hostname.toLowerCase().replace(/^www\./,"");
  if(["youtu.be","youtube.com","m.youtube.com","youtube-nocookie.com"].includes(host)){
   const id=host==="youtu.be"?url.pathname.split("/").filter(Boolean)[0]:url.pathname.startsWith("/embed/")?url.pathname.split("/")[2]:url.pathname==="/watch"?url.searchParams.get("v"):url.pathname.startsWith("/shorts/")?url.pathname.split("/")[2]:url.pathname.startsWith("/live/")?url.pathname.split("/")[2]:null;
   if(!id||!/^[\w-]{11}$/.test(id))return null;
   const embed=new URL("https://www.youtube-nocookie.com/embed/"+id);
   for(const [k,v] of Object.entries({autoplay:"1",mute:"1",loop:"1",playlist:id,controls:"0",playsinline:"1",rel:"0"}))embed.searchParams.set(k,v);
   return {kind:"youtube",src:embed.toString()};
  }
  if(host==="vimeo.com"||host==="player.vimeo.com"){
   const match=url.pathname.match(/(?:video\/)?(\d{5,})/);if(!match)return null;
   const embed=new URL("https://player.vimeo.com/video/"+match[1]);
   for(const [k,v] of Object.entries({autoplay:"1",muted:"1",loop:"1",background:"1",title:"0",byline:"0",portrait:"0"}))embed.searchParams.set(k,v);
   return {kind:"vimeo",src:embed.toString()};
  }
  if(/\.m3u8$/i.test(url.pathname))return {kind:"hls",src:url.toString()};
  if(/\.(mp4|webm|ogg|mov)$/i.test(url.pathname))return {kind:"file",src:url.toString()};
 }catch{return null}
 return null;
}
function PaymentCard({method,title,subtitle,href,setting}:{method:"stripe"|"papi";title:string;subtitle:string;href:string;setting?:CardSetting}){
 const video=videoSource(setting?.videoUrl),font=safeFont(setting?.fontFamily);
 const style={"--card-title-color":safeColor(setting?.titleColor),"--card-subtitle-color":safeColor(setting?.subtitleColor),"--card-font":'"'+font+'",system-ui,sans-serif'} as React.CSSProperties;
 return <a className="pay-card" data-method={method} href={href} style={style}>
  <link rel="stylesheet" href={"https://fonts.googleapis.com/css2?family="+encodeURIComponent(font).replace(/%20/g,"+")+":wght@400;500;600;700&display=swap"}/>
  {video&&<div className="pay-card__media" aria-hidden="true">{video.kind==="file"||video.kind==="hls"?<HlsVideo src={video.src} title={"Vidéo décorative "+title}/>:<iframe src={video.src} title={"Vidéo décorative "+title} allow="autoplay; encrypted-media; picture-in-picture" tabIndex={-1}/>}</div>}
  <div className="pay-card__blur" aria-hidden="true"/><div className="pay-card__tint" aria-hidden="true"/>
  <div className="pay-card__text"><h3 className="pay-card__title">{title}</h3><p className="pay-card__subtitle">{subtitle}</p></div>
 </a>;
}
const cardStyles=String.raw`
.pay-card{position:relative;display:block;width:100%;max-width:485px;aspect-ratio:485/262;border-radius:28px;overflow:hidden;background:#0d0d0d;color:#fff;text-decoration:none;isolation:isolate;border:1px solid #FFDB00;box-shadow:0 18px 48px rgba(0,0,0,.28);cursor:pointer}
.pay-card-grid{display:grid;grid-template-columns:repeat(2,minmax(0,485px));gap:24px;justify-content:center;align-items:stretch}
.pay-card__media{position:absolute;inset:0;z-index:0;overflow:hidden;pointer-events:none;background:#1a1a1a}
.pay-card__media video,.pay-card__media iframe{position:absolute;inset:0;width:100%;height:100%;border:0;object-fit:cover;pointer-events:none}
.pay-card__blur{position:absolute;z-index:1;left:0;right:0;bottom:0;height:58%;pointer-events:none;backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);mask-image:linear-gradient(to bottom,transparent 0%,rgba(0,0,0,.18) 18%,#000 65%);-webkit-mask-image:linear-gradient(to bottom,transparent 0%,rgba(0,0,0,.18) 18%,#000 65%)}
.pay-card__tint{position:absolute;z-index:2;left:0;right:0;bottom:0;height:62%;pointer-events:none;background:linear-gradient(to bottom,transparent 0%,rgba(0,0,0,.16) 24%,rgba(0,0,0,.68) 100%)}
.pay-card__text{position:absolute;z-index:3;left:24px;right:24px;bottom:22px;pointer-events:none;font-family:var(--card-font)}
.pay-card__title{margin:0 0 6px;color:var(--card-title-color);font-family:var(--card-font)!important;font-size:28px;line-height:1.12;font-weight:600;letter-spacing:-.025em}
.pay-card__subtitle{margin:0;color:var(--card-subtitle-color);font-family:var(--card-font)!important;font-size:17px;line-height:1.35;font-weight:500}
@media(max-width:700px){.pay-card-grid{grid-template-columns:minmax(0,485px)}.pay-card{max-width:none}.pay-card__text{left:18px;right:18px;bottom:18px}.pay-card__title{font-size:24px}.pay-card__subtitle{font-size:15px}}
`;
export default async function Pay({params}:{params:Promise<{produit:string}>}){
 const {produit}=await params, database=db();
 const [{data:p},{data:design}]=await Promise.all([
  database.from("emp_products").select("id,name,price_ariary,price_eur_cents,image_url,is_free").eq("id",produit).eq("published",true).maybeSingle(),
  database.from("emp_checkout_design_settings").select("settings").eq("id",1).maybeSingle()
 ]);
 if(!p)notFound();
 if(p.is_free===true)redirect("/product/"+p.id);
 const cardSettings=(design?.settings as {cardSettings?:CardSettings}|null)?.cardSettings||{};
 const stripeSubtitle="Clients internationaux · "+(p.price_eur_cents/100).toFixed(2)+" € · Payer par carte bancaire";
 const papiSubtitle="Clients de Madagascar · "+new Intl.NumberFormat("fr-FR").format(p.price_ariary)+" Ar · MVola, Orange Money et Airtel Money";
 return <main className="wrap"><style>{cardStyles}</style>
  <header className="top">EDIT MARKET PRO <b style={{color:"#ffd43b"}}>MALGASY</b></header>
  <section className="hero">
   {p.image_url?<img src={p.image_url} alt={"Miniature — "+p.name} style={{display:"block",width:"100%",maxWidth:720,aspectRatio:"16 / 9",objectFit:"cover",borderRadius:16,margin:"0 auto 24px"}}/>:null}
   <h1>{p.name}</h1><p className="muted">Choisis ton moyen de paiement · Paiement 100 % sécurisé</p>
   <div className="paychoice-stage"><div className="grid pay-card-grid">
    <PaymentCard method="stripe" title="Stripe" subtitle={stripeSubtitle} href={"/pay/"+p.id+"/stripe"} setting={cardSettings.stripe}/>
    <PaymentCard method="papi" title="Papi" subtitle={papiSubtitle} href={"/pay/"+p.id+"/papi"} setting={cardSettings.papi}/>
   </div></div>
   <p className="muted">Tes informations de paiement sont protégées. Le paiement est confirmé par le fournisseur avant l'accès au téléchargement.</p>
  </section>
 </main>;
}
