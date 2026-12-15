"use client";

import {usePathname} from "next/navigation";
import type {ReactNode} from "react";
import "./SiteGlassTheme.css";

export default function PublicTheme({children}:{children:ReactNode}){
  const pathname=usePathname()||"/";
  const isAdmin=pathname==="/admin"||pathname.startsWith("/admin/");
  const isDownload=pathname==="/telecharger"||pathname.startsWith("/telecharger/")||pathname==="/download"||pathname.startsWith("/download/");
  const className=isDownload?undefined:isAdmin?"site-theme admin-theme":"public-theme site-theme";
  return <div className={className}>{children}</div>;
}
