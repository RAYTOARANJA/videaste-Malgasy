"use client";
import {useState} from "react";

type Props={images:string[];title:string};
export default function ProductImageGallery({images,title}:Props){
 const [index,setIndex]=useState(0);
 const [ratio,setRatio]=useState(16/9);
 if(!images.length)return null;
 const move=(next:number)=>setIndex((next+images.length)%images.length);
 return <section className="product-gallery" aria-label={"Galerie d’images de "+title}>
  <div className="product-gallery-stage" style={{width:`min(100%, ${Math.max(30,Math.min(150,ratio*72))}vh)`,aspectRatio:String(ratio)}}>
   <div className="product-gallery-track" style={{transform:`translate3d(-${index*100}%,0,0)`}}>
    {images.map((src,i)=><div className="product-gallery-slide" key={src+"-"+i}>
     <img src={src} alt={title+" — image "+(i+1)} loading={i===0?"eager":"lazy"} onLoad={e=>{if(i===index){const el=e.currentTarget;if(el.naturalWidth&&el.naturalHeight)setRatio(el.naturalWidth/el.naturalHeight)}}}/>
    </div>)}
   </div>
   {images.length>1&&<>
    <button className="product-gallery-arrow previous" type="button" onClick={()=>move(index-1)} aria-label="Image précédente">‹</button>
    <button className="product-gallery-arrow next" type="button" onClick={()=>move(index+1)} aria-label="Image suivante">›</button>
   </>}
  </div>
  {images.length>1&&<div className="product-gallery-controls">
   <span className="product-gallery-count">{String(index+1).padStart(2,"0")} <i>/</i> {String(images.length).padStart(2,"0")}</span>
   <div className="product-gallery-dots">{images.map((_,i)=><button key={i} type="button" className={i===index?"active":""} onClick={()=>{setIndex(i)}} aria-label={"Afficher l’image "+(i+1)}/>)}</div>
   <div className="product-gallery-nav"><button type="button" onClick={()=>move(index-1)} aria-label="Précédent">←</button><button type="button" onClick={()=>move(index+1)} aria-label="Suivant">→</button></div>
  </div>}
 </section>
}
