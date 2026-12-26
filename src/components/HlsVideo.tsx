"use client";

import {useEffect,useRef} from "react";
import Hls from "hls.js";

export default function HlsVideo({src,title}:{src:string;title:string}){
 const videoRef=useRef<HTMLVideoElement>(null);
 useEffect(()=>{
  const video=videoRef.current;
  if(!video)return;
  let hls:Hls|null=null;
  if(/\.m3u8(?:$|\?)/i.test(src)){
   if(Hls.isSupported()){
    hls=new Hls({enableWorker:true,lowLatencyMode:false});
    hls.loadSource(src);
    hls.attachMedia(video);
    hls.on(Hls.Events.MANIFEST_PARSED,()=>{void video.play().catch(()=>undefined)});
   }else if(video.canPlayType("application/vnd.apple.mpegurl")){
    video.src=src;
    void video.play().catch(()=>undefined);
   }
  }else{
   video.src=src;
   void video.play().catch(()=>undefined);
  }
  return ()=>{hls?.destroy();video.pause();video.removeAttribute("src");video.load()};
 },[src]);
 return <video ref={videoRef} aria-label={title} autoPlay muted loop playsInline preload="auto"/>;
}
