"use client";

import {useState} from "react";

type Props={previewUrl?:string|null;imageUrl?:string|null;previewImageUrl?:string|null;className?:string};

function getVideoSource(url:string){
  try{
    const parsed=new URL(url);
    const host=parsed.hostname.toLowerCase();
    const isMp4=parsed.pathname.toLowerCase().endsWith(".mp4");
    let src=url;
    let thumbnail="";
    if(host==="youtube.com"||host==="www.youtube.com"||host==="m.youtube.com"){
      const id=parsed.searchParams.get("v")||parsed.pathname.split("/").filter(Boolean).pop()||"";
      src="https://www.youtube-nocookie.com/embed/"+id;
      if(id)thumbnail="https://img.youtube.com/vi/"+id+"/hqdefault.jpg";
    }else if(host==="youtu.be"){
      const id=parsed.pathname.slice(1).split("/")[0];
      src="https://www.youtube-nocookie.com/embed/"+id;
      if(id)thumbnail="https://img.youtube.com/vi/"+id+"/hqdefault.jpg";
    }else if(host==="vimeo.com"||host==="www.vimeo.com"){
      const id=parsed.pathname.split("/").filter(Boolean).pop();
      if(id&&/^\d+$/.test(id))src="https://player.vimeo.com/video/"+id;
    }
    return {src,isMp4,thumbnail};
  }catch{return null}
}

export default function VideoPreviewCard({previewUrl,imageUrl,previewImageUrl,className=""}:Props){
  const [playing,setPlaying]=useState(false);
  const media=previewUrl?getVideoSource(previewUrl):null;
  if(!media){const image=previewImageUrl||imageUrl;if(!image)return null;return <div className={className+" video-preview-card video-preview-image"}><img src={image} alt="Aperçu du produit" loading="lazy"/></div>}
  const poster=imageUrl||media.thumbnail;
  if(playing){
    if(media.isMp4)return <div className={className+" video-preview-card"}><video src={media.src} controls autoPlay playsInline preload="metadata"/></div>;
    const separator=media.src.includes("?")?"&":"?";
    return <div className={className+" video-preview-card"}><iframe src={media.src+separator+"autoplay=1&playsinline=1"} title="Aperçu vidéo" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen/></div>;
  }
  return <button type="button" className={className+" video-preview-card video-preview-poster"} onClick={()=>setPlaying(true)} aria-label="Lancer la vidéo">
    {poster?<img src={poster} alt="" loading="lazy"/>:<span className="video-preview-fallback">APERÇU VIDÉO</span>}
    <span className="video-preview-play" aria-hidden="true">▶</span>
  </button>;
}
