"use client";
import {useState} from "react";
export default function Products(){
  const [name,N]=useState(""),[ar,A]=useState(""),[eur,E]=useState(""),[preview,V]=useState(""),[links,D]=useState([""]),[msg,M]=useState(""),[busy,B]=useState(false);
  async function save(e:React.FormEvent){
    e.preventDefault();B(true);M("");
    try{
      const r=await fetch("/api/admin/products",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name,price_ariary:ar,price_eur_cents:Math.round(Number(eur)*100),preview_url:preview,download_links:links})});
      const d=await r.json();if(!r.ok){M(d.error||"Erreur lors de la publication");return}
      M("Produit publié. Lien : "+location.origin+"/pay/"+d.id);
      N("");A("");E("");V("");D([""]);
    }catch{M("Connexion impossible. Vérifie ta connexion Internet puis réessaie.")}
    finally{B(false)}
  }
  async function paste(i:number){
    try{const t=await navigator.clipboard.readText();if(t)D(links.map((x,j)=>j===i?t:x));else M("Presse-papiers vide.");}
    catch{const t=window.prompt("Colle ici ton lien de téléchargement :");if(t!==null)D(links.map((x,j)=>j===i?t.trim():x));}
  }
  return <main className="wrap">
    <header className="top row"><b>VIDEASTE MALGASY · ADMIN</b><div className="row"><a className="btn secondary" href="/admin/products/list">Voir les produits</a><button className="btn secondary" onClick={async()=>{await fetch("/api/admin/logout",{method:"POST"});location.href="/admin"}}>Déconnexion</button></div></header>
    <section className="hero"><div className="panel" style={{maxWidth:760,margin:"auto"}}>
      <h1>Publier un produit</h1>
      <form className="stack" onSubmit={save}>
        <label className="field">Nom du produit<input required minLength={2} maxLength={140} value={name} onChange={e=>N(e.target.value)}/></label>
        <div className="grid"><label className="field">Prix en Ariary (AR)<input type="number" min="300" step="1" required value={ar} onChange={e=>A(e.target.value)}/></label><label className="field">Prix en Euro (€)<input type="number" min=".01" step=".01" required value={eur} onChange={e=>E(e.target.value)}/></label></div>
        <label className="field">Lien vidéo d'aperçu (YouTube, Vimeo ou MP4)<input type="url" required value={preview} onChange={e=>V(e.target.value)}/></label>
        <h3>Liens de téléchargement</h3>
        {links.map((v,i)=><div key={i} className="grid"><input type="url" required placeholder="https://..." value={v} onChange={e=>D(links.map((x,j)=>j===i?e.target.value:x))}/><div className="row"><button type="button" className="btn secondary" onClick={()=>paste(i)}>Coller</button><button type="button" className="btn secondary" disabled={links.length===1} onClick={()=>D(links.filter((_,j)=>j!==i))}>Supprimer</button></div></div>)}
        <button type="button" className="btn secondary" onClick={()=>D([...links,""])}>+ Ajouter un lien</button>
        <button className="btn" disabled={busy}>{busy?"Publication…":"Publier le produit"}</button>
        {msg&&<p role="status">{msg}</p>}
      </form>
    </div></section>
  </main>
}