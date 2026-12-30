import type {Metadata} from "next";
import Script from "next/script";
import "./globals.css";
import {db} from "@/lib/server";
import {headers} from "next/headers";
import LocaleTools from "@/components/LocaleTools";
import PublicTheme from "@/components/PublicTheme";
import {DEFAULT_CATEGORIES} from "@/lib/categories";
export const dynamic="force-dynamic";
const siteUrl=(process.env.NEXT_PUBLIC_SITE_URL||"https://editmarketpro.com").replace(/\/$/,"");
export const metadata:Metadata={
 metadataBase:new URL(siteUrl),
 title:{default:"Edit Market Pro | Ressources créatives premium",template:"%s | Edit Market Pro"},
 description:"Découvrez des LUTs, presets, templates vidéo, transitions et ressources créatives premium sur Edit Market Pro.",
 applicationName:"Edit Market Pro",
 alternates:{canonical:"/"},
 openGraph:{type:"website",locale:"fr_FR",url:siteUrl,siteName:"Edit Market Pro",title:"Edit Market Pro | Ressources créatives premium",description:"LUTs, presets, templates vidéo, transitions et ressources créatives pour vos projets.",images:[{url:"/opengraph-image",width:1200,height:630,alt:"Edit Market Pro — Ressources créatives premium"}]},
 twitter:{card:"summary_large_image",title:"Edit Market Pro | Ressources créatives premium",description:"LUTs, presets, templates vidéo et ressources créatives premium.",images:["/opengraph-image"]},
 robots:{index:true,follow:true,googleBot:{index:true,follow:true,"max-image-preview":"large","max-snippet":-1,"max-video-preview":-1}}
};
export default async function RootLayout({children}:{children:React.ReactNode}){
 const requestHeaders=await headers();
 const country=(requestHeaders.get("x-vercel-ip-country")||requestHeaders.get("cf-ipcountry")||"").toUpperCase();
 const countryLocales:Record<string,string>={MG:"fr",FR:"fr",BE:"fr",CH:"fr",CA:"fr",ES:"es",MX:"es",AR:"es",DE:"de",AT:"de",PT:"pt",BR:"pt",AO:"pt",MZ:"pt",GB:"en",US:"en",AU:"en",NZ:"en",PH:"en",IN:"en",SG:"en",ZA:"en"};
 const initialLocale=countryLocales[country]||"en";
 let fonts:any[]=[];let menuCategories:{title:string;slug:string}[]=[];let siteIdentity:any={};
 try{
  const client=db();
  const [{data:assets},{data:explorer}]=await Promise.all([
   client.from("emp_design_assets").select("fonts,site_identity").eq("id",1).maybeSingle(),
   client.from("emp_explorer_settings").select("settings").eq("id",1).maybeSingle()
  ]);
  fonts=Array.isArray(assets?.fonts)?assets.fonts:[];siteIdentity=assets?.site_identity&&typeof assets.site_identity==="object"?assets.site_identity:{};
  const saved=Array.isArray(explorer?.settings?.categories)&&explorer.settings.categories.length?explorer.settings.categories:DEFAULT_CATEGORIES;
  menuCategories=saved.filter((c:any)=>c&&c.visible!==false&&c.slug).map((c:any)=>({title:String(c.title||c.name||c.slug),slug:String(c.slug)}));
 }catch{}
 const brand=country==="MG"?"Vidéaste Malgache":"Edit Market Pro";
 const analyticsDomain=process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN;
 return <html lang={initialLocale}><body><LocaleTools initialLocale={initialLocale}/>
  {fonts.length>0&&<style>{fonts.map(font=>{const family=String(font.family||font.name||"").replace(/["\\]/g,"");const format=font.format==="woff2"?"woff2":font.format==="woff"?"woff":font.format==="otf"?"opentype":"truetype";return '@font-face{font-family:"'+family+'";src:url("'+String(font.url)+'") format("'+format+'");font-display:swap}'}).join(" ")}{(()=>{const categoryFont=fonts.find(font=>String(font.family||font.name||"").trim().toLowerCase()==="categorei titre");const subcategoryFont=fonts.find(font=>String(font.family||font.name||"").trim().toLowerCase()==="sous categorei");const descriptionFont=fonts.find(font=>String(font.family||font.name||"").trim().toLowerCase()==="description product");const nameProductFont=fonts.find(font=>["name product","nem product"].includes(String(font.family||font.name||"").trim().toLowerCase()));return (categoryFont?' :root{--emp-category-title-font:"'+String(categoryFont.family||categoryFont.name).replace(/["\\]/g,"")+'",sans-serif}':"")+(subcategoryFont?' :root{--emp-subcategory-title-font:"'+String(subcategoryFont.family||subcategoryFont.name).replace(/["\\]/g,"")+'",sans-serif}':"")+(descriptionFont?' :root{--emp-product-description-font:"'+String(descriptionFont.family||descriptionFont.name).replace(/["\\]/g,"")+'",sans-serif}':"")+(nameProductFont?' :root{--emp-product-name-font:"'+String(nameProductFont.family||nameProductFont.name).replace(/["\\]/g,"")+'",sans-serif}':"")})()}</style>}
  {fonts.some(font=>String(font.family||font.name||"").trim().toLowerCase()==="titre du site")&&<style>{':root{--emp-site-title-font:"TITRE DU SITE",sans-serif}'}</style>}
  <PublicTheme brand={brand} categories={menuCategories} brandColor={country==="MG"?String(siteIdentity.brand_color_madagascar||"#ffffff"):String(siteIdentity.brand_color||"#ffffff")} brandAlignment={["left","center","right"].includes(siteIdentity.brand_alignment)?siteIdentity.brand_alignment:"left"} logoSize={Math.min(72,Math.max(20,Number(siteIdentity.brand_logo_size)||30))}>{children}</PublicTheme>
  {analyticsDomain&&<Script defer data-domain={analyticsDomain} src="https://plausible.io/js/script.js" strategy="afterInteractive"/>}
 </body></html>;
}
