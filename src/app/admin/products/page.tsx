"use client";
import {useEffect,useState} from "react";
import {DEFAULT_CATEGORIES,Category} from "@/lib/categories";
type Font={id:string;name:string;family:string;url:string;format:string};
export default function Products(){
  const [fonts,F]=useState<Font[]>([]),[nameFont,NF]=useState(""),[descriptionFont,DF]=useState("");
  useEffect(()=>{fetch("/api/admin/design-assets",{cache:"no-store"}).then(r=>r.ok?r.json():null).then(d=>F(Array.isArray(d?.fonts)?d.fonts:[])).catch(()=>{});},[]);
  const [categories,C]=useState<Category[]>([]),[categorySlug,CS]=useState(""),[subcategory,SS]=useState("");
  useEffect(()=>{fetch("/api/explorer",{cache:"no-store"}).then(r=>r.json()).then(d=>{const list=Array.isArray(d.categories)&&d.categories.length?d.categories.filter((x:Category)=>x&&x.visible!==false):DEFAULT_CATEGORIES;C(list);if(list.length)CS(old=>old||list[0].slug)}).catch(()=>{});},[]);
  const activeCategory=categories.find(c=>c.slug===categorySlug);
  const [name,N]=useState(""),[description,DESC]=useState(""),[ar,A]=useState(""),[eur,E]=useState(""),[oldAr,OA]=useState(""),[oldEur,OE]=useState(""),[preview,V]=useState(""),[previewImage,PI]=useState(""),[imageUrl,I]=useState(""),[uploading,U]=useState(false),[links,D]=useState([""]),[msg,M]=useState(""),[busy,B]=useState(false);
  async function save(e:React.FormEvent){
    e.preventDefault();B(true);M("");
    try{
      const body={name,description,name_font_family:nameFont,description_font_family:descriptionFont,category_slug:categorySlug,subcategory,image_url:imageUrl,preview_image_url:previewImage,price_ariary:ar,price_eur_cents:Math.round(Number(eur)*100),original_price_ariary:oldAr?Number(oldAr):null,original_price_eur_cents:oldEur?Math.round(Number(oldEur)*100):null,preview_url:preview,download_links:links};
      const r=await fetch("/api/admin/products",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
      const d=await r.json();if(!r.ok){M(d.error||"Erreur lors de la publication");return}
      M("Produit publié. Page publique : "+location.origin+"/product/"+d.id);
      N("");DESC("");NF("");DF("");SS("");A("");E("");OA("");OE("");V("");PI("");I("");D([""]);
    }catch{M("Connexion impossible. Vérifie ta connexion Internet puis réessaie.")}
    finally{B(false)}
  }
  async function uploadImage(file:File){if(!["image/jpeg","image/png","image/webp","image/avif"].includes(file.type)||file.size>5*1024*1024){M("Choisis une image JPG, PNG, WEBP ou AVIF de 5 Mo maximum.");return}U(true);M("");try{const f=new FormData();f.set("file",file);const r=await fetch("/api/admin/products/image-upload",{method:"POST",body:f});const d=await r.json();if(!r.ok)throw Error(d.error||"Téléversement impossible");I(d.url);M("Miniature téléversée avec succès.")}catch(e){M(e instanceof Error?e.message:"Erreur de téléversement")}finally{U(false)}}
  async function uploadPreviewImage(file:File){if(!["image/jpeg","image/png","image/webp","image/avif"].includes(file.type)||file.size>5*1024*1024){M("Choisis une image JPG, PNG, WEBP ou AVIF de 5 Mo maximum.");return}U(true);M("");try{const f=new FormData();f.set("file",file);const r=await fetch("/api/admin/products/image-upload",{method:"POST",body:f});const d=await r.json();if(!r.ok)throw Error(d.error||"Téléversement impossible");PI(d.url);M("Image d’aperçu téléversée avec succès.")}catch(e){M(e instanceof Error?e.message:"Erreur de téléversement")}finally{U(false)}}
  async function paste(i:number){
    try{const t=await navigator.clipboard.readText();if(t)D(links.map((x,j)=>j===i?t:x));else M("Presse-papiers vide.");}
    catch{const t=window.prompt("Colle ici ton lien de téléchargement :");if(t!==null)D(links.map((x,j)=>j===i?t.trim():x));}
  }
  return <main className="wrap">
    <header className="top row"><b>EDIT MARKET PRO · ADMIN</b><div className="row"><a className="btn secondary" href="/admin/design">Personnalisation du design</a><a className="btn secondary" href="/admin/products/list">Voir les produits</a><button className="btn secondary" onClick={async()=>{await fetch("/api/admin/logout",{method:"POST"});location.href="/admin"}}>Déconnexion</button></div></header>
    <section className="hero"><div className="panel" style={{maxWidth:760,margin:"auto"}}>
      <h1>Publier un produit</h1>
      <form className="stack" onSubmit={save}>
        <label className="field">Nom du produit<input required minLength={2} maxLength={140} value={name} onChange={e=>N(e.target.value)}/></label><label className="field">Typographie du titre<select value={nameFont} onChange={e=>NF(e.target.value)}><option value="">Typographie par défaut</option>{fonts.map(f=><option key={f.id} value={f.family} style={{fontFamily:f.family}}>{f.name}</option>)}</select></label>
        <label className="field">Description du produit<textarea rows={6} maxLength={12000} placeholder="Présente ton produit, son contenu et ses avantages…" value={description} onChange={e=>DESC(e.target.value)}/></label><label className="field">Typographie de la description<select value={descriptionFont} onChange={e=>DF(e.target.value)}><option value="">Typographie par défaut</option>{fonts.map(f=><option key={f.id} value={f.family} style={{fontFamily:f.family}}>{f.name}</option>)}</select></label><div className="grid"><label className="field">Catégorie<select required value={categorySlug} onChange={e=>{CS(e.target.value);SS("");}}><option value="">Choisir une catégorie</option>{categories.map(c=><option key={c.id} value={c.slug}>{c.title}</option>)}</select></label><label className="field">Sous-catégorie<select value={subcategory} onChange={e=>SS(e.target.value)} disabled={!activeCategory||activeCategory.subcategories.length===0}><option value="">{activeCategory?.subcategories.length?"Choisir une sous-catégorie":"Aucune sous-catégorie"}</option>{activeCategory?.subcategories.map(s=><option key={s} value={s}>{s}</option>)}</select></label></div>
        <div className="grid"><label className="field">Prix actuel en Ariary (Ar)<input type="number" min="300" step="1" required value={ar} onChange={e=>A(e.target.value)}/></label><label className="field">Prix actuel en Euro (€)<input type="number" min=".01" step=".01" required value={eur} onChange={e=>E(e.target.value)}/></label></div>
        <div className="grid"><label className="field">Ancien prix en Ariary (facultatif)<input type="number" min="1" step="1" value={oldAr} onChange={e=>OA(e.target.value)}/></label><label className="field">Ancien prix en Euro (facultatif)<input type="number" min=".01" step=".01" value={oldEur} onChange={e=>OE(e.target.value)}/></label></div>
        <div className="stack"><h3>Miniature du produit</h3><label className="field">Téléverser une image (JPG, PNG, WEBP ou AVIF · 5 Mo max)<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" disabled={uploading} onChange={e=>{const f=e.target.files?.[0];if(f)void uploadImage(f);e.currentTarget.value="";}}/></label><label className="field">Ou coller l'URL de l'image<input type="url" placeholder="https://exemple.com/miniature.jpg" value={imageUrl} onChange={e=>I(e.target.value)}/></label>{uploading&&<p>Téléversement de l'image…</p>}{imageUrl&&<div className="panel"><img src={imageUrl} alt="Aperçu de la miniature" style={{display:"block",width:"100%",maxHeight:260,objectFit:"contain",borderRadius:12}}/></div>}</div>
        <div className="stack"><h3>Aperçu du produit</h3><p className="muted">Ajoute une vidéo ou une image grand format. Si les deux sont renseignés, la vidéo sera affichée en priorité.</p><label className="field">Lien vidéo d’aperçu (facultatif · YouTube, Vimeo ou MP4)<input type="url" placeholder="https://…" value={preview} onChange={e=>V(e.target.value)}/></label><label className="field">Téléverser l’image d’aperçu (JPG, PNG, WEBP ou AVIF · 5 Mo max)<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" disabled={uploading} onChange={e=>{const f=e.target.files?.[0];if(f)void uploadPreviewImage(f);e.currentTarget.value="";}}/></label><label className="field">Ou coller le lien de l’image d’aperçu<input type="url" placeholder="https://exemple.com/apercu.jpg" value={previewImage} onChange={e=>PI(e.target.value)}/></label>{previewImage&&<div className="panel"><img src={previewImage} alt="Aperçu du visuel produit" style={{display:"block",width:"100%",maxHeight:300,objectFit:"contain",borderRadius:12}}/></div>}</div>
        <h3>Liens de téléchargement</h3>
        {links.map((v,i)=><div key={i} className="grid"><input type="url" required placeholder="https://..." value={v} onChange={e=>D(links.map((x,j)=>j===i?e.target.value:x))}/><div className="row"><button type="button" className="btn secondary" onClick={()=>paste(i)}>Coller</button><button type="button" className="btn secondary" disabled={links.length===1} onClick={()=>D(links.filter((_,j)=>j!==i))}>Supprimer</button></div></div>)}
        <button type="button" className="btn secondary" onClick={()=>D([...links,""])}>+ Ajouter un lien</button>
        <button className="btn" disabled={busy}>{busy?"Publication…":"Publier le produit"}</button>
        {msg&&<p role="status">{msg}</p>}
      </form>
    </div></section>
  </main>
}