import {db} from "@/lib/server";
import {headers} from "next/headers";
export const dynamic="force-dynamic";
type HomeProps={searchParams:Promise<{q?:string}>};
export default async function Home({searchParams}:HomeProps){
 const [{q:rawQuery},requestHeaders]=await Promise.all([searchParams,headers()]);
 const country=(requestHeaders.get("x-vercel-ip-country")||requestHeaders.get("cf-ipcountry")||"").toUpperCase();
 const isMadagascar=country==="MG",brandName=isMadagascar?"Vidéaste malgache":"Edit Market Pro";
 const query=(rawQuery||"").trim().slice(0,100);
 let productQuery=db().from("emp_products").select("id,name,image_url,price_ariary,price_eur_cents,original_price_ariary,original_price_eur_cents").eq("published",true).order("created_at",{ascending:false});
 if(query)productQuery=productQuery.ilike("name","%"+query.replace(/[%,]/g," ")+"%");
 const {data:products}=await productQuery;
 const formatAr=(n:number)=>new Intl.NumberFormat("fr-FR").format(n)+" Ar";
 const formatEur=(n:number)=>(n/100).toLocaleString("fr-FR",{minimumFractionDigits:2,maximumFractionDigits:2})+" €";
 const featured=(products||[]).filter(p=>p.image_url).slice(0,3);
 return <main className="home-shell">
  <header className="home-header">
   <a className="home-brand" href="/" aria-label="Edit Market Pro — Accueil"><span className="home-brand-mark">E</span><span>{brandName}</span></a>
   <nav className="home-nav" aria-label="Navigation principale"><a href="#products">Explorer</a><a href="#products">Produits</a></nav>
   <a className="home-admin" href="/admin">Administration <span aria-hidden="true">↗</span></a>
  </header>
  <section className="home-search-wrap" aria-label="Recherche de produits">
   <form className="home-search" action="/" method="get">
    <label className="home-category"><span className="sr-only">Catégorie</span><select name="category" defaultValue="all" aria-label="Choisir une catégorie"><option value="all">Toutes les catégories</option></select><span className="home-chevron">⌄</span></label>
    <span className="home-search-divider" aria-hidden="true"></span>
    <label className="home-query"><span className="sr-only">Rechercher un produit</span><input type="search" name="q" defaultValue={query} placeholder="Que recherchez-vous aujourd’hui ?" /></label>
    <button className="home-search-button" type="submit"><span className="search-glass" aria-hidden="true">⌕</span><span>Rechercher</span></button>
   </form>
  </section>
  <section className="home-hero">
   <div className="home-hero-copy"><span className="home-eyebrow"><i></i> L’univers des créateurs</span><h1>Tout ce qu’il vous faut pour <em>créer sans limites.</em></h1><p>Explorez une sélection de ressources numériques pour donner vie à vos prochaines idées.</p><a className="home-hero-link" href="#products">Découvrir les produits <span>→</span></a></div>
   <div className="home-visual" aria-label="Aperçu des ressources créatives">
    <div className="home-visual-glow"></div>
    {featured[0]?<div className="visual-tile visual-main"><img src={featured[0].image_url!} alt={featured[0].name}/><span>{featured[0].name}</span></div>:<div className="visual-art visual-main-art"><b>CREATE</b><span>YOUR NEXT<br/>MASTERPIECE</span></div>}
    {featured[1]?<div className="visual-tile visual-small visual-upper"><img src={featured[1].image_url!} alt={featured[1].name}/></div>:<div className="visual-art visual-small visual-upper"><span>✳</span></div>}
    {featured[2]?<div className="visual-tile visual-small visual-lower"><img src={featured[2].image_url!} alt={featured[2].name}/></div>:<div className="visual-art visual-small visual-lower"><span>◈</span></div>}
    <div className="visual-floating-tag"><span>✦</span> Inspiration à portée de main</div>
   </div>
  </section>
  <section className="home-products" id="products">
   <div className="home-section-heading"><div><span className="home-eyebrow">À découvrir</span><h2>{query?"Résultats de recherche":"Les produits disponibles"}</h2><p>{query?"Résultats correspondant à « "+query+" ».":"Les ressources créatives sélectionnées pour vos projets."}</p></div><span className="home-count">{products?.length||0} produit{products?.length===1?"":"s"}</span></div>
   {products?.length?<div className="home-product-grid">{products.map((p,index)=>{const current=isMadagascar?p.price_ariary:p.price_eur_cents,old=isMadagascar?p.original_price_ariary:p.original_price_eur_cents;return <article className="home-product-card" key={p.id}><a className="home-product-image" href={"/product/"+p.id}>{p.image_url?<img src={p.image_url} alt={"Miniature — "+p.name}/>:<div className="home-image-placeholder"><span>✦</span><small>EDIT MARKET PRO</small></div>}<span className="home-view-label">Voir le produit ↗</span></a><div className="home-product-info"><h3><a href={"/product/"+p.id}>{p.name}</a></h3><div className="home-product-bottom"><div><strong>{isMadagascar?formatAr(current):formatEur(current)}</strong>{old&&old>current?<del>{isMadagascar?formatAr(old):formatEur(old)}</del>:null}</div><a className="home-arrow" href={"/product/"+p.id} aria-label={"Voir "+p.name}>↗</a></div></div></article>})}</div>:<div className="home-empty"><span>⌕</span><h3>{query?"Aucun résultat trouvé":"Les nouveautés arrivent bientôt"}</h3><p>{query?"Essayez un autre mot-clé.":"De nouveaux produits créatifs seront bientôt disponibles."}</p>{query?<a href="/" className="home-clear-search">Effacer la recherche</a>:null}</div>}
  </section>
  <footer className="home-footer"><a className="home-brand" href="/"><span className="home-brand-mark">E</span><span>{brandName}</span></a><span>Paiement sécurisé · Assistance : editmarketpronew@gmail.com</span><span>© {new Date().getFullYear()} Edit Market Pro</span></footer>
 </main>;
}
