"use client";
import {useEffect} from "react";
import {usePathname} from "next/navigation";
export default function AdminSessionGuard({children}:{children:React.ReactNode}){
 const pathname=usePathname();
 useEffect(()=>{
  if(pathname==="/admin")return;
  let active=true;
  const verify=()=>{
   if(document.visibilityState==="hidden")return;
   fetch("/api/admin/session",{cache:"no-store",credentials:"same-origin"}).then(response=>{if(active&&!response.ok)window.location.replace("/admin")}).catch(()=>{if(active)window.location.replace("/admin")});
  };
  verify();
  window.addEventListener("pageshow",verify);
  document.addEventListener("visibilitychange",verify);
  return()=>{active=false;window.removeEventListener("pageshow",verify);document.removeEventListener("visibilitychange",verify)};
 },[pathname]);
 return <>{children}</>;
}