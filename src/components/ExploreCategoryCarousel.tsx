"use client";

import RichText from "@/components/RichText";
import {useCallback,useRef,useState} from "react";
import type {Category} from "@/lib/categories";

type Props={categories:Category[]};

export default function ExploreCategoryCarousel({categories}:Props){
  const trackRef=useRef<HTMLDivElement>(null);
  const drag=useRef({active:false,startX:0,scrollLeft:0,moved:false});
  const [dragging,setDragging]=useState(false);
  const move=(direction:-1|1)=>{
    const track=trackRef.current;
    if(!track)return;
    const card=track.querySelector<HTMLElement>(".explore-category-card");
    const distance=card?card.getBoundingClientRect().width+18:280;
    track.scrollBy({left:direction*distance*2,behavior:"smooth"});
  };
  const onPointerDown=useCallback((event:React.PointerEvent<HTMLDivElement>)=>{
    if(event.pointerType!=="mouse"||event.button!==0)return;
    const track=trackRef.current;
    if(!track)return;
    drag.current={active:true,startX:event.clientX,scrollLeft:track.scrollLeft,moved:false};
    setDragging(true);
    track.setPointerCapture(event.pointerId);
  },[]);
  const onPointerMove=useCallback((event:React.PointerEvent<HTMLDivElement>)=>{
    const track=trackRef.current;
    if(!track||!drag.current.active)return;
    const delta=event.clientX-drag.current.startX;
    if(Math.abs(delta)>5)drag.current.moved=true;
    if(drag.current.moved){event.preventDefault();track.scrollLeft=drag.current.scrollLeft-delta;}
  },[]);
  const stopDrag=useCallback(()=>{
    drag.current.active=false;
    setDragging(false);
  },[]);
  const preventDraggedClick=useCallback((event:React.MouseEvent<HTMLDivElement>)=>{
    if(drag.current.moved){event.preventDefault();event.stopPropagation();drag.current.moved=false;}
  },[]);

  return <section className="explore-category-section explore-category-showcase">
    <div className="explore-section-title explore-category-heading">
      <div><span>CHOISISSEZ VOTRE UNIVERS</span><h2>Parcourir les catégories</h2><p>Les outils et ressources qui donnent vie à vos idées.</p></div>
      <div className="explore-carousel-controls">
        <span>{categories.length} catégories</span>
        <button type="button" aria-label="Catégories précédentes" onClick={()=>move(-1)}>←</button>
        <button type="button" aria-label="Catégories suivantes" onClick={()=>move(1)}>→</button>
      </div>
    </div>
    <div className={"explore-category-viewport"+(dragging?" is-dragging":"")} ref={trackRef} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={stopDrag} onPointerCancel={stopDrag} onClickCapture={preventDraggedClick}>
      <div className="explore-category-track">
        {categories.map((category,index)=><a href={"/category/"+encodeURIComponent(category.slug)} className="explore-category-card" key={category.id}>
          <div className="explore-category-image">
            {category.image_url?<img src={category.image_url} alt={category.title} draggable={false}/>:<div className={"explore-category-placeholder placeholder-"+(index%5)}><span>{["✦","◈","▧","✳","⌘"][index%5]}</span></div>}
            <span className="explore-category-image-glow"/>
            <span className="explore-category-open">↗</span>
          </div>
          <div className="explore-category-meta"><b><RichText value={category.title}/></b><span>Explorer <i>↗</i></span></div>
        </a>)}
      </div>
    </div>
    <div className="explore-carousel-hint"><span>←</span> Faites glisser pour découvrir <span>→</span></div>
  </section>;
}
