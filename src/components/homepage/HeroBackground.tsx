import React from "react";

function videoSource(url:string){
  try{
    const u=new URL(url);
    const host=u.hostname.replace(/^www\./,"");
    if(host==="youtu.be")return {type:"youtube",id:u.pathname.slice(1).split("/")[0]};
    if(host==="youtube.com"||host==="m.youtube.com"||host==="youtube-nocookie.com"){
      const id=u.searchParams.get("v")||u.pathname.match(/\/embed\/([^/?]+)/)?.[1]||u.pathname.match(/\/shorts\/([^/?]+)/)?.[1];
      return id?{type:"youtube",id}:{type:"unknown"};
    }
    if(host==="vimeo.com"||host==="player.vimeo.com"){
      const id=u.pathname.split("/").filter(Boolean).pop();
      return id?{type:"vimeo",id}:{type:"unknown"};
    }
    if(/\.(mp4|webm|ogg|m4v)(\?.*)?$/i.test(u.pathname+u.search))return {type:"file"};
    return {type:"unknown"};
  }catch{return {type:"unknown"}}
}

export default function HeroBackground({url,fallback}:{url:string;fallback:string}){
  const source=videoSource(url);
  return <div className="cinema-hero-media" aria-hidden="true">
    {url&&source.type==="file"&&<video className="cinema-hero-video" src={url} autoPlay muted loop playsInline preload="metadata"/>}
    {url&&source.type==="youtube"&&<iframe className="cinema-hero-frame" src={`https://www.youtube-nocookie.com/embed/${source.id}?autoplay=1&mute=1&controls=0&loop=1&playlist=${source.id}&playsinline=1&modestbranding=1&rel=0`} title="Vidéo d’arrière-plan" allow="autoplay; encrypted-media; picture-in-picture" />}
    {url&&source.type==="vimeo"&&<iframe className="cinema-hero-frame" src={`https://player.vimeo.com/video/${source.id}?background=1&autoplay=1&muted=1&loop=1&byline=0&title=0&portrait=0`} title="Vidéo d’arrière-plan" allow="autoplay; fullscreen; picture-in-picture"/>}
    {(!url||source.type==="unknown")&&fallback&&<img className="cinema-hero-fallback" src={fallback} alt=""/>}
    <div className="cinema-hero-shade"/>
    <div className="cinema-hero-vignette"/>
  </div>;
}
