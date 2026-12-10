import {db} from "@/lib/server";
import {getPreview} from "@/lib/preview";
import VideoPreviewCard from "@/components/VideoPreviewCard";
import {headers} from "next/headers";
export const dynamic="force-dynamic";
type HomeProps={searchParams:Promise<{q?:string}>};
const defaults={nav_explore:"Explorer",nav_products:"Produits",search_placeholder:"Que recherchez-vous aujourd’hui ?",search_button:"Rechercher",category_label:"Toutes les catégories",eyebrow:"L’univers des créateurs",hero_title:"Tout ce qu’il vous faut pour",hero_highlight:"créer sans limites.",hero_description:"Explorez une sélection de ressources numériques pour donner vie à vos prochaines idées.",hero_cta:"Découvrir les produits",section_eyebrow:"À découvrir",section_title:"Les produits disponibles",section_description:"Les ressources créatives sélectionnées pour vos projets.",floating_tag:"Inspiration à portée de main",footer_note:"Paiement sécurisé · Assistance : editmarketpronew@gmail.com",product_view_label:"Voir le produit",empty_heading:"Les nouveautés arrivent bientôt",empty_description:"De nouveaux produits créatifs seront bientôt disponibles.",hero_images:["","",""],featured_product_ids:[],animations:true};
export default async function Home({searchParams}:HomeProps){
 const [{q:rawQuery},requestHeaders]=await Promise.all([searchParams,headers()]);
 const country=(requestHeaders.get("x-vercel-ip-country")||requestHeaders.get("cf-ipcountry")||"").toUpperCase();
 const isMadagascar=country==="MG",brandName=isMadagascar?"Vidéaste malgache":"Edit Market Pro";
 const query=(rawQuery||"").trim().slice(0,100);
 const {data:assetRow}=await db().from("emp_design_assets").select("logo_url,homepage_fonts").eq("id",1).maybeSingle();\n const {data:settingRow}=await db().from("emp_homepage_settings").select("settings").eq("id",1).maybeSingle();
 const settings={...defaults,...(settingRow?.settings||{})};
 let productQuery=db().from("emp_products").select("id,name,image_url,preview_image_url,preview_url,price_ariary,price_eur_cents,original_price_ariary,original_price_eur_cents").eq("published",true).order("created_at",{ascending:false});
 if(query)productQuery=productQuery.ilike("name","%"+query.replace(/[%,]/g," ")+"%");
 const {data:allProducts}=await productQuery;
 const selected=Array.isArray(settings.featured_product_ids)?settings.featured_product_ids:[];
 const products=(query?(allProducts||[]):selected.length?(allProducts||[]).filter(p=>selected.includes(p.id)).sort((a,b)=>selected.indexOf(a.id)-selected.indexOf(b.id)):(allProducts||[])).filter(p=>Boolean(p.preview_url||p.preview_image_url));
 const heroProducts=(allProducts||[]).filter(p=>p.image_url).slice(0,3);
 const heroImages=Array.isArray(settings.hero_images)?settings.hero_images:[];
 const formatAr=(n:number)=>new Intl.NumberFormat("fr-FR").format(n)+" Ar";
 const formatEur=(n:number)=>(n/100).toLocaleString("fr-FR",{minimumFractionDigits:2,maximumFractionDigits:2})+" €";
 const preview=(url:string)=>{try{return getPreview(url,false)}catch{return null}};
 return <main className={settings.animations===false?"home-shell":"home-shell home-animated"}>
  <header className="home-header">
   <a className="home-brand" href="/" aria-label="Edit Market Pro — Accueil">{assetRow?.logo_url?<img className="home-brand-logo" src={assetRow.logo_url} alt="Edit Market Pro"/>:<span className="home-brand-mark">E</span>}<span>{brandName}</span></a>
   <nav className="home-nav" aria-label="Navigation principale"><a href="/explore" style={{fontFamily:assetRow?.homepage_fonts?.nav_explore||undefined}}>{settings.nav_explore}</a><a href="#products" style={{fontFamily:assetRow?.homepage_fonts?.nav_products||undefined}}>{settings.nav_products}</a></nav>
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
   <div className="home-hero-copy"><span className="home-eyebrow" style={{fontFamily:assetRow?.homepage_fonts?.eyebrow||undefined}}><i></i>{settings.eyebrow}</span><h1 style={{fontFamily:assetRow?.homepage_fonts?.hero_title||undefined}}>{settings.hero_title} <em style={{fontFamily:assetRow?.homepage_fonts?.hero_highlight||undefined}}>{settings.hero_highlight}</em></h1><p style={{fontFamily:assetRow?.homepage_fonts?.hero_description||undefined}}>{settings.hero_description}</p><a className="home-hero-link" href="/explore" style={{fontFamily:assetRow?.homepage_fonts?.hero_cta||undefined}}>{settings.hero_cta} <span>→</span></a></div>
   <div className="home-visual" aria-label="Aperçu des ressources créatives"><div className="home-visual-glow"></div>
    {[0,1,2].map((i)=>{const image=heroImages[i]||heroProducts[i]?.image_url;const cls=i===0?"visual-tile visual-main":i===1?"visual-tile visual-small visual-upper":"visual-tile visual-small visual-lower";return image?<div className={cls} key={i}><img src={image} alt={heroProducts[i]?.name||"Visuel de la page d’accueil"}/></div>:<div className={(i===0?"visual-art visual-main-art":i===1?"visual-art visual-small visual-upper":"visual-art visual-small visual-lower")} key={i}><b>{i===0?"CREATE":""}</b><span>{i===0?<>YOUR NEXT<br/>MASTERPIECE</>:i===1?"✳":"◈"}</span></div>})}
    <div className="visual-floating-tag"><span>✦</span>{settings.floating_tag}</div>
   </div>
  </section>
  <section className="home-products" id="products">
   <div className="home-section-heading"><div><span className="home-eyebrow">{settings.section_eyebrow}</span><h2 style={{fontFamily:assetRow?.homepage_fonts?.section_title||undefined}}>{query?"Résultats de recherche":settings.section_title}</h2><p style={{fontFamily:assetRow?.homepage_fonts?.section_description||undefined}}>{query?"Résultats correspondant à « "+query+" ».":settings.section_description}</p></div><span className="home-count">{products.length} produit{products.length===1?"":"s"}</span></div>
   {products.filter(p=>(p.preview_url&&preview(p.preview_url))||p.preview_image_url).length?<div className="home-video-grid">{products.filter(p=>(p.preview_url&&preview(p.preview_url))||p.preview_image_url).map(p=><VideoPreviewCard key={p.id} previewUrl={p.preview_url} imageUrl={p.image_url} previewImageUrl={p.preview_image_url} className="home-video-frame"/>)}</div>:<div className="home-empty"><span>⌕</span><h3>{query?"Aucun aperçu trouvé":settings.empty_heading}</h3><p>{query?"Essayez un autre mot-clé.":"Les aperçus vidéo ou image apparaîtront ici dès qu’ils seront ajoutés aux produits."}</p>{query?<a href="/" className="home-clear-search">Effacer la recherche</a>:null}</div>}
  </section>
  <footer className="home-footer"><a className="home-brand" href="/">{assetRow?.logo_url?<img className="home-brand-logo" src={assetRow.logo_url} alt="Edit Market Pro"/>:<span className="home-brand-mark">E</span>}<span>{brandName}</span></a><span style={{fontFamily:assetRow?.homepage_fonts?.footer_note||undefined}}>{settings.footer_note}</span><span>© {new Date().getFullYear()} Edit Market Pro</span></footer>
 </main>;
}
