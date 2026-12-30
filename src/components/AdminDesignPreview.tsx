"use client";

import HlsVideo from "@/components/homepage/HlsVideo";
import { videoEmbedUrl } from "@/lib/media";

export function AdminMediaPreview({url,title="Aperçu vidéo"}:{url:string;title?:string}) {
  if (!url) return null;
  const hls = /\.m3u8(?:$|[?#])/i.test(url);
  const video = /\.(mp4|webm|mov|ogv|ogg|m4v)(?:$|[?#])/i.test(url);
  const style = {display:"block",width:"100%",maxHeight:320,aspectRatio:"16 / 9",objectFit:"contain" as const,background:"#080808",borderRadius:12};
  if (hls) return <HlsVideo src={url} controls active autoPlay={false} muted={false} preload="metadata" title={title} />;
  if (video) return <video src={url} controls playsInline preload="metadata" aria-label={title} style={style} />;
  const embed = videoEmbedUrl(url, { autoplay: false, muted: false, loop: false, background: false, controls: true });
  if (embed) return <iframe src={embed} title={title} allow="autoplay; fullscreen; picture-in-picture" allowFullScreen style={{...style,border:0}} />
  return <img src={url} alt={title} loading="lazy" style={style} />;
}

export default function AdminDesignPreview(_props: any) {
  return null;
}
