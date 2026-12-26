"use client";

import {useState} from "react";
import HlsVideo from "./HlsVideo";

type Props={name:string;imageUrl:string;videoUrl:string};

function getEmbedUrl(raw:string){
  try{
    const url=new URL(raw);
    const host=url.hostname.toLowerCase();
    if(["youtube.com","www.youtube.com","m.youtube.com"].includes(host)){
      const id=url.searchParams.get("v")||url.pathname.split("/").filter(Boolean).pop();
      return id?"https://www.youtube-nocookie.com/embed/"+id:null;
    }
    if(host==="youtu.be")return "https://www.youtube-nocookie.com/embed/"+url.pathname.slice(1);
    if(["vimeo.com","www.vimeo.com"].includes(host)){
      const id=url.pathname.split("/").filter(Boolean).pop();
      return id?"https://player.vimeo.com/video/"+id:null;
    }
    return null;
  }catch{return null}
}

export default function HomepageProductMedia({name,imageUrl,videoUrl}:Props){
  const [playing,setPlaying]=useState(false);
  const directVideo=/\.(mp4|webm|ogg|m4v|m3u8)(?:$|[?#])/i.test(videoUrl);
  const hlsVideo=/\.m3u8(?:$|[?#])/i.test(videoUrl);
  const embedUrl=videoUrl&&!directVideo?getEmbedUrl(videoUrl):null;
  if(!videoUrl)return imageUrl?<div className="emh-product-media"><img src={imageUrl} alt={name} loading="lazy"/></div>:<div className="emh-product-media"><span className="emh-product-media__fallback">Aperçu indisponible</span></div>;
  if(playing){
    return <div className="emh-product-media">
      {directVideo?(hlsVideo?<HlsVideo src={videoUrl} controls autoPlay active muted={false} playsInline preload="metadata" poster={imageUrl||undefined} title={"Vidéo de présentation — "+name}/>:<video src={videoUrl} controls autoPlay playsInline preload="metadata" poster={imageUrl||undefined} aria-label={"Vidéo de présentation — "+name}/>):<iframe src={embedUrl||videoUrl} title={"Vidéo de présentation — "+name} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen/>}
    </div>;
  }
  return <div className="emh-product-media">
    <button type="button" className="emh-product-media__poster" onClick={()=>setPlaying(true)} aria-label={"Lire la vidéo de "+name}>
      {imageUrl?<img src={imageUrl} alt={"Miniature — "+name} loading="lazy"/>:<span className="emh-product-media__fallback">Lire l’aperçu vidéo</span>}
      <span className="emh-product-media__play" aria-hidden="true">▶</span>
    </button>
  </div>;
}
