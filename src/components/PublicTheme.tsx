"use client";

import {usePathname} from "next/navigation";
import type {ReactNode} from "react";

export default function PublicTheme({children}:{children:ReactNode}){
  const pathname=usePathname()||"/";
  const isAdmin=pathname==="/admin"||pathname.startsWith("/admin/");
  const isDownload=pathname==="/telecharger"||pathname.startsWith("/download/");
  return <div className={isAdmin||isDownload?undefined:"public-theme"}>{children}</div>;
}
