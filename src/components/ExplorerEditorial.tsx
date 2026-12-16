"use client";
import "./ExplorerEditorial.css";
import RichText from "@/components/RichText";
import React,{useCallback,useEffect,useMemo,useRef,useState} from "react";

type AnyRecord=Record<string,any>;
type Props={categories:AnyRecord[];featuredCards:AnyRecord[];products:AnyRecord[];settings?:AnyRecord;isMadagascar?:boolean};
const fallbackGallery=[{id:"gallery-1",title:"Images à découvrir",subtitle:"Ressources créatives sélectionnées",image_urls:[]}];
function Media({url,alt="",className=""}:{url?:string;alt?:string;className?:string}){
 if(!url)return <div className={"explorer-media-placeholder "+className}>EDIT MARKET PRO</div>;
 if(/\.(mp4|webm|ogg|m4v)(\?.*)?$/i.test(url))return <video className={className} src={url} autoPlay muted loop playsInline aria-label={alt}/>;
 return <img className={className} src={url} alt={alt} loading="lazy"/>;
}
export default function ExplorerEditorial({categories,featuredCards,products,settings={},isMadagascar=false}:Props){
 const visible=useMemo(()=>categories.filter(c=>c.visible!==false),[categories]);
 const [active,setActive]=useState(0);
 const activeRef=useRef(0);
 const busy=useRef(false);
 const stageRef=useRef<HTMLElement>(null);
 const cardRefs=useRef<(HTMLAnchorElement|null)[]>([]);
 const transitionRef=useRef<HTMLDivElement>(null);
 const swipeStart=useRef<number|null>(null);
 const [transition,setTransition]=useState<{url:string;clip:string}|null>(null);
 const galleryTracks=useRef<Record<string,HTMLDivElement|null>>({});
 const current=visible[active]||visible[0];
 const backgroundOf=useCallback((category:AnyRecord)=>category?.hero_image_url||category?.background_image_url||category?.image_url||"",[]);
 const cardImageOf=useCallback((category:AnyRecord)=>category?.tile_image_url||category?.image_url||"",[]);

 const go=useCallback((to:number)=>{
  const count=visible.length;
  if(count<2||busy.current)return;
  const next=(to+count)%count;
  if(next===activeRef.current)return;
  const target=cardRefs.current[next];
  const stage=stageRef.current;
  const bg=backgroundOf(visible[next]);
  if(!target||!stage||!bg){activeRef.current=next;setActive(next);return;}
  const reduce=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if(reduce){activeRef.current=next;setActive(next);return;}
  const cardRect=target.getBoundingClientRect();
  const stageRect=stage.getBoundingClientRect();
  const top=Math.max(0,cardRect.top-stageRect.top);
  const left=Math.max(0,cardRect.left-stageRect.left);
  const right=Math.max(0,stageRect.right-cardRect.right);
  const bottom=Math.max(0,stageRect.bottom-cardRect.bottom);
  const clip=`inset(${top}px ${right}px ${bottom}px ${left}px round 16px)`;
  busy.current=true;
  setTransition({url:bg,clip});
  activeRef.current=next;
  setActive(next);
 },[visible,backgroundOf]);

 useEffect(()=>{
  if(!transition)return;
  const node=transitionRef.current;
  if(!node){busy.current=false;setTransition(null);return;}
  const animation=node.animate(
   [{clipPath:transition.clip},{clipPath:"inset(0px 0px 0px 0px round 0px)"}],
   {duration:800,easing:"cubic-bezier(.65,0,.25,1)",fill:"forwards"}
  );
  animation.finished.then(()=>{busy.current=false;setTransition(null)}).catch(()=>{busy.current=false});
  return ()=>animation.cancel();
 },[transition]);

 useEffect(()=>{
  if(active>=visible.length){activeRef.current=0;setActive(0)}
 },[active,visible.length]);

 useEffect(()=>{
  if(visible.length<2)return;
  const id=window.setInterval(()=>go(activeRef.current+1),5000);
  return ()=>window.clearInterval(id);
 },[go,visible.length]);

 const move=(direction:-1|1)=>go(activeRef.current+direction);
 const onPointerDown=(event:React.PointerEvent<HTMLElement>)=>{if(event.pointerType==="mouse"&&event.button!==0)return;swipeStart.current=event.clientX};
 const onPointerUp=(event:React.PointerEvent<HTMLElement>)=>{if(swipeStart.current===null)return;const delta=event.clientX-swipeStart.current;swipeStart.current=null;if(Math.abs(delta)>50)move(delta<0?1:-1)};
 const onWheel=(event:React.WheelEvent<HTMLElement>)=>{if(Math.abs(event.deltaX)>Math.abs(event.deltaY)&&Math.abs(event.deltaX)>25){event.preventDefault();move(event.deltaX>0?1:-1)}};
 const offset=(index:number)=>{const n=visible.length;if(!n)return 0;const half=Math.floor(n/2);return((index-active+n+half)%n)-half};
 const position=(index:number):React.CSSProperties=>{
  const scales=[1,.84,.68],x=["0px","--cover-x1","--cover-x2"];
  const distance=offset(index),abs=Math.abs(distance),sign=Math.sign(distance);
  const shift=abs===0?"0px":sign<0?`calc(0px - var(${x[abs]}))`:`var(${x[abs]})`;
  if(abs<=2)return {transform:`translateX(${shift}) scale(${scales[abs]})`,opacity:1,filter:`brightness(${[1,.72,.5][abs]})`,zIndex:10-abs};
  const farShift=sign<0?"calc(0px - var(--cover-x2))":"var(--cover-x2)";
  return {transform:`translateX(${farShift}) scale(.5)`,opacity:0,zIndex:0,pointerEvents:"none"};
 };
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
  <section className="ex-hero-stage ex-coverflow-stage" ref={stageRef} onPointerDown={onPointerDown} onPointerUp={onPointerUp} onPointerCancel={()=>{swipeStart.current=null}} onWheel={onWheel} aria-roledescription="carrousel">
   <div className="ex-hero-media" key={current?.id||"default"}>
    {current?.background_video_url?<Media url={current.background_video_url} alt={current.title}/>:<div className="ex-hero-image" style={backgroundOf(current)?{backgroundImage:`url("${backgroundOf(current)}")`}:{}}/>}
    <div className="ex-hero-shade"/>
   </div>
   {transition&&<div className="ex-hero-transition" ref={transitionRef} style={{backgroundImage:`url("${transition.url}")`,clipPath:transition.clip}}/>}
   <div className="ex-hero-copy ex-category-copy">
    <span className="ex-kicker">{settings.hero_eyebrow||"EDIT MARKET PRO · CATÉGORIES"}</span>
    <h1 key={current?.id||"default"}>{current?.title?<RichText value={current.title}/>:<RichText value={settings.hero_title||"Explorez votre univers créatif."}/>}</h1>
    <p key={(current?.id||"default")+"-description"}><RichText value={current?.description||settings.hero_description||"Des ressources soigneusement sélectionnées pour donner vie à vos idées."}/></p>
    <a href={current?.slug?"/category/"+encodeURIComponent(current.slug):"#explorer-products"} className="ex-hero-cta">Explorer la catégorie </a>
   </div>
   <div className="ex-coverflow" aria-label="Catégories disponibles">
    {visible.map((category,index)=>{
     const distance=offset(index);
     return <a ref={node=>{cardRefs.current[index]=node}} href={"/category/"+encodeURIComponent(category.slug)} className={"ex-coverflow-card "+(index===active?"is-active":"")} key={category.id||category.slug} style={position(index)} aria-label={"Ouvrir la catégorie "+category.title} aria-current={index===active?"true":undefined} tabIndex={Math.abs(distance)<=2?0:-1}>
      {cardImageOf(category)?<img src={cardImageOf(category)} alt="" draggable={false}/>:<span className="ex-coverflow-placeholder"/>}
      <span className="ex-coverflow-card-label"><RichText value={category.title}/></span>
     </a>
    })}
   </div>
   <div className="ex-hero-count">{String(active+1).padStart(2,"0")} <span>/ {String(visible.length).padStart(2,"0")}</span></div>
   <div className="ex-hero-controls"><button type="button" aria-label="Catégorie précédente" onClick={()=>move(-1)}>Précédent</button><button type="button" aria-label="Catégorie suivante" onClick={()=>move(1)}>Suivant</button></div>
   <div className="ex-hero-progress"><span key={active} style={{animationDuration:"5s"}}/></div>
  </section>

  <section className="ex-intro-row"><div><span className="ex-kicker">{settings.intro_eyebrow||"DES OUTILS POUR CRÉER"}</span><h2>{settings.intro_title||"Tout commence par une bonne ressource."}</h2></div><p>{settings.intro_description||"Découvrez des collections pensées pour les créateurs, monteurs et artistes visuels."}</p></section>
  {cards.length>0&&<section className="ex-value-cards">{cards.slice(0,3).map((c:AnyRecord,i:number)=><article className="ex-value-card" key={c.id||i}><span className="ex-value-icon">{c.icon||["✳","◈","✦"][i]}</span><h3><RichText value={c.title||"Pensé pour créer"}/></h3><p><RichText value={c.description||""}/></p></article>)}</section>}
  {floating?.visible!==false&&(floating.title||floating.value||floating.description)&&<div className="ex-floating-note"><span>{floating.title||"NOTRE UNIVERS"}</span><b>{floating.value||"∞"}</b><p>{floating.description||""}</p></div>}

  {heroProduct&&<section className="ex-product-feature ex-product-feature-top"><div className="ex-product-feature-copy"><span className="ex-kicker">{settings.hero_product_eyebrow||"À LA UNE"}</span><h2><RichText value={heroProduct.name}/></h2><p><RichText value={heroProduct.description||""}/></p><div className="ex-product-meta">{price(heroProduct)&&<b>{price(heroProduct)}</b>}<a href={"/product/"+heroProduct.id}>Découvrir le produit</a></div></div><a className="ex-product-feature-visual" href={"/product/"+heroProduct.id}><Media url={heroProduct.preview_url||heroProduct.preview_image_url||heroProduct.image_url} alt={heroProduct.name}/><span>APERÇU EXCLUSIF</span></a></section>}

  {galleries.map((g:AnyRecord,idx:number)=>{const images=Array.isArray(g.image_urls)?g.image_urls.filter(Boolean):[];const galleryKey=g.id||String(idx);return <section className="ex-gallery-section" key={galleryKey}><div className="ex-gallery-heading"><div><span className="ex-kicker">{g.eyebrow||"SÉLECTION VISUELLE"}</span><h2><RichText value={g.title||"Inspiration & ressources"}/></h2><p>{g.description||""}</p></div><div className="ex-gallery-controls"><button type="button" aria-label="Image précédente" onClick={()=>galleryTracks.current[galleryKey]?.scrollBy({left:-380,behavior:"smooth"})}>Précédent</button><button type="button" aria-label="Image suivante" onClick={()=>galleryTracks.current[galleryKey]?.scrollBy({left:380,behavior:"smooth"})}>Suivant</button></div></div><div className="ex-gallery-track" ref={el=>{galleryTracks.current[galleryKey]=el;}}>{images.length?images.map((url:string,i:number)=><div className="ex-gallery-item" key={url+"-"+i} style={{"--gallery-delay":i*90+"ms"} as React.CSSProperties}><Media url={url} alt={g.title}/></div>):<div className="ex-gallery-empty">Ajoute plusieurs images dans la personnalisation Explorer pour créer cette galerie.</div>}</div><div className="ex-gallery-caption">{g.caption||"Une collection qui donne une nouvelle dimension à vos projets."}</div></section>})}

  {featuredCards.some(c=>c.visible!==false&&featured(c))&&<section className="ex-curated-products"><div className="ex-gallery-heading"><div><span className="ex-kicker">SÉLECTION ÉDITORIALE</span><h2>{settings.gallery_products_title||"Les essentiels visuels"}</h2><p>{settings.gallery_products_description||"Des produits avec aperçu image, sélectionnés pour vous."}</p></div></div><div className="ex-curated-track">{featuredCards.filter(c=>c.visible!==false&&featured(c)).map((c:AnyRecord)=><a className="ex-curated-card" href={"/product/"+c.product_id} key={c.id}><div className="ex-curated-image"><Media url={c.image_url||featured(c)?.preview_image_url||featured(c)?.image_url} alt={c.title||featured(c)?.name}/><span>VOIR LE PRODUIT</span></div><h3><RichText value={c.title||featured(c)?.name}/></h3><p><RichText value={c.subtitle||featured(c)?.description||""}/></p></a>)}</div></section>}

  {bottomProduct&&<section className="ex-product-feature ex-product-feature-bottom"><a className="ex-product-feature-visual" href={"/product/"+bottomProduct.id}><Media url={bottomProduct.preview_image_url||bottomProduct.image_url||bottomProduct.preview_url} alt={bottomProduct.name}/><span>CHOIX DE LA COMMUNAUTÉ</span></a><div className="ex-product-feature-copy"><span className="ex-kicker">{settings.bottom_product_eyebrow||"À NE PAS MANQUER"}</span><h2><RichText value={bottomProduct.name}/></h2><p><RichText value={bottomProduct.description||""}/></p><div className="ex-product-meta">{price(bottomProduct)&&<b>{price(bottomProduct)}</b>}<a href={"/product/"+bottomProduct.id}>Voir le produit</a></div></div></section>}
  {(preview.url||preview.title||preview.description)&&<section className="ex-bottom-media"><div className="ex-bottom-media-copy"><span className="ex-kicker">{preview.eyebrow||"DÉCOUVREZ AUSSI"}</span><h2>{preview.title||"L'inspiration continue."}</h2><p><RichText value={preview.description||""}/></p></div><div className="ex-bottom-media-visual"><Media url={preview.url} alt={preview.title}/></div></section>}
  <div className="ex-bottom-note"><RichText value={settings.bottom_note||"Créez sans limites. Explorez, imaginez, réalisez."}/></div>
 </div>
}
