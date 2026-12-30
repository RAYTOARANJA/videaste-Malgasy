import {notFound,redirect} from "next/navigation";
import {cookies,headers} from "next/headers";
import {db} from "@/lib/server";
import HlsVideo from "@/components/HlsVideo";
import SiteBrand from "@/components/SiteBrand";
import type React from "react";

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

/* ---------- Textes (mêmes langues que le site) ---------- */
const fr={
 secure:"Paiement 100 % sécurisé",buy:"Tu achètes",title:"Choisis ton moyen de paiement",lead:"Dis-nous où tu es, on te montre où cliquer.",where:"Où es-tu ?",
 mg:"Je suis à Madagascar",mgSub:"Je paie en Ariary, par Mobile Money",intl:"Je suis à l'étranger",intlSub:"Je paie en euros, par carte bancaire",
 okMg:"Parfait ! Clique sur le cadre Mobile Money ↓",okIntl:"Parfait ! Clique sur le cadre Carte bancaire ↓",
 forMg:"Pour Madagascar",forIntl:"Pour l'international",money:"Mobile Money",card:"Carte bancaire",localClients:"Clients de Madagascar",intlClients:"Clients internationaux",
 p1:"Choisis ton opérateur",p2:"Entre ton numéro",p3:"Confirme sur ton téléphone",c1:"Entre les informations de ta carte",c2:"Valide avec ta banque si demandé",c3:"Accède à ton téléchargement",
 payMg:"Payer en Ariary (Mobile Money)",payCard:"Payer en euros (carte)",amount:"Montant",confirm:"Confirme avec ton code secret",yourCard:"TA CARTE",
 protect:"Tes informations de paiement sont protégées. Le paiement est confirmé par le fournisseur avant l'accès au téléchargement."
};
const TEXTS:Record<string,typeof fr>={
 fr,
 mg:{secure:"Fandoavana azo antoka 100%",buy:"Vidinao",title:"Fidio ny fomba fandoavanao",lead:"Lazao hoe aiza ianao, dia hasehonay izay tokony tsindriana.",where:"Aiza ianao?",
  mg:"Eto Madagasikara aho",mgSub:"Mandoa Ariary amin'ny Mobile Money",intl:"Any ivelany aho",intlSub:"Mandoa euro amin'ny karatra banky",
  okMg:"Tsara! Tsindrio ny Mobile Money ↓",okIntl:"Tsara! Tsindrio ny Karatra banky ↓",
  forMg:"Ho an'i Madagasikara",forIntl:"Ho an'ny any ivelany",money:"Mobile Money",card:"Karatra banky",localClients:"Mpanjifa eto Madagasikara",intlClients:"Mpanjifa iraisam-pirenena",
  p1:"Fidio ny opérateur",p2:"Ampidiro ny laharanao",p3:"Hamarino amin'ny findainao",c1:"Ampidiro ny momba ny karatrao",c2:"Hamarino amin'ny bankinao raha angatahina",c3:"Alaivo ny rakitrao",
  payMg:"Handoa Ariary (Mobile Money)",payCard:"Handoa euro (karatra)",amount:"Vola aloa",confirm:"Hamarino amin'ny kaody miafinao",yourCard:"KARATRAO",
  protect:"Voaaro ny momba ny fandoavanao. Hamarinin'ny mpamatsy tolotra ny fandoavana vao afaka maka ny rakitra."},
 en:{secure:"100% secure payment",buy:"You are buying",title:"Choose your payment method",lead:"Tell us where you are and we'll show you where to click.",where:"Where are you?",
  mg:"I'm in Madagascar",mgSub:"I pay in Ariary with Mobile Money",intl:"I'm abroad",intlSub:"I pay in euros by bank card",
  okMg:"Great! Click the Mobile Money box ↓",okIntl:"Great! Click the Bank card box ↓",
  forMg:"For Madagascar",forIntl:"International",money:"Mobile Money",card:"Bank card",localClients:"Customers in Madagascar",intlClients:"International customers",
  p1:"Choose your provider",p2:"Enter your number",p3:"Confirm on your phone",c1:"Enter your card details",c2:"Approve with your bank if asked",c3:"Get your download",
  payMg:"Pay in Ariary (Mobile Money)",payCard:"Pay in euros (card)",amount:"Amount",confirm:"Confirm with your secret code",yourCard:"YOUR CARD",
  protect:"Your payment details are protected. The provider confirms payment before download access is granted."},
 es:{secure:"Pago 100 % seguro",buy:"Estás comprando",title:"Elige tu método de pago",lead:"Dinos dónde estás y te mostramos dónde hacer clic.",where:"¿Dónde estás?",
  mg:"Estoy en Madagascar",mgSub:"Pago en Ariary con Mobile Money",intl:"Estoy en el extranjero",intlSub:"Pago en euros con tarjeta",
  okMg:"¡Perfecto! Haz clic en Mobile Money ↓",okIntl:"¡Perfecto! Haz clic en Tarjeta bancaria ↓",
  forMg:"Para Madagascar",forIntl:"Internacional",money:"Mobile Money",card:"Tarjeta bancaria",localClients:"Clientes de Madagascar",intlClients:"Clientes internacionales",
  p1:"Elige tu operador",p2:"Escribe tu número",p3:"Confirma en tu teléfono",c1:"Introduce los datos de tu tarjeta",c2:"Valida con tu banco si se pide",c3:"Accede a tu descarga",
  payMg:"Pagar en Ariary (Mobile Money)",payCard:"Pagar en euros (tarjeta)",amount:"Importe",confirm:"Confirma con tu código secreto",yourCard:"TU TARJETA",
  protect:"Tus datos de pago están protegidos. El proveedor confirma el pago antes de dar acceso a la descarga."},
 de:{secure:"100 % sichere Zahlung",buy:"Du kaufst",title:"Wähle deine Zahlungsart",lead:"Sag uns, wo du bist, und wir zeigen dir, wo du klicken musst.",where:"Wo bist du?",
  mg:"Ich bin in Madagaskar",mgSub:"Ich zahle in Ariary mit Mobile Money",intl:"Ich bin im Ausland",intlSub:"Ich zahle in Euro mit Bankkarte",
  okMg:"Super! Klicke auf Mobile Money ↓",okIntl:"Super! Klicke auf Bankkarte ↓",
  forMg:"Für Madagaskar",forIntl:"International",money:"Mobile Money",card:"Bankkarte",localClients:"Kunden in Madagaskar",intlClients:"Internationale Kunden",
  p1:"Anbieter wählen",p2:"Nummer eingeben",p3:"Am Telefon bestätigen",c1:"Kartendaten eingeben",c2:"Bei Bedarf mit der Bank bestätigen",c3:"Download öffnen",
  payMg:"In Ariary zahlen (Mobile Money)",payCard:"In Euro zahlen (Karte)",amount:"Betrag",confirm:"Mit Geheimcode bestätigen",yourCard:"DEINE KARTE",
  protect:"Deine Zahlungsdaten sind geschützt. Der Anbieter bestätigt die Zahlung vor dem Zugriff auf den Download."},
 pt:{secure:"Pagamento 100% seguro",buy:"Estás a comprar",title:"Escolhe o teu método de pagamento",lead:"Diz-nos onde estás e mostramos-te onde clicar.",where:"Onde estás?",
  mg:"Estou em Madagáscar",mgSub:"Pago em Ariary com Mobile Money",intl:"Estou no estrangeiro",intlSub:"Pago em euros com cartão",
  okMg:"Ótimo! Clica em Mobile Money ↓",okIntl:"Ótimo! Clica em Cartão bancário ↓",
  forMg:"Para Madagáscar",forIntl:"Internacional",money:"Mobile Money",card:"Cartão bancário",localClients:"Clientes de Madagáscar",intlClients:"Clientes internacionais",
  p1:"Escolhe o operador",p2:"Introduz o teu número",p3:"Confirma no telemóvel",c1:"Introduz os dados do cartão",c2:"Valida com o banco se pedido",c3:"Acede à tua transferência",
  payMg:"Pagar em Ariary (Mobile Money)",payCard:"Pagar em euros (cartão)",amount:"Montante",confirm:"Confirma com o teu código secreto",yourCard:"O TEU CARTÃO",
  protect:"Os teus dados de pagamento estão protegidos. O fornecedor confirma o pagamento antes de dar acesso ao ficheiro."}
};
/* Même règle de choix de langue que src/app/layout.tsx */
async function getTexts(){
 const [requestHeaders,cookieStore]=await Promise.all([headers(),cookies()]);
 const country=(requestHeaders.get("x-vercel-ip-country")||requestHeaders.get("cf-ipcountry")||"").toUpperCase();
 const byCountry:Record<string,string>={MG:"mg",FR:"fr",BE:"fr",CH:"fr",CA:"fr",ES:"es",MX:"es",AR:"es",DE:"de",AT:"de",PT:"pt",BR:"pt",AO:"pt",MZ:"pt",GB:"en",US:"en",AU:"en",NZ:"en",PH:"en",IN:"en",SG:"en",ZA:"en"};
 const saved=cookieStore.get("emp_locale")?.value||"";
 return TEXTS[saved]||TEXTS[byCountry[country]||"en"];
}

/* ---------- Logos des moyens de paiement ---------- */
/* Logos présents dans le dépôt GitHub : les réglages admin restent prioritaires. */
const DEFAULT_OPERATOR_LOGOS:Record<string,string>={
 MVOLA:"/payment-logos/mvola.png",
 ORANGE_MONEY:"/payment-logos/orange-money.png",
 AIRTEL_MONEY:"/payment-logos/airtel-money.png"
};
const VISA_LOGO="/payment-logos/visa.svg";
const MASTERCARD_LOGO="/payment-logos/mastercard.svg";

/* ---------- Styles de la page ---------- */
const pageStyles=String.raw`
.emp-pay{padding-bottom:48px;color:#fff}
.emp-product{display:flex;flex-wrap:wrap;align-items:center;gap:22px;padding:24px 0;animation:emp-drop .7s ease both}
.emp-product img{display:block;width:208px;max-width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:16px;border:1px solid rgba(255,255,255,.14)}
.emp-product small{display:block;font-size:13px;color:#a3a3a3}
.emp-product h2{margin:4px 0 0;font-size:22px}
.emp-title{margin:0;font-size:clamp(30px,5vw,50px);line-height:1.08;letter-spacing:-.03em;font-weight:800}
.emp-lead{margin:12px 0 22px;font-size:17px;color:#bdbdbd}
.emp-radio{position:absolute!important;opacity:0!important;width:1px!important;height:1px!important;padding:0!important;margin:0!important;border:0!important}
.emp-tiles{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
.emp-tile{display:flex;align-items:center;gap:16px;padding:20px;border-radius:22px;border:2px solid rgba(255,255,255,.16);background:#0d0d0d;cursor:pointer;transition:transform .2s,border-color .25s,background .25s}
.emp-tile:hover{transform:translateY(-2px)}
.emp-ico{flex:none;width:56px;height:56px;border-radius:18px;background:#1b1b1b;display:flex;align-items:center;justify-content:center;transition:background .25s,color .25s}
.emp-tile-text{flex:1;min-width:0}
.emp-tile-text b{display:block;font-size:18px}
.emp-tile-text small{display:block;margin-top:4px;font-size:14px;color:#bdbdbd}
.emp-check{flex:none;width:28px;height:28px;border-radius:50%;border:2px solid #777;display:flex;align-items:center;justify-content:center;color:transparent}
.emp-hint{min-height:24px;margin:16px 0 24px;text-align:center;font-size:15px;font-weight:600;color:#ffdb00}
.emp-hint span{display:none}
#emp-mg:focus-visible~.emp-tiles [for=emp-mg],#emp-intl:focus-visible~.emp-tiles [for=emp-intl]{outline:2px solid #ffdb00;outline-offset:4px}
#emp-mg:checked~.emp-tiles [for=emp-mg]{border-color:#ffdb00;background:#1c1905}
#emp-mg:checked~.emp-tiles [for=emp-mg] .emp-ico{background:#ffdb00;color:#0d0d0d}
#emp-mg:checked~.emp-tiles [for=emp-mg] .emp-check{background:#ffdb00;border-color:#ffdb00;color:#0d0d0d}
#emp-intl:checked~.emp-tiles [for=emp-intl]{border-color:#fff;background:#1a1a1a}
#emp-intl:checked~.emp-tiles [for=emp-intl] .emp-ico,#emp-intl:checked~.emp-tiles [for=emp-intl] .emp-check{background:#fff;border-color:#fff;color:#0d0d0d}
#emp-mg:checked~.emp-hint .for-mg,#emp-intl:checked~.emp-hint .for-intl{display:inline}
.pay-card-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px;align-items:stretch}
.pay-card{display:flex;flex-direction:column;min-width:0;overflow:hidden;border-radius:28px;border:1px solid rgba(255,255,255,.16);background:#0d0d0d;color:#fff;font-family:var(--card-font);box-shadow:0 18px 48px rgba(0,0,0,.4);animation:emp-rise .8s cubic-bezier(.2,.8,.2,1) backwards;transition:translate .4s,border-color .3s,opacity .3s,box-shadow .4s}
.pay-card[data-method=stripe]{animation-delay:.15s}
.pay-card:hover{translate:0 -8px;border-color:#ffdb00}
.pay-card:focus-visible{outline:2px solid #ffdb00;outline-offset:4px}
#emp-mg:checked~.pay-card-grid [data-method=papi],#emp-intl:checked~.pay-card-grid [data-method=stripe]{border-color:#ffdb00;box-shadow:0 24px 60px rgba(255,219,0,.14)}
#emp-mg:checked~.pay-card-grid [data-method=stripe],#emp-intl:checked~.pay-card-grid [data-method=papi]{opacity:.5}
.pay-card__art{position:relative;height:210px;overflow:hidden;background:#141414;pointer-events:none}
.pay-card__art video,.pay-card__art iframe{position:absolute;inset:0;width:100%;height:100%;border:0;object-fit:cover;pointer-events:none}
.pay-card__badge{position:absolute;z-index:2;left:24px;top:22px;padding:7px 12px;border-radius:99px;font-size:13px;font-weight:700;background:rgba(0,0,0,.6);border:1px solid rgba(255,255,255,.2)}
.emp-phone{position:absolute;right:34px;top:26px;width:120px;height:220px;border-radius:24px;background:#050505;border:3px solid #3a3a3a;text-align:center;animation:emp-float 6s ease-in-out infinite}
.emp-phone i{display:block;width:40px;height:8px;margin:9px auto;border-radius:8px;background:#2a2a2a}
.emp-phone small{display:block;margin-top:22px;font-size:11px;color:#a3a3a3}
.emp-phone b{display:block;margin-top:6px;font-size:15px}
.emp-phone em{display:block;margin:18px 8px 0;padding:9px;border-radius:10px;background:#ffdb00;color:#0d0d0d;font-size:10px;font-style:normal;font-weight:700;animation:emp-toast 5s ease-in-out infinite}
.emp-bank{position:absolute;right:26px;top:62px;width:200px;height:124px;border-radius:16px;background:linear-gradient(135deg,#3b3b3b,#111);border:1px solid rgba(255,255,255,.28);box-shadow:0 20px 40px rgba(0,0,0,.6);animation:emp-float 6s ease-in-out -3s infinite}
.emp-bank i{position:absolute;left:18px;top:22px;width:34px;height:26px;border-radius:6px;background:#ffdb00}
.emp-bank b{position:absolute;left:18px;bottom:36px;font-size:15px;letter-spacing:.16em}
.emp-bank small{position:absolute;left:18px;bottom:14px;font-size:10px;letter-spacing:.1em;color:#bdbdbd}
.pay-card__body{display:flex;flex:1;flex-direction:column;gap:18px;padding:24px}
.pay-card__title{margin:0;color:var(--card-title-color);font-family:var(--card-font)!important;font-size:26px}
.pay-card__subtitle{margin:6px 0 0;color:var(--card-subtitle-color);font-family:var(--card-font)!important;font-size:15px}
.emp-logos{display:flex;flex-wrap:wrap;align-items:center;gap:14px;min-height:64px}
.emp-logos img{display:block;height:64px;width:auto;border-radius:14px}
.pay-card[data-method=papi] .emp-logos img{width:64px;box-shadow:0 0 0 1px rgba(255,255,255,.18)}
.pay-card[data-method=stripe] .emp-logos img{height:56px;border-radius:8px}
.emp-price{font-size:36px;font-weight:800;letter-spacing:-.02em}
.emp-steps{margin:0;padding-left:20px;font-size:14px;line-height:1.9;color:#bdbdbd}
.emp-cta{position:relative;display:flex;align-items:center;justify-content:center;gap:12px;min-height:60px;margin-top:auto;padding:0 16px;overflow:hidden;border-radius:16px;background:#ffdb00;color:#0d0d0d;font-size:16px;font-weight:800;text-align:center}
.pay-card[data-method=stripe] .emp-cta{background:#fff}
.emp-cta::after{content:"";position:absolute;top:0;bottom:0;left:-90px;width:70px;background:linear-gradient(100deg,transparent,rgba(255,255,255,.75),transparent);animation:emp-shine 3.2s ease-in-out infinite}
.emp-cta svg{flex:none;animation:emp-nudge 1.3s ease-in-out infinite}
.emp-protect b{color:#fff}
.emp-protect{max-width:620px;margin:28px auto 0;text-align:center;font-size:14px;line-height:1.6;color:#a3a3a3}
@keyframes emp-rise{from{opacity:0;transform:translateY(36px)}}
@keyframes emp-drop{from{opacity:0;transform:translateY(-14px)}}
@keyframes emp-shine{0%{left:-90px}55%,100%{left:110%}}
@keyframes emp-nudge{50%{transform:translateX(6px)}}
@keyframes emp-float{0%,100%{transform:translateY(0) rotate(-5deg)}50%{transform:translateY(-10px) rotate(-2deg)}}
@keyframes emp-toast{0%,12%{opacity:0;transform:translateY(12px)}22%,85%{opacity:1;transform:translateY(0)}100%{opacity:0;transform:translateY(-8px)}}
@media(max-width:760px){.emp-tiles,.pay-card-grid{grid-template-columns:minmax(0,1fr)}.emp-tile{padding:16px;gap:12px}.pay-card__body{padding:20px}}
@media(prefers-reduced-motion:reduce){.emp-pay *,.emp-pay *::after{animation:none!important;transition:none!important}}
`;

/* ---------- Un cadre de paiement (tout le cadre est cliquable) ---------- */
function PaymentCard({method,href,setting,badge,title,subtitle,price,logos,steps,button,art}:{method:"stripe"|"papi";href:string;setting?:CardSetting;badge:string;title:string;subtitle:string;price:string;logos:{src:string;alt:string}[];steps:string[];button:string;art:React.ReactNode}){
 const video=videoSource(setting?.videoUrl),font=safeFont(setting?.fontFamily);
 const style={"--card-title-color":safeColor(setting?.titleColor),"--card-subtitle-color":safeColor(setting?.subtitleColor),"--card-font":'"'+font+'",system-ui,sans-serif'} as React.CSSProperties;
 return <a className="pay-card" data-method={method} href={href} style={style}>
  <link rel="stylesheet" href={"https://fonts.googleapis.com/css2?family="+encodeURIComponent(font).replace(/%20/g,"+")+":wght@400;500;600;700;800&display=swap"}/>
  <div className="pay-card__art" aria-hidden="true">
   <span className="pay-card__badge">{badge}</span>
   {video?(video.kind==="file"||video.kind==="hls"?<HlsVideo src={video.src} title={"Vidéo décorative "+title}/>:<iframe src={video.src} title={"Vidéo décorative "+title} allow="autoplay; encrypted-media; picture-in-picture" tabIndex={-1}/>):art}
  </div>
  <div className="pay-card__body">
   <div><h3 className="pay-card__title">{title}</h3><p className="pay-card__subtitle">{subtitle}</p></div>
   <div className="emp-logos">{logos.map(logo=><img key={logo.src} src={logo.src} alt={logo.alt}/>)}</div>
   <div className="emp-price">{price}</div>
   <ol className="emp-steps">{steps.map(step=><li key={step}>{step}</li>)}</ol>
   <span className="emp-cta">{button}<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#0D0D0D" strokeWidth={3}><path d="M4 12h16M13 5l7 7-7 7"/></svg></span>
  </div>
 </a>;
}

const icon={width:28,height:28,viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.8,strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":true} as const;
const check=<span className="emp-check" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3.5}><path d="M5 12l5 5 9-10"/></svg></span>;

export default async function Pay({params}:{params:Promise<{produit:string}>}){
 const {produit}=await params, database=db();
 const [{data:p},{data:design}]=await Promise.all([
  database.from("emp_products").select("id,name,price_ariary,price_eur_cents,image_url,is_free").eq("id",produit).eq("published",true).maybeSingle(),
  database.from("emp_checkout_design_settings").select("settings").eq("id",1).maybeSingle()
 ]);
 if(!p)notFound();
 if(p.is_free===true)redirect("/product/"+p.id);
 const cardSettings=(design?.settings as {cardSettings?:CardSettings}|null)?.cardSettings||{};
 const operatorLogos=(design?.settings as {payment?:{logos?:Record<string,string>}}|null)?.payment?.logos||{};
 const operatorLogo=(key:string)=>typeof operatorLogos[key]==="string"&&operatorLogos[key].trim()?operatorLogos[key].trim():DEFAULT_OPERATOR_LOGOS[key];
 const t=await getTexts();
 const requestHeaders=await headers();
 const country=(requestHeaders.get("x-vercel-ip-country")||requestHeaders.get("cf-ipcountry")||"").toUpperCase();
 const siteBrand=country==="MG"?"Vidéaste Malgache":"Edit Market Pro";
 const {data:brandAssets}=await database.from("emp_design_assets").select("logo_url").eq("id",1).maybeSingle();
 const logoUrl=typeof brandAssets?.logo_url==="string"?brandAssets.logo_url:"";
 const stripePrice=(p.price_eur_cents/100).toFixed(2)+" €";
 const papiPrice=new Intl.NumberFormat("fr-FR").format(p.price_ariary)+" Ar";

 return <main className="wrap emp-pay" data-no-translate><style>{pageStyles}</style>
  <header className="top"><SiteBrand brandName={siteBrand} logoUrl={logoUrl} size={38}/></header>

  <section className="emp-product">
   {p.image_url?<img src={p.image_url} alt={"Miniature — "+p.name}/>:null}
   <div><small>{t.buy}</small><h2>{p.name}</h2></div>
  </section>

  <h1 className="emp-title">{t.title}</h1>
  <p className="emp-lead">{t.lead}</p>

  <div role="radiogroup" aria-label={t.where}>
   <input className="emp-radio" type="radio" name="emp-where" id="emp-mg"/>
   <input className="emp-radio" type="radio" name="emp-where" id="emp-intl"/>
   <div className="emp-tiles">
    <label className="emp-tile" htmlFor="emp-mg">
     <span className="emp-ico"><svg {...icon}><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg></span>
     <span className="emp-tile-text"><b>{t.mg}</b><small>{t.mgSub}</small></span>{check}
    </label>
    <label className="emp-tile" htmlFor="emp-intl">
     <span className="emp-ico"><svg {...icon}><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/></svg></span>
     <span className="emp-tile-text"><b>{t.intl}</b><small>{t.intlSub}</small></span>{check}
    </label>
   </div>
   <div className="emp-hint" aria-live="polite"><span className="for-mg">{t.okMg}</span><span className="for-intl">{t.okIntl}</span></div>

   <div className="pay-card-grid">
    <PaymentCard method="papi" href={"/pay/"+p.id+"/papi"} setting={cardSettings.papi}
     badge={t.forMg} title={t.money} subtitle={"via PAPI · "+t.localClients} price={papiPrice}
     logos={[{src:operatorLogo("MVOLA"),alt:"MVola"},{src:operatorLogo("ORANGE_MONEY"),alt:"Orange Money"},{src:operatorLogo("AIRTEL_MONEY"),alt:"Airtel Money"}]}
     steps={[t.p1,t.p2,t.p3]} button={t.payMg}
     art={<div className="emp-phone"><i/><small>{t.amount}</small><b>{papiPrice}</b><em>{t.confirm}</em></div>}/>
    <PaymentCard method="stripe" href={"/pay/"+p.id+"/stripe"} setting={cardSettings.stripe}
     badge={t.forIntl} title={t.card} subtitle={"via Stripe · "+t.intlClients} price={stripePrice}
     logos={[{src:VISA_LOGO,alt:"Visa"},{src:MASTERCARD_LOGO,alt:"Mastercard"}]}
     steps={[t.c1,t.c2,t.c3]} button={t.payCard}
     art={<div className="emp-bank"><i/><b>•••• •••• ••••</b><small>{t.yourCard}</small></div>}/>
   </div>
  </div>

  <p className="emp-protect"><b>🔒 {t.secure}</b><br/>{t.protect}</p>
 </main>;
}
