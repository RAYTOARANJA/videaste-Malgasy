import type {CSSProperties} from "react";

type Props={brandName:string;logoUrl?:string|null;size?:number;className?:string};
export default function SiteBrand({brandName,logoUrl,size=36,className=""}:Props){
 const style={"--emp-site-logo-size":`${Math.max(22,Math.min(72,size))}px`} as CSSProperties;
 return <a className={`emp-site-brand ${className}`} href="/" aria-label={brandName} style={style}>
  {logoUrl?<img className="emp-site-brand-logo" src={logoUrl} alt="" decoding="async"/>:<span className="emp-site-brand-fallback" aria-hidden="true">{brandName==="Vidéaste Malgache"?"V":"E"}</span>}
  <span className="emp-site-brand-name">{brandName}</span>
 </a>;
}