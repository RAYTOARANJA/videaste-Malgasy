"use client";
import {useEffect,useMemo,useState} from "react";
import RichText,{plainRichText} from "@/components/RichText";

type Product={id:string;name:string;published:boolean;is_free?:boolean;free_label?:string;free_label_color?:string;free_label_font_family?:string;free_label_font_size?:number;image_url?:string|null;preview_image_url?:string|null;category_slug?:string|null;subcategory?:string|null};
type Category={id?:string;slug:string;title:string;visible?:boolean};

export default function ProductList(){
 const [items,S]=useState<Product[]>([]),[categories,C]=useState<Category[]>([]),[q,Q]=useState(""),[active,A]=useState("all"),[msg,M]=useState("");
 useEffect(()=>{
  fetch("/api/admin/products",{cache:"no-store"}).then(async r=>{if(!r.ok)throw Error();S(await r.json())}).catch(()=>M("Impossible de charger les produits."));
  fetch("/api/explorer",{cache:"no-store"}).then(async r=>{if(!r.ok)return;const d=await r.json();if(Array.isArray(d.categories))C(d.categories.filter((c:Category)=>c&&c.visible!==false))}).catch(()=>{});
 },[]);
 async function copy(id:string){const url=location.origin+"/product/"+id;try{await navigator.clipboard.writeText(url);M("Lien de la page produit copié : "+url)}catch{window.prompt("Copie le lien de la page produit :",url)}}
 const counts=useMemo(()=>items.reduce<Record<string,number>>((acc,p)=>{const key=p.category_slug||"uncategorized";acc[key]=(acc[key]||0)+1;return acc},{}),[items]);
 const filtered=useMemo(()=>items.filter(p=>(active==="all"||(active==="uncategorized"?!p.category_slug:p.category_slug===active))&&plainRichText(p.name).toLowerCase().includes(q.trim().toLowerCase())),[items,active,q]);
 const grouped=useMemo(()=>{const known=new Set(categories.map(c=>c.slug));const unknownSlugs=Array.from(new Set(items.map(p=>p.category_slug).filter((slug):slug is string=>typeof slug==="string"&&slug.length>0&&!known.has(slug))));const available=[...categories.filter(c=>items.some(p=>p.category_slug===c.slug)),...unknownSlugs.map(slug=>({slug,title:slug}))];const groups=active==="all"?available:available.filter(c=>c.slug===active);const result=groups.map(category=>({key:category.slug,title:plainRichText(category.title),products:filtered.filter(p=>p.category_slug===category.slug)})).filter(group=>group.products.length);const uncategorized=filtered.filter(p=>!p.category_slug);if((active==="all"||active==="uncategorized")&&uncategorized.length)result.push({key:"uncategorized",title:"Sans catégorie",products:uncategorized});return active==="uncategorized"?result.filter(group=>group.key==="uncategorized"):result},[active,categories,filtered,items]);
 const activeTitle=active==="all"?"Catalogue par catégorie":active==="uncategorized"?"Sans catégorie":categories.find(c=>c.slug===active)?.title||"Produits";
 return <main className="wrap">
  <header className="top row"><b>EDIT MARKET PRO · ADMIN</b><div className="row"><a className="btn secondary" href="/admin/design">Personnalisation du design</a><a className="btn secondary" href="/admin/products">Ajouter un produit</a><button className="btn secondary" onClick={async()=>{await fetch("/api/admin/logout",{method:"POST"});location.href="/admin"}}>Déconnexion</button></div></header>
  <section className="hero" style={{width:"100%"}}>
   <div className="panel" style={{width:"100%",maxWidth:"none",margin:"auto"}}>
    <div className="row" style={{justifyContent:"space-between",alignItems:"end",gap:16,flexWrap:"wrap"}}><div><p className="product-kicker">Catalogue administrateur</p><h1>Produits publiés</h1><p className="muted">{items.length} produit(s) publié(s), classés par catégorie.</p></div><input aria-label="Rechercher un produit" placeholder="Rechercher un produit…" value={q} onChange={e=>Q(e.target.value)} style={{maxWidth:340}}/></div>
    <nav aria-label="Catégories du catalogue" className="row" style={{gap:8,flexWrap:"wrap",margin:"24px 0"}}>
     <button type="button" className={"btn "+(active==="all"?"":"secondary")} onClick={()=>A("all")}>Toutes <span>({items.length})</span></button>
     {categories.map(c=><button type="button" key={c.slug} className={"btn "+(active===c.slug?"":"secondary")} onClick={()=>A(c.slug)}>{plainRichText(c.title)} <span>({counts[c.slug]||0})</span></button>)}
     {(counts.uncategorized||0)>0&&<button type="button" className={"btn "+(active==="uncategorized"?"":"secondary")} onClick={()=>A("uncategorized")}>Sans catégorie <span>({counts.uncategorized})</span></button>}
    </nav>
    <div className="row" style={{justifyContent:"space-between",gap:12,flexWrap:"wrap",marginBottom:16}}><h2 style={{margin:0}}>{activeTitle}</h2><span className="muted">{filtered.length} résultat(s)</span></div>
    {grouped.map(group=><section key={group.key} style={{marginBottom:30}} aria-labelledby={"catalogue-"+group.key}><div className="row" style={{justifyContent:"space-between",gap:12,marginBottom:14}}><h2 id={"catalogue-"+group.key} style={{margin:0}}>{group.title}</h2><span className="muted">{group.products.length} produit(s)</span></div><div className="catalogue-product-grid" style={{display:"grid",gridTemplateColumns:"repeat(3,minmax(0,1fr))",gap:16,alignItems:"stretch"}}>
     {group.products.map(p=>{const displayImage=p.image_url||p.preview_image_url;return <article key={p.id} className="panel" style={{padding:12,minWidth:0,display:"flex",flexDirection:"column",gap:10}}>
      <div style={{position:"relative",width:"100%",aspectRatio:"16 / 9",overflow:"hidden",borderRadius:10,background:"#111827",display:"grid",placeItems:"center"}}>{displayImage?<img src={displayImage} alt={"Miniature de "+plainRichText(p.name)} loading="lazy" style={{width:"100%",height:"100%",objectFit:"cover"}}/>:<span className="muted" style={{fontSize:12}}>Miniature non disponible</span>}<span style={{position:"absolute",top:9,right:9,padding:"5px 9px",borderRadius:6,background:p.is_free?"rgba(8,8,8,.9)":"rgba(255,219,0,.94)",color:p.is_free?(p.free_label_color||"#ffdb00"):"#171717",fontFamily:p.is_free?(p.free_label_font_family||"Arial, sans-serif"):"Arial, sans-serif",fontSize:p.is_free?(p.free_label_font_size||13):11,fontWeight:900,letterSpacing:".07em"}}>{p.is_free?(p.free_label||"GRATUIT"):"👑 PREMIUM"}</span></div>
      <b style={{minHeight:42,overflowWrap:"anywhere"}}><RichText value={p.name}/></b>
      <div className="row" style={{gap:8,flexWrap:"wrap",marginTop:"auto"}}><a className="btn secondary" href={"/admin/products/edit/"+p.id}>Modifier</a><button className="btn secondary" onClick={()=>copy(p.id)}>Copier le lien</button></div>
     </article>})}
    </div></section>)}
    {items.length===0&&<p>Aucun produit publié pour le moment.</p>}{items.length>0&&filtered.length===0&&<p>Aucun produit dans cette catégorie ou correspondant à la recherche.</p>}{msg&&<p role="status">{msg}</p>}
   </div>
  </section>
  <style jsx>{`@media(max-width:900px){.catalogue-product-grid{grid-template-columns:repeat(2,minmax(0,1fr))!important}}@media(max-width:560px){.catalogue-product-grid{grid-template-columns:1fr!important}}`}</style>
 </main>
}
