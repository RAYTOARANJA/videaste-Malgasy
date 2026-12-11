"use client";

import {useState} from "react";

type DownloadLink={id:string;position:number};

export default function DownloadLinks({token,links}:{token:string;links:DownloadLink[]}){
 const [used,setUsed]=useState<string[]>([]);
 const remaining=links.length-used.length;

 return <div style={{marginTop:24}}>
  {links.map((link)=> {
   const consumed=used.includes(link.id);
   return <div className="download-item" key={link.id}>
    <div><b>Fichier {link.position+1}</b><div className="muted">Lien de téléchargement</div></div>
    <form method="POST" action="/api/downloads/consume" target="_blank" onSubmit={()=>setUsed(current=>current.includes(link.id)?current:[...current,link.id])}>
     <input type="hidden" name="token" value={token}/>
     <input type="hidden" name="linkId" value={link.id}/>
     <button className="btn" type="submit" disabled={consumed}>Télécharger <span aria-hidden="true">↓</span></button>
    </form>
   </div>
  })}
  {remaining===0&&<div className="status-card" style={{marginTop:24}}>
   <div className="status-mark">✓</div><h2>Téléchargements terminés</h2>
   <p className="muted">Tous les liens de cette commande ont été utilisés. Cette page ne permettra plus de télécharger ces fichiers.</p>
  </div>}
 </div>;
}
