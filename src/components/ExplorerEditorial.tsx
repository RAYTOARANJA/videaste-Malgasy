"use client";
import "./ExplorerEditorial.css";
import RichText from "@/components/RichText";
import {useEffect,useMemo,useState} from "react";

type AnyRecord=Record<string,any>;
type Props={categories:AnyRecord[];featuredCards:AnyRecord[];products:AnyRecord[];settings?:AnyRecord;isMadagascar?:boolean};
const fallbackGallery=[{id:"gallery-1",title:"Images à découvrir",subtitle:"Ressources créatives sélectionnées",image_urls:[]}];
function Media({url,alt="",className=""}:{url?:string;alt?:string;className?:string}){
 if(!url)return <div className={"explorer-media-placeholder "+className}>EDIT MARKET PRO</div>;
 if(/\.(mp4|webm|ogg|m4v)(\?.*)?$/i.test(url))return <video className={className} src={url} autoPlay muted loop playsInline aria-label={alt}/>;
 return <img className={className} src={url} alt={alt} loading="lazy"/>;
}
export default function ExplorerEditorial({categories,featuredCards,products,settings={},isMadagascar=false}:Props){
 const visible=categories.filter(c=>c.visible!==false);
 const [active,setActive]=useState(0);
 const [galleryIndexes,setGalleryIndexes]=useState<Record<string,number>>({});
 const current=visible[active]||visible[0];
 useEffect(()=>{if(visible.length<2)return;const id=window.setInterval(()=>setActive(v=>(v+1)%visible.length),8500);return()=>window.clearInterval(id)},[visible.length]);
 const byId=useMemo(()=>new Map<string,AnyRecord>(products.map(p=>[p.id,p] as [string,AnyRecord])),[products]);
 const heroProduct=byId.get(settings.hero_product_id)||products.find(p=>p.id===settings.hero_product_id);
 const bottomProduct=byId.get(settings.bottom_product_id)||products.find(p=>p.id===settings.bottom_product_id);
 const galleries=Array.isArray(settings.gallery_sections)?settings.gallery_sections:fallbackGallery;
 const cards=Array.isArray(settings.value_cards)?settings.value_cards:[];
 const floating=settings.floating_note||{};
 const preview=settings.bottom_media||{};
 const featured=(card:AnyRecord)=>byId.get(card.product_id);
 const price=(p:AnyRecord)=>isMadagascar?new Intl.NumberFormat("fr-FR").format(Number(p.price_ariary||0))+" Ar":(Number(p.price_eur_cents||0)/100).toLocaleString("fr-FR",{minimumFractionDigits:2,maximumFractionDigits:2})+" €";
 return <div className="explorer-editorial">
  <section className="ex-hero-stage">
   <div className="ex-hero-media" key={current?.id||"default"}>
    {current?.background_video_url?<Media url={current.background_video_url} alt={current.title}/>:<Media url={current?.hero_image_url||current?.background_image_url||current?.image_url} alt={current?.title}/>}
    <div className="ex-hero-shade"/>
   </div>
   <div className="ex-hero-copy"><span className="ex-kicker">{settings.hero_eyebrow||"EDIT MARKET PRO · CREATIVE MARKETPLACE"}</span><h1><RichText value={settings.hero_title||"Explorez votre univers créatif."}/></h1><p><RichText value={settings.hero_description||"Des ressources soigneusement sélectionnées pour donner vie à vos idées."}/></p><a href="#explorer-products" className="ex-hero-cta"><RichText value={settings.hero_cta||"Explorer les ressources"}/> <span>↗</span></a></div>
   <div className="ex-category-rail" aria-label="Catégories">
    {visible.map((c,i)=><button type="button" key={c.id||c.slug} className={"ex-category-tile "+(i===active?"is-active":"")} onClick={()=>setActive(i)} aria-pressed={i===active}>
     <span className="ex-category-thumb"><Media url={c.tile_image_url||c.image_url} alt={c.title}/></span><span className="ex-category-name"><RichText value={c.title}/></span><span className="ex-category-arrow">↗</span>
    </button>)}
   </div>
   <div className="ex-hero-progress"><span style={{width:visible.length?((active+1)/visible.length*100)+"%":"0%"}}/></div>
  </section>

  <section className="ex-intro-row"><div><span className="ex-kicker">{settings.intro_eyebrow||"DES OUTILS POUR CRÉER"}</span><h2>{settings.intro_title||"Tout commence par une bonne ressource."}</h2></div><p>{settings.intro_description||"Découvrez des collections pensées pour les créateurs, monteurs et artistes visuels."}</p></section>
  {cards.length>0&&<section className="ex-value-cards">{cards.slice(0,3).map((c:AnyRecord,i:number)=><article className="ex-value-card" key={c.id||i}><span className="ex-value-icon">{c.icon||["✳","◈","✦"][i]}</span><h3><RichText value={c.title||"Pensé pour créer"}/></h3><p><RichText value={c.description||""}/></p></article>)}</section>}
  {floating?.visible!==false&&(floating.title||floating.value||floating.description)&&<div className="ex-floating-note"><span>{floating.title||"NOTRE UNIVERS"}</span><b>{floating.value||"∞"}</b><p>{floating.description||""}</p></div>}

  {heroProduct&&<section className="ex-product-feature ex-product-feature-top"><div className="ex-product-feature-copy"><span className="ex-kicker">{settings.hero_product_eyebrow||"À LA UNE"}</span><h2><RichText value={heroProduct.name}/></h2><p><RichText value={heroProduct.description||""}/></p><div className="ex-product-meta">{price(heroProduct)&&<b>{price(heroProduct)}</b>}<a href={"/product/"+heroProduct.id}>Découvrir le produit ↗</a></div></div><a className="ex-product-feature-visual" href={"/product/"+heroProduct.id}><Media url={heroProduct.preview_url||heroProduct.preview_image_url||heroProduct.image_url} alt={heroProduct.name}/><span>APERÇU EXCLUSIF</span></a></section>}

  {galleries.map((g:AnyRecord,idx:number)=>{const images=Array.isArray(g.image_urls)?g.image_urls.filter(Boolean):[];const index=galleryIndexes[g.id||String(idx)]||0;return <section className="ex-gallery-section" key={g.id||idx}><div className="ex-gallery-heading"><div><span className="ex-kicker">{g.eyebrow||"SÉLECTION VISUELLE"}</span><h2><RichText value={g.title||"Inspiration & ressources"}/></h2><p>{g.description||""}</p></div><div className="ex-gallery-controls"><button type="button" aria-label="Image précédente" onClick={()=>setGalleryIndexes(v=>({...v,[g.id||String(idx)]:images.length?(index-1+images.length)%images.length:0}))}>←</button><button type="button" aria-label="Image suivante" onClick={()=>setGalleryIndexes(v=>({...v,[g.id||String(idx)]:images.length?(index+1)%images.length:0}))}>→</button></div></div><div className="ex-gallery-track">{images.length?images.map((url:string,i:number)=><div className="ex-gallery-item" key={url+"-"+i} style={{"--gallery-delay":i*90+"ms"} as React.CSSProperties}><Media url={url} alt={g.title}/></div>):<div className="ex-gallery-empty">Ajoute plusieurs images dans la personnalisation Explorer pour créer cette galerie.</div>}</div><div className="ex-gallery-caption">{g.caption||"Une collection qui donne une nouvelle dimension à vos projets."}</div></section>})}

  {featuredCards.some(c=>c.visible!==false&&featured(c))&&<section className="ex-curated-products"><div className="ex-gallery-heading"><div><span className="ex-kicker">SÉLECTION ÉDITORIALE</span><h2>{settings.gallery_products_title||"Les essentiels visuels"}</h2><p>{settings.gallery_products_description||"Des produits avec aperçu image, sélectionnés pour vous."}</p></div></div><div className="ex-curated-track">{featuredCards.filter(c=>c.visible!==false&&featured(c)).map((c:AnyRecord)=><a className="ex-curated-card" href={"/product/"+c.product_id} key={c.id}><div className="ex-curated-image"><Media url={c.image_url||featured(c)?.preview_image_url||featured(c)?.image_url} alt={c.title||featured(c)?.name}/><span>VOIR LE PRODUIT ↗</span></div><h3><RichText value={c.title||featured(c)?.name}/></h3><p><RichText value={c.subtitle||featured(c)?.description||""}/></p></a>)}</div></section>}

  {bottomProduct&&<section className="ex-product-feature ex-product-feature-bottom"><a className="ex-product-feature-visual" href={"/product/"+bottomProduct.id}><Media url={bottomProduct.preview_image_url||bottomProduct.image_url||bottomProduct.preview_url} alt={bottomProduct.name}/><span>CHOIX DE LA COMMUNAUTÉ</span></a><div className="ex-product-feature-copy"><span className="ex-kicker">{settings.bottom_product_eyebrow||"À NE PAS MANQUER"}</span><h2><RichText value={bottomProduct.name}/></h2><p><RichText value={bottomProduct.description||""}/></p><div className="ex-product-meta">{price(bottomProduct)&&<b>{price(bottomProduct)}</b>}<a href={"/product/"+bottomProduct.id}>Voir le produit ↗</a></div></div></section>}
  {(preview.url||preview.title||preview.description)&&<section className="ex-bottom-media"><div className="ex-bottom-media-copy"><span className="ex-kicker">{preview.eyebrow||"DÉCOUVREZ AUSSI"}</span><h2>{preview.title||"L'inspiration continue."}</h2><p><RichText value={preview.description||""}/></p></div><div className="ex-bottom-media-visual"><Media url={preview.url} alt={preview.title}/></div></section>}
  <div className="ex-bottom-note"><RichText value={settings.bottom_note||"Créez sans limites. Explorez, imaginez, réalisez."}/></div>
 </div>
}
