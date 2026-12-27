"use client";

import {usePathname} from "next/navigation";
import type {ReactNode} from "react";
import "./SiteGlassTheme.css";
import "./EmpGlass.css";
import GlassMenu from "@/components/GlassMenu";

type MenuCategory={title:string;slug:string};
export default function PublicTheme({children,brand="Edit Market Pro",categories=[]}:{children:ReactNode;brand?:string;categories?:MenuCategory[]}){
  const pathname=usePathname()||"/";
  const isAdmin=pathname==="/admin"||pathname.startsWith("/admin/");
  const isDownload=pathname==="/telecharger"||pathname.startsWith("/telecharger/")||pathname==="/download"||pathname.startsWith("/download/");
  const isPayment=pathname.startsWith("/pay/")||pathname.startsWith("/payment/");
  const className=isDownload?undefined:isAdmin?"site-theme admin-theme":"public-theme site-theme";
  return <div className={className}>{!isAdmin&&!isPayment&&!isDownload&&<GlassMenu brand={brand} categories={categories}/>}{children}</div>;
}
