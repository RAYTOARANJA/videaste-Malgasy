import {db} from "@/lib/server";
import {headers} from "next/headers";
import VideoPreviewCard from "@/components/VideoPreviewCard";

export const dynamic="force-dynamic";

type HomeProps={searchParams:Promise<{q?:string}>};

export default async function Home({searchParams}:HomeProps){
  const [{q:rawQuery},requestHeaders]=await Promise.all([searchParams,headers()]);
  const country=(requestHeaders.get("x-vercel-ip-country")||requestHeaders.get("cf-ipcountry")||"").toUpperCase();
  const brandName=country==="MG"?"Vidéaste Malgache":"Edit Market Pro";
  const query=(rawQuery||"").trim().slice(0,100);
  const [{data:assetRow},{data:allProducts}]=await Promise.all([
    db().from("emp_design_assets").select("logo_url").eq("id",1).maybeSingle(),
    db().from("emp_products").select("id,name,image_url,preview_image_url,preview_url,price_ariary,price_eur_cents").eq("published",true).order("created_at",{ascending:false})
  ]);
  const products=(allProducts||[])
    .filter(p=>!query||p.name.toLowerCase().includes(query.toLowerCase()))
    .filter(p=>Boolean(p.image_url||p.preview_image_url||p.preview_url));
  const formatPrice=(p:any)=>country==="MG"
    ?new Intl.NumberFormat("fr-FR").format(p.price_ariary||0)+" Ar"
    :((p.price_eur_cents||0)/100).toLocaleString("fr-FR",{style:"currency",currency:"EUR"});

  return <main className="home-clean">
    <header className="home-clean-header">
      <a href="/" className="home-clean-brand" aria-label={brandName+" — Accueil"}>
        {assetRow?.logo_url?<img src={assetRow.logo_url} alt=""/>:<span aria-hidden="true">E</span>}
        <strong>{brandName}</strong>
      </a>
      <nav aria-label="Navigation principale">
        <a href="/explore">Explorer</a>
        <a href="#products">Produits</a>
      </nav>
    </header>

    <section className="home-clean-content" id="products">
      <h1>Produits disponibles</h1>
      <form className="home-clean-search" action="/" method="get" role="search">
        <label className="sr-only" htmlFor="home-product-search">Rechercher un produit</label>
        <input id="home-product-search" type="search" name="q" defaultValue={query} placeholder="Rechercher un produit…"/>
        <button type="submit">Rechercher</button>
        {query&&<a href="/">Effacer</a>}
      </form>
      {products.length>0?
        <div className="home-clean-products">
          {products.map((p)=><article className="home-clean-product" key={p.id}>
            <a href={"/product/"+p.id} className="home-clean-product-media" aria-label={"Voir "+p.name}>
              {p.preview_url
                ?<VideoPreviewCard previewUrl={p.preview_url} imageUrl={p.image_url} previewImageUrl={p.preview_image_url} className="home-clean-video"/>
                :<img src={p.preview_image_url||p.image_url||""} alt={p.name} loading="lazy"/>}
            </a>
            <div className="home-clean-product-info">
              <h2><a href={"/product/"+p.id}>{p.name}</a></h2>
              <strong>{formatPrice(p)}</strong>
            </div>
          </article>)}
        </div>
        :<p role="status">{query?"Aucun produit ne correspond à votre recherche.":"Aucun produit disponible pour le moment."}</p>}
    </section>

    <footer className="home-clean-footer">
      <span>{brandName}</span>
      <a href="/explore">Explorer les ressources</a>
      <span>© {new Date().getFullYear()} {brandName}</span>
    </footer>
  </main>;
}
