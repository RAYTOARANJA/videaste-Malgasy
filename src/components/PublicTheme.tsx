"use client";

import {usePathname} from "next/navigation";
import type {CSSProperties,ReactNode} from "react";
import "./SiteGlassTheme.css";
import "./EmpGlass.css";

type MenuCategory={title:string;slug:string};
export default function PublicTheme({children,brand="Edit Market Pro",categories=[],brandColor="#ffffff",brandAlignment="left",logoSize=30}:{children:ReactNode;brand?:string;categories?:MenuCategory[];brandColor?:string;brandAlignment?:"left"|"center"|"right";logoSize?:number}){
  const pathname=usePathname()||"/";
  const isAdmin=pathname==="/admin"||pathname.startsWith("/admin/");
  const isDownload=pathname==="/telecharger"||pathname.startsWith("/telecharger/")||pathname==="/download"||pathname.startsWith("/download/");
  const isPayment=pathname.startsWith("/pay/")||pathname.startsWith("/payment/");
  const className=isDownload?undefined:isAdmin?"site-theme admin-theme":"public-theme site-theme";
  return <div className={className} style={{"--emp-brand-color":brandColor,"--emp-brand-align":brandAlignment,"--emp-brand-justify":brandAlignment==="center"?"center":brandAlignment==="right"?"flex-end":"flex-start","--emp-brand-logo-size":`${logoSize}px`} as CSSProperties}>{children}</div>;
}
