"use client";

import {useEffect, useRef, useState, type ReactNode} from "react";
import Hls from "hls.js";
import type {Ctx} from "./page";
import RichTextEditor from "@/components/RichTextEditor";

function mediaEmbed(value:string){
 try{
  const url=new URL(value);
  if(url.hostname.includes("youtu.be"))return "https://www.youtube-nocookie.com/embed/"+url.pathname.slice(1);
  if(url.hostname.includes("youtube.com")){const id=url.searchParams.get("v")||url.pathname.split("/").filter(Boolean).pop();return id?"https://www.youtube-nocookie.com/embed/"+id:""}
  if(url.hostname.includes("vimeo.com")){const id=url.pathname.split("/").filter(Boolean).pop();return id?"https://player.vimeo.com/video/"+id:""}
 }catch{}
 return "";
}
function videoUrl(value:string){return /\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(value)}
function hlsUrl(value:string){return /\.m3u8(\?|#|$)/i.test(value)}
export function Head({title,text,action}:{title:string;text?:string;action?:ReactNode}){
 return <div className="ea-head"><div><h2>{title}</h2>{text&&<p>{text}</p>}</div>{action}</div>;
}
function HlsPreview({src,label}:{src:string;label:string}){
 const ref=useRef<HTMLVideoElement|null>(null);
 useEffect(()=>{
  const video=ref.current;
  if(!video)return;
  if(video.canPlayType("application/vnd.apple.mpegurl")){video.src=src;return;}
  if(!Hls.isSupported())return;
  const hls=new Hls({enableWorker:true,lowLatencyMode:false});
  hls.loadSource(src);hls.attachMedia(video);
  return()=>hls.destroy();
 },[src]);
 return <video ref={ref} controls muted playsInline preload="metadata" aria-label={label}/>;
}
export function Media({url,label="Aperçu du média"}:{url?:string;label?:string}){
 const value=String(url||"").trim();
 if(!value)return <figure className="ea-media"><span>Aucun média sélectionné</span><figcaption>{label}</figcaption></figure>;
 const embed=mediaEmbed(value);
 return <figure className="ea-media">{hlsUrl(value)?<HlsPreview src={value} label={label}/>:videoUrl(value)?<video src={value} controls muted playsInline preload="metadata"/>:embed?<iframe src={embed} title={label} loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen style={{width:"100%",height:150,border:0,borderRadius:12,background:"#000"}}/>:<img src={value} alt={label} loading="lazy"/>}<figcaption>{label}</figcaption></figure>;
}
export function Item({title,kicker,thumb,badge,actions,open=false,children}:{title:string;kicker?:string;thumb?:string;badge?:string;actions?:ReactNode;open?:boolean;children:ReactNode}){
 const [expanded,setExpanded]=useState(open);
 return <article className={"ea-item"+(expanded?" is-open":"")}><div className="ea-item-head"><button type="button" className="ea-item-toggle" aria-expanded={expanded} onClick={()=>setExpanded(value=>!value)}><span className="ea-thumb">{thumb?<img src={thumb} alt="" loading="lazy"/>:<i>✦</i>}</span><span className="ea-item-title">{kicker&&<small>{kicker}</small>}<b>{title}</b></span>{badge&&<em>{badge}</em>}<span className="ea-chevron" aria-hidden="true">⌄</span></button>{actions&&<div className="ea-item-actions">{actions}</div>}</div><div className="ea-item-body" hidden={!expanded}>{children}</div></article>;
}
function subcategoryName(value:any){return String(typeof value==="string"?value:(value?.name||value?.title||"")).replace(/<[^>]*>/g,"").trim()}
export function Carrousel({ctx}:{ctx:Ctx}){
 const {settings,ST,categories,uploading,uploadExplorerMedia}=ctx;
 const slides:Array<any>=Array.isArray(settings.hero_slides)?settings.hero_slides:[];
 const visibleCategories=categories.filter(category=>category.visible!==false);
 const setSlides=(next:Array<any>)=>ST((state:any)=>({...state,hero_slides:next}));
 const updateSlide=(index:number,patch:Record<string,any>)=>setSlides(slides.map((slide:any,i:number)=>i===index?{...slide,...patch}:slide));
 const addSlide=()=>{const category=visibleCategories.find(item=>!slides.some((slide:any)=>slide.category_slug===item.slug));const id="hero-"+Date.now();setSlides([...slides,{id,title:category?.title||"Nouveau cadre",subtitle:category?.description||"",category_slug:category?.slug||"",card_image_url:"",background_image_url:"",visible:true}])};
 const moveSlide=(index:number,delta:number)=>{const next=[...slides],target=index+delta;if(target<0||target>=next.length)return;[next[index],next[target]]=[next[target],next[index]];setSlides(next)};
 return <>
  <Head title="Carrousel principal" text="Configure les petites cartes, le grand fond, l’ordre et le comportement du carrousel." action={<button type="button" className="btn" onClick={addSlide} disabled={!visibleCategories.length}>＋ Ajouter un cadre</button>}/>
  <Item title="Comportement du carrousel" open><div className="grid">
   <label className="design-toggle"><input type="checkbox" checked={settings.hero_autoplay_enabled!==false} onChange={e=>ST((s:any)=>({...s,hero_autoplay_enabled:e.target.checked}))}/>Défilement automatique</label>
   <label className="field">Délai entre les cadres : {Number(settings.hero_autoplay_ms??6500)} ms<input type="range" min="1000" max="20000" step="500" value={Math.min(20000,Math.max(1000,Number(settings.hero_autoplay_ms??6500)))} onChange={e=>ST((s:any)=>({...s,hero_autoplay_ms:Number(e.target.value)}))}/></label>
   <label className="field">Sens du carrousel<select value={settings.hero_direction||"ltr"} onChange={e=>ST((s:any)=>({...s,hero_direction:e.target.value}))}><option value="ltr">De gauche à droite</option><option value="rtl">De droite à gauche</option></select></label>
   <label className="field">Transition des petites cartes : {Number(settings.hero_card_transition_ms??950)} ms<input type="range" min="200" max="3000" step="50" value={Math.min(3000,Math.max(200,Number(settings.hero_card_transition_ms??950)))} onChange={e=>ST((s:any)=>({...s,hero_card_transition_ms:Number(e.target.value)}))}/></label>
   <label className="field">Transition du grand cadre : {Number(settings.hero_transition_ms??1000)} ms<input type="range" min="200" max="5000" step="50" value={Math.min(5000,Math.max(200,Number(settings.hero_transition_ms??1000)))} onChange={e=>ST((s:any)=>({...s,hero_transition_ms:Number(e.target.value)}))}/></label>
  </div><div className="explorer-admin-interactions"><h4>Interactions autorisées</h4><label className="design-toggle"><input type="checkbox" checked={settings.hero_click_enabled!==false} onChange={e=>ST((s:any)=>({...s,hero_click_enabled:e.target.checked}))}/>Clic</label><label className="design-toggle"><input type="checkbox" checked={settings.hero_touch_enabled!==false} onChange={e=>ST((s:any)=>({...s,hero_touch_enabled:e.target.checked}))}/>Toucher / glisser</label><label className="design-toggle"><input type="checkbox" checked={settings.hero_wheel_enabled!==false} onChange={e=>ST((s:any)=>({...s,hero_wheel_enabled:e.target.checked}))}/>Molette</label></div></Item>
  {slides.length===0?<div className="ea-empty">Aucun cadre personnalisé. Ajoute un cadre pour associer une catégorie à une petite carte et à un grand fond.</div>:slides.map((slide:any,index:number)=>{const category=categories.find(item=>item.slug===slide.category_slug);return <Item key={slide.id||index} kicker={"CADRE "+(index+1)} title={slide.title||category?.title||"Cadre sans titre"} thumb={slide.card_image_url||slide.background_image_url} badge={slide.visible===false?"Masqué":"Visible"} actions={<><button type="button" className="btn secondary" aria-label="Monter le cadre" disabled={index===0} onClick={()=>moveSlide(index,-1)}>↑</button><button type="button" className="btn secondary" aria-label="Descendre le cadre" disabled={index===slides.length-1} onClick={()=>moveSlide(index,1)}>↓</button><button type="button" className="btn secondary ea-red" onClick={()=>setSlides(slides.filter((_:any,i:number)=>i!==index))}>Supprimer</button></>}>
   <div className="ea-previews"><Media url={slide.card_image_url} label="Petite carte"/><Media url={slide.background_image_url} label="Grand cadre / arrière-plan"/></div><div className="grid">
    <label className="field">Titre de la carte<input maxLength={300} value={slide.title||""} onChange={e=>updateSlide(index,{title:e.target.value})}/></label>
    <label className="field">Sous-titre<input maxLength={160} value={slide.subtitle||""} onChange={e=>updateSlide(index,{subtitle:e.target.value})}/></label>
    <label className="field">Catégorie associée<select value={slide.category_slug||""} onChange={e=>{const selected=categories.find(item=>item.slug===e.target.value);updateSlide(index,{category_slug:e.target.value,title:slide.title||selected?.title||"",subtitle:slide.subtitle||selected?.description||""})}}><option value="">Choisir une catégorie</option>{visibleCategories.map(item=><option key={item.id} value={item.slug}>{item.title}</option>)}</select></label>
    <label className="design-toggle"><input type="checkbox" checked={slide.visible!==false} onChange={e=>updateSlide(index,{visible:e.target.checked})}/>Afficher ce cadre</label>
    <label className="field">Lien de la petite carte (image / vidéo)<input type="url" placeholder="https://…" value={slide.card_image_url||""} onChange={e=>updateSlide(index,{card_image_url:e.target.value})}/></label>
    <label className="field">Importer le média de la petite carte<input type="file" accept="image/jpeg,image/png,image/webp,image/avif,video/mp4,video/webm" disabled={uploading!==null} onChange={e=>{const file=e.currentTarget.files?.[0];if(file)void uploadExplorerMedia(file,url=>updateSlide(index,{card_image_url:url}),"hero-card-"+index);e.currentTarget.value=""}}/><small className="muted">Image ou vidéo MP4/WebM · 4 Mo maximum.</small></label>
    <label className="field">Lien du grand cadre / arrière-plan<input type="url" placeholder="https://…" value={slide.background_image_url||""} onChange={e=>updateSlide(index,{background_image_url:e.target.value})}/></label>
    <label className="field">Importer le média du grand cadre<input type="file" accept="image/jpeg,image/png,image/webp,image/avif,video/mp4,video/webm" disabled={uploading!==null} onChange={e=>{const file=e.currentTarget.files?.[0];if(file)void uploadExplorerMedia(file,url=>updateSlide(index,{background_image_url:url}),"hero-background-"+index);e.currentTarget.value=""}}/><small className="muted">Image ou vidéo MP4/WebM · 4 Mo maximum.</small></label>
   </div>
  </Item>})}
 </>;
}
export function SousCategories({ctx}:{ctx:Ctx}){
 const {settings,ST,categories,fonts,uploading,uploadExplorerMedia}=ctx;
 const frames:Array<any>=Array.isArray(settings.subcategory_frames)?settings.subcategory_frames:[];
 const design=settings.page_design||{};
 const setFrames=(next:Array<any>)=>ST((state:any)=>({...state,subcategory_frames:next,subcategory_frames_configured:true}));
 const updateFrame=(index:number,patch:Record<string,any>)=>setFrames(frames.map((frame:any,i:number)=>i===index?{...frame,...patch}:frame));
 const categoryOptions=categories.map(category=>({category,subs:(Array.isArray(category.subcategories)?category.subcategories:[]).map(subcategoryName).filter(Boolean)}));
 const addFrame=()=>{const first=categoryOptions.find(item=>item.subs.length>0);if(!first)return;const subcategory=first.subs[0];setFrames([...frames,{id:"subcategory-"+Date.now(),category_slug:first.category.slug,subcategory,title:subcategory,description:"",mediaUrl:"",visible:true}])};
 const moveFrame=(index:number,delta:number)=>{const next=[...frames],target=index+delta;if(target<0||target>=next.length)return;[next[index],next[target]]=[next[target],next[index]];setFrames(next)};
 const setDesign=(patch:Record<string,any>)=>ST((state:any)=>({...state,page_design:{...(state.page_design||{}),...patch}}));
 return <>
  <Head title="Sous-catégories" text="Associe chaque cadre à une catégorie et à sa sous-catégorie réelle. Le nom est visible dans la liste avant d’ajouter un média." action={<button type="button" className="btn" onClick={addFrame} disabled={!categoryOptions.some(item=>item.subs.length)}>＋ Ajouter un cadre</button>}/>
  <Item title="Titre et défilement de la section" open><div className="grid">
   <label className="field">Titre de la section<input value={design.subcategoriesTitle??"Parcourez les sous-catégories"} onChange={e=>setDesign({subcategoriesTitle:e.target.value})}/></label>
   <label className="field">Description de la section<textarea rows={2} value={design.subcategoriesText??"Sélectionnez un cadre pour ouvrir sa collection."} onChange={e=>setDesign({subcategoriesText:e.target.value})}/></label>
   <label className="field">Vitesse de défilement : {Number(design.subcategoriesSpeed??45)} secondes<input type="range" min="10" max="120" step="5" value={Math.min(120,Math.max(10,Number(design.subcategoriesSpeed??45)))} onChange={e=>setDesign({subcategoriesSpeed:Number(e.target.value)})}/></label>
   <label className="field">Sens du défilement<select value={design.subcategoriesDirection||"right"} onChange={e=>setDesign({subcategoriesDirection:e.target.value})}><option value="left">Gauche</option><option value="right">Droite</option></select></label>
  </div></Item>
  {frames.length===0?<div className="ea-empty">Aucun cadre personnalisé. Les sous-catégories existantes restent affichées tant que tu n’ajoutes pas de cadres personnalisés.</div>:frames.map((frame:any,index:number)=>{const currentCategory=categoryOptions.find(item=>item.category.slug===frame.category_slug);const currentName=frame.subcategory||"Sous-catégorie à choisir";const displayName=(currentCategory?.category.title||frame.category_slug||"Catégorie à choisir")+" — "+currentName;return <Item key={frame.id||index} kicker={"CADRE "+(index+1)} title={displayName} thumb={frame.mediaUrl} badge={frame.visible===false?"Masqué":"Visible"} actions={<><button type="button" className="btn secondary" aria-label="Monter le cadre" disabled={index===0} onClick={()=>moveFrame(index,-1)}>↑</button><button type="button" className="btn secondary" aria-label="Descendre le cadre" disabled={index===frames.length-1} onClick={()=>moveFrame(index,1)}>↓</button><button type="button" className="btn secondary ea-red" onClick={()=>setFrames(frames.filter((_:any,i:number)=>i!==index))}>Supprimer</button></>}>
   <div className="ea-previews"><Media url={frame.mediaUrl} label={displayName}/></div><div className="grid">
    <label className="field">Catégorie parente<select value={frame.category_slug||""} onChange={e=>{const selected=categoryOptions.find(item=>item.category.slug===e.target.value);const sub=selected?.subs.includes(frame.subcategory)?frame.subcategory:(selected?.subs[0]||"");updateFrame(index,{category_slug:e.target.value,subcategory:sub,title:sub})}}><option value="">Choisir une catégorie</option>{categoryOptions.map(item=><option key={item.category.id} value={item.category.slug}>{item.category.title}</option>)}</select></label>
    <label className="field">Sous-catégorie exacte<select value={frame.subcategory||""} onChange={e=>updateFrame(index,{subcategory:e.target.value,title:e.target.value})}><option value="">Choisir une sous-catégorie</option>{(currentCategory?.subs||[]).map((sub:string,i:number)=><option key={sub+"-"+i} value={sub}>{sub}</option>)}</select></label>
    <label className="field">Titre affiché du cadre<RichTextEditor value={frame.title||""} onChange={title=>updateFrame(index,{title})} fonts={fonts} placeholder="Titre affiché du cadre"/></label>
    <label className="field">Lien de l’image ou vidéo<input type="url" placeholder="https://…" value={frame.mediaUrl||""} onChange={e=>updateFrame(index,{mediaUrl:e.target.value})}/></label>
    <label className="field">Importer une image ou vidéo<input type="file" accept="image/jpeg,image/png,image/webp,image/avif,video/mp4,video/webm" disabled={uploading!==null} onChange={e=>{const file=e.currentTarget.files?.[0];if(file)void uploadExplorerMedia(file,url=>updateFrame(index,{mediaUrl:url}),"subcategory-frame-"+index);e.currentTarget.value=""}}/><small className="muted">JPG, PNG, WEBP, AVIF, MP4 ou WebM · 4 Mo maximum. Les liens YouTube/Vimeo peuvent être collés directement.</small></label>
    <label className="design-toggle"><input type="checkbox" checked={frame.visible!==false} onChange={e=>updateFrame(index,{visible:e.target.checked})}/>Afficher ce cadre</label>
   </div>
  </Item>})}
 </>;
}
