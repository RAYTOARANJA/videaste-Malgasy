"use client";
import {useRef} from "react";
import {DEFAULT_CATEGORIES} from "@/lib/categories";
import RichText from "@/components/RichText";

type MediaItem={id:string;title:string;description?:string;media_url:string;href?:string;logo_url?:string;slug?:string;format?:string};
type Settings={logo_strip_items?:MediaItem[];showcase_video_url?:string;video_gallery_items?:MediaItem[];homepage_category_cards?:MediaItem[];promo_cards?:MediaItem[];software_cards?:MediaItem[];secondary_media_url?:string;marquee_text?:string;signature_text?:string;feature_cards?:{title:string;description:string;media_url:string}[];animations?:boolean;section_order?:string[]};

function videoKind(url:string){return /\.(mp4|webm|ogg|m4v)(\?.*)?$/i.test(url)?"file":/vimeo\.com\//i.test(url)?"vimeo":/(youtube\.com|youtu\.be)\//i.test(url)?"youtube":"image"}
function embedUrl(url:string,kind:string){
 if(kind==="vimeo"){const id=url.match(/vimeo\.com\/(?:video\/)?(\d+)/)?.[1];return id?"https://player.vimeo.com/video/"+id+"?autoplay=0&title=0&byline=0":url}
 if(kind==="youtube"){const id=url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{6,})/)?.[1];return id?"https://www.youtube-nocookie.com/embed/"+id:url}
 return url;
}
function Media({url,title,className=""}:{url:string;title:string;className?:string}){
 if(!url)return <div className={"emp-media-empty "+className}><span>EDIT MARKET PRO</span></div>;
 const kind=videoKind(url);
 if(kind==="file")return <video className={className} src={url} autoPlay muted loop playsInline preload="metadata" aria-label={title}/>;
 if(kind==="youtube"||kind==="vimeo")return <iframe className={className} src={embedUrl(url,kind)} title={title} loading="lazy" allow="autoplay; fullscreen; picture-in-picture" allowFullScreen/>;
 return <img className={className} src={url} alt={title} loading="lazy"/>;
}
function SectionHeading({eyebrow,title,description}:{eyebrow:string;title:string;description?:string}){
 return <div className="emp-section-heading"><span><RichText value={eyebrow}/></span><h2><RichText value={title}/></h2>{description&&<p><RichText value={description}/></p>}</div>;
}
function Marquee({children,reverse=false}:{children:React.ReactNode;reverse?:boolean}){
 return <div className={"emp-marquee"+(reverse?" is-reverse":"")}><div className="emp-marquee-track">{children}{children}</div></div>;
}
export default function HomepageArtlistSections({settings}:{settings:Settings}){
 const track=useRef<HTMLDivElement>(null);
 const defaults:MediaItem[]=DEFAULT_CATEGORIES.slice(0,6).map(c=>({id:c.id,title:c.title,description:c.description,media_url:c.image_url||"",slug:c.slug,format:"portrait"}));
 const logos=settings.logo_strip_items?.length?settings.logo_strip_items:Array.from({length:5},(_,i)=>({id:"logo-"+i,title:["Creative assets","Video templates","Motion design","Sound library","Creator tools"][i],media_url:""}));
 const categories=settings.homepage_category_cards?.length?settings.homepage_category_cards:defaults;
 const editorial=(settings.feature_cards||[]).filter(x=>x.title||x.description||x.media_url);
 const gallery=settings.video_gallery_items||[],promos=settings.promo_cards||[],software=settings.software_cards||[];
 const animated=settings.animations!==false;const sectionOrder=settings.section_order?.length?settings.section_order:["logo_strip","showcase","gallery","categories","promos","software","secondary_media","editorial","marquee","signature"];const sectionStyle=(key:string)=>({order:sectionOrder.indexOf(key)<0?99:sectionOrder.indexOf(key)});
 return <div className={"emp-home-sections"+(animated?" has-motion":"")}>
  <section style={sectionStyle("logo_strip")} className="emp-logo-strip" aria-label="Univers créatif"><div className="emp-logo-strip-controls"><button type="button" aria-label="Défiler vers la gauche" onClick={()=>track.current?.scrollBy({left:-Math.max(240,(track.current?.clientWidth||400)*.72),behavior:"smooth"})}>Précédent</button><div className="emp-logo-strip-track" ref={track}>{logos.map(item=><div className="emp-logo-tile" key={item.id}><div className="emp-logo-image"><Media url={item.media_url} title={item.title}/></div><span><RichText value={item.title}/></span></div>)}</div><button type="button" aria-label="Défiler vers la droite" onClick={()=>track.current?.scrollBy({left:Math.max(240,(track.current?.clientWidth||400)*.72),behavior:"smooth"})}>Suivant</button></div></section>
  {settings.showcase_video_url&&<section style={sectionStyle("showcase")} className="emp-showcase emp-wide-section"><div className="emp-showcase-frame"><Media url={settings.showcase_video_url} title="Présentation Edit Market Pro"/></div></section>}
  {gallery.length>0&&<section style={sectionStyle("gallery")} className="emp-gallery-section emp-wide-section"><SectionHeading eyebrow="À explorer" title="De nouvelles idées, à portée de clic." description="Des ressources et inspirations pour enrichir chaque projet."/><div className="emp-gallery-track">{gallery.map((item,i)=><a className="emp-gallery-card" href={item.href||"/explore"} key={item.id}><div className="emp-gallery-media"><Media url={item.media_url} title={item.title}/></div><div className="emp-gallery-copy"><span>0{i+1}</span><h3><RichText value={item.title}/></h3>{item.description&&<p><RichText value={item.description}/></p>}</div></a>)}</div></section>}
  <section style={sectionStyle("categories")} className="emp-category-section emp-wide-section"><SectionHeading eyebrow="Explorer par univers" title="Tout pour votre prochain projet." description="Parcourez les catégories et trouvez les bons outils pour créer."/><div className="emp-category-grid">{categories.map((item,i)=><a className={"emp-category-card format-"+(item.format||"portrait")} href={item.href||("/category/"+(item.slug||""))} key={item.id}><div className="emp-category-media"><Media url={item.media_url} title={item.title}/><span className="emp-category-number">0{i+1}</span></div><div className="emp-category-info">{item.logo_url&&<img src={item.logo_url} alt="" loading="lazy"/>}<div><h3><RichText value={item.title}/></h3>{item.description&&<p><RichText value={item.description}/></p>}</div><span className="emp-category-arrow">↗</span></div></a>)}</div></section>
  {promos.length>0&&<section style={sectionStyle("promos")} className="emp-promo-section emp-wide-section"><div className="emp-promo-grid">{promos.map((item,i)=><a className="emp-promo-card" href={item.href||"/explore"} key={item.id}><Media url={item.media_url} title={item.title}/><div><span>0{i+1} / EDIT MARKET PRO</span><h3><RichText value={item.title}/></h3>{item.description&&<p><RichText value={item.description}/></p>}</div><b>↗</b></a>)}</div></section>}
  {software.length>0&&<section style={sectionStyle("software")} className="emp-software-section emp-wide-section"><SectionHeading eyebrow="Conçu pour votre workflow" title="Vos logiciels. Vos possibilités."/><div className="emp-software-list">{software.map(item=><a className="emp-software-row" href={item.href||"/explore"} key={item.id}>{item.logo_url?<img src={item.logo_url} alt="" loading="lazy"/>:<span className="emp-software-mark">{item.title.slice(0,2).toUpperCase()}</span>}<div><h3><RichText value={item.title}/></h3>{item.description&&<p><RichText value={item.description}/></p>}</div><span className="emp-software-arrow">↗</span></a>)}</div></section>}
  {settings.secondary_media_url&&<section style={sectionStyle("secondary_media")} className="emp-secondary-media emp-wide-section"><div className="emp-secondary-frame"><Media url={settings.secondary_media_url} title="Edit Market Pro — aperçu"/></div></section>}
  {editorial.length>0&&<section style={sectionStyle("editorial")} className="emp-editorial-section emp-wide-section"><SectionHeading eyebrow="Pour les créateurs" title="Des ressources qui font la différence."/><div className="emp-editorial-grid">{editorial.map((item,i)=><article className="emp-editorial-card" key={i}><div className="emp-editorial-media"><Media url={item.media_url} title={item.title}/></div><div><span>0{i+1} / FEATURE</span><h3><RichText value={item.title}/></h3><p><RichText value={item.description}/></p></div></article>)}</div></section>}
  {settings.marquee_text&&<section style={sectionStyle("marquee")} className="emp-text-marquee"><Marquee reverse><span><RichText value={settings.marquee_text}/></span><i>✳</i></Marquee></section>}
  <section style={sectionStyle("signature")} className="emp-signature"><span>MADE FOR CREATORS</span><h2><RichText value={settings.signature_text||"Edit Market Pro"}/></h2></section>
 </div>;
}
