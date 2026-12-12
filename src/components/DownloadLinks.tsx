"use client";

import {useState} from "react";

type DownloadLink={id:string;position:number};

export default function DownloadLinks({token,links,buttonLabel="Télécharger"}:{token:string;links:DownloadLink[];buttonLabel?:string}){
 const [used,setUsed]=useState<string[]>([]);
 const [busy,setBusy]=useState<string|null>(null);
 const [error,setError]=useState("");

 async function consume(link:DownloadLink){
  if(busy||used.includes(link.id))return;
  const tab=window.open("about:blank","_blank");
  if(!tab){
   setError("Autorisez les fenêtres pop-up pour ouvrir votre téléchargement.");
   return;
  }
  setBusy(link.id);
  setError("");
  const form=new FormData();
  form.set("token",token);
  form.set("linkId",link.id);
  try{
   const response=await fetch("/api/downloads/consume",{
    method:"POST",
    body:form,
    headers:{Accept:"application/json"},
    cache:"no-store"
   });
   const result=await response.json();
   if(!response.ok||typeof result.url!=="string")throw new Error(result.error||"Téléchargement indisponible. Réessayez.");
   tab.location.replace(result.url);
   setUsed(current=>current.includes(link.id)?current:[...current,link.id]);
   if(Number(result.remaining)===0){
    window.location.replace(window.location.href);
   }
  }catch(e){
   tab.close();
   setError(e instanceof Error?e.message:"Une erreur est survenue. Réessayez.");
  }finally{
   setBusy(null);
  }
 }

 const remaining=links.length-used.length;
 return <div style={{marginTop:24}}>
  {links.map((link)=> {
   const consumed=used.includes(link.id);
   return <div className="download-item" key={link.id}>
    <div><b>Fichier {link.position+1}</b><div className="muted">Lien de téléchargement</div></div>
    <button className="btn" type="button" disabled={consumed||busy!==null} onClick={()=>consume(link)}>
     {busy===link.id?"Préparation…":consumed?"Déjà utilisé":buttonLabel} <span aria-hidden="true">↓</span>
    </button>
   </div>
  })}
  {error&&<p role="alert" className="muted" style={{marginTop:16}}>{error}</p>}
  {remaining===0&&<div className="status-card" style={{marginTop:24}}>
   <div className="status-mark">✓</div><h2>Téléchargements terminés</h2>
   <p className="muted">Tous les liens de cette commande ont été utilisés. Cette page ne permettra plus de télécharger ces fichiers.</p>
  </div>}
 </div>;
}
