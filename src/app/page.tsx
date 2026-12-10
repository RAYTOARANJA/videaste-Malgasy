import {db} from "@/lib/server";
import {getPreview} from "@/lib/preview";
import {headers} from "next/headers";
export const dynamic="force-dynamic";
type HomeProps={searchParams:Promise<{q?:string}>};
const defaults={nav_explore:"Explorer",nav_products:"Produits",search_placeholder:"Que recherchez-vous aujourd’hui ?",search_button:"Rechercher",category_label:"Toutes les catégories",eyebrow:"L’univers des créateurs",hero_title:"Tout ce qu’il vous faut pour",hero_highlight:"créer sans limites.",hero_description:"Explorez une sélection de ressources numériques pour donner vie à vos prochaines idées.",hero_cta:"Découvrir les produits",section_eyebrow:"À découvrir",section_title:"Les produits disponibles",section_description:"Les ressources créatives sélectionnées pour vos projets.",floating_tag:"Inspiration à portée de main",footer_note:"Paiement sécurisé · Assistance : editmarketpronew@gmail.com",product_view_label:"Voir le produit",empty_heading:"Les nouveautés arrivent bientôt",empty_description:"De nouveaux produits créatifs seront bientôt disponibles.",hero_images:["","",""],featured_product_ids:[],animations:true};
export default async function Home({searchParams}:HomeProps){
 const [{q:rawQuery},requestHeaders]=await Promise.all([searchParams,headers()]);
 const country=(requestHeaders.get("x-vercel-ip-country")||requestHeaders.get("cf-ipcountry")||"").toUpperCase();
 const isMadagascar=country==="MG",brandName=isMadagascar?"Vidéaste malgache":"Edit Market Pro";
 const query=(rawQuery||"").trim().slice(0,100);
 const {data:settingRow}=await db().from("emp_homepage_settings").select("settings").eq("id",1).maybeSingle();
 const settings={...defaults,...(settingRow?.settings||{})};
 let productQuery=db().from("emp_products").select("id,name,image_url,preview_url,price_ariary,price_eur_cents,original_price_ariary,original_price_eur_cents").eq("published",true).order("created_at",{ascending:false});
 if(query)productQuery=productQuery.ilike("name","%"+query.replace(/[%,]/g," ")+"%");
 const {data:allProducts}=await productQuery;
 const selected=Array.isArray(settings.featured_product_ids)?settings.featured_product_ids:[];
 const products=query?(allProducts||[]):selected.length?(allProducts||[]).filter(p=>selected.includes(p.id)).sort((a,b)=>selected.indexOf(a.id)-selected.indexOf(b.id)):(allProducts||[]);
 const heroProducts=(allProducts||[]).filter(p=>p.image_url).slice(0,3);
 const heroImages=Array.isArray(settings.hero_images)?settings.hero_images:[];
 const formatAr=(n:number)=>new Intl.NumberFormat("fr-FR").format(n)+" Ar";
 const formatEur=(n:number)=>(n/100).toLocaleString("fr-FR",{minimumFractionDigits:2,maximumFractionDigits:2})+" €";
 const preview=(url:string)=>{try{return getPreview(url,false)}catch{return null}};
 return <main className={settings.animations===false?"home-shell":"home-shell home-animated"}>
  <header className="home-header">
   <a className="home-brand" href="/" aria-label="Edit Market Pro — Accueil"><span className="home-brand-mark">E</span><span>{brandName}</span></a>
   <nav className="home-nav" aria-label="Navigation principale"><a href="#products">{settings.nav_explore}</a><a href="#products">{settings.nav_products}</a></nav>
   <a className="home-admin" href="/admin">Administration <span aria-hidden="true">↗</span></a>
  </header>
  <section className="home-search-wrap" aria-label="Recherche de produits">
   <form className="home-search" action="/" method="get">
    <label className="home-category"><span className="sr-only">Catégorie</span><select name="category" defaultValue="all" aria-label="Choisir une catégorie"><option value="all">{settings.category_label}</option></select><span className="home-chevron">⌄</span></label>
    <span className="home-search-divider" aria-hidden="true"></span>
    <label className="home-query"><span className="sr-only">Rechercher un produit</span><input type="search" name="q" defaultValue={query} placeholder={settings.search_placeholder}/></label>
    <button className="home-search-button" type="submit"><span className="search-glass" aria-hidden="true">⌕</span><span>{settings.search_button}</span></button>
   </form>
  </section>
  <section className="home-hero">
   <div className="home-hero-copy"><span className="home-eyebrow"><i></i>{settings.eyebrow}</span><h1>{settings.hero_title} <em>{settings.hero_highlight}</em></h1><p>{settings.hero_description}</p><a className="home-hero-link" href="#products">{settings.hero_cta} <span>→</span></a></div>
   <div className="home-visual" aria-label="Aperçu des ressources créatives"><div className="home-visual-glow"></div>
    {[0,1,2].map((i)=>{const image=heroImages[i]||heroProducts[i]?.image_url;const cls=i===0?"visual-tile visual-main":i===1?"visual-tile visual-small visual-upper":"visual-tile visual-small visual-lower";return image?<div className={cls} key={i}><img src={image} alt={heroProducts[i]?.name||"Visuel de la page d’accueil"}/>{i===0&&heroProducts[i]?.name?<span>{heroProducts[i].name}</span>:null}</div>:<div className={(i===0?"visual-art visual-main-art":i===1?"visual-art visual-small visual-upper":"visual-art visual-small visual-lower")} key={i}><b>{i===0?"CREATE":""}</b><span>{i===0?<>YOUR NEXT<br/>MASTERPIECE</>:i===1?"✳":"◈"}</span></div>})}
    <div className="visual-floating-tag"><span>✦</span>{settings.floating_tag}</div>
   </div>
  </section>
  <section className="home-products" id="products">
   <div className="home-section-heading"><div><span className="home-eyebrow">{settings.section_eyebrow}</span><h2>{query?"Résultats de recherche":settings.section_title}</h2><p>{query?"Résultats correspondant à « "+query+" ».":settings.section_description}</p></div><span className="home-count">{products.length} produit{products.length===1?"":"s"}</span></div>
   {products.length?<div className="home-product-grid">{products.map((p)=>{const current=isMadagascar?p.price_ariary:p.price_eur_cents,old=isMadagascar?p.original_price_ariary:p.original_price_eur_cents;const media=p.preview_url?preview(p.preview_url):null;return <article className="home-product-card" key={p.id}><a className="home-product-media-link" href={"/product/"+p.id} aria-label={"Voir "+p.name}><div className="home-product-media">{media?.isMp4?<video muted playsInline controls preload="none" poster={p.image_url||undefined}><source src={media.src} type="video/mp4"/></video>:media?<iframe src={media.src} title={"Preview vidéo — "+p.name} loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin"/>:p.image_url?<img src={p.image_url} alt={"Miniature — "+p.name} loading="lazy"/>:<div className="home-image-placeholder"><span>✦</span><small>EDIT MARKET PRO</small></div>}</div><span className="home-view-label">{settings.product_view_label} ↗</span></a><div className="home-product-info"><h3><a href={"/product/"+p.id}>{p.name}</a></h3><div className="home-product-bottom"><div><strong>{isMadagascar?formatAr(current):formatEur(current)}</strong>{old&&old>current?<del>{isMadagascar?formatAr(old):formatEur(old)}</del>:null}</div><a className="home-arrow" href={"/product/"+p.id} aria-label={"Voir "+p.name}>↗</a></div></div></article>})}</div>:<div className="home-empty"><span>⌕</span><h3>{query?"Aucun résultat trouvé":settings.empty_heading}</h3><p>{query?"Essayez un autre mot-clé.":settings.empty_description}</p>{query?<a href="/" className="home-clear-search">Effacer la recherche</a>:null}</div>}
  </section>
  <footer className="home-footer"><a className="home-brand" href="/"><span className="home-brand-mark">E</span><span>{brandName}</span></a><span>{settings.footer_note}</span><span>© {new Date().getFullYear()} Edit Market Pro</span></footer>
 </main>;
}
