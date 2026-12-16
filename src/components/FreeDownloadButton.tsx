"use client";

import {useState} from "react";
import type {CSSProperties} from "react";

type Props = {productId: string; label?: string; style?: CSSProperties};

export default function FreeDownloadButton({productId,label="Télécharger gratuitement",style}:Props){
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  async function start(){
    if(busy)return;
    setBusy(true);setError("");
    try{
      const response=await fetch("/api/downloads/free/start",{
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({productId}),
        cache:"no-store"
      });
      const result=await response.json();
      if(!response.ok)throw new Error(result?.error||"Impossible de préparer le téléchargement.");
      const destination=String(result?.url||"");
      if(!destination.startsWith("/telecharger?freeToken="))throw new Error("Lien de téléchargement invalide.");
      window.location.assign(destination);
    }catch(cause){
      setError(cause instanceof Error?cause.message:"Une erreur est survenue. Réessaie.");
      setBusy(false);
    }
  }
  return <div className="free-download-action">
    <button type="button" className="btn product-buy" disabled={busy} onClick={start} style={style}>
      {busy?"Préparation…":label}
    </button>
    {error&&<p role="alert" className="muted">{error}</p>}
  </div>;
}
