import {notFound} from "next/navigation";
import {db} from "@/lib/server";
import RichText,{plainRichText} from "@/components/RichText";
import {DEFAULT_CATEGORIES,Category} from "@/lib/categories";
import VideoPreviewCard from "@/components/VideoPreviewCard";

export const dynamic="force-dynamic";

function matchesCategory(name:string,category:Category){
 const n=name.replace(/<[^>]*>/g,"").toLowerCase();
 const words=(category.title.replace(/<[^>]*>/g,"")+" "+category.slug).toLowerCase().replace(/[-_]/g," ").split(/\s+/).filter(x=>x.length>2);
 return words.some(w=>n.includes(w))||(category.slug==="video-templates"&&/template|transition|intro|outro|lower third|slideshow|title|opener/i.test(n))||(category.slug==="motion-graphics"&&/motion|graphic|animation/i.test(n))||(category.slug==="sound-effects"&&/sound|effect|sfx/i.test(n));
}

type Props={params:Promise<{slug:string}>;searchParams:Promise<{q?:string;subcategory?:string;sort?:string}>};

export default async function CategoryPage({params,searchParams}:Props){
  const [{slug},{q:rawQ,subcategory:rawSub,sort}]=await Promise.all([params,searchParams]);
  const {data:settings}=await db().from("emp_explorer_settings").select("settings").eq("id",1).maybeSingle();
  const saved=Array.isArray(settings?.settings?.categories)?settings.settings.categories:[];
  const categories=(saved.length?saved:DEFAULT_CATEGORIES) as Category[];
  const category=categories.find(c=>c.slug===slug&&c.visible!==false);
  if(!category)notFound();
  const subcategories=Array.isArray(category.subcategories)?category.subcategories:[];
  const q=(rawQ||"").trim().slice(0,100);
  const subcategory=subcategories.some(s=>plainRichText(s)===(rawSub||""))?(rawSub||""):"";
  let query=db().from("emp_products").select("id,name,image_url,preview_image_url,preview_url,category_slug,subcategory,created_at").eq("published",true).or("category_slug.eq."+slug+",category_slug.is.null").order("created_at",{ascending:false}).limit(120);
  if(q)query=query.ilike("name","%"+q.replace(/[%,]/g," ")+"%");
  if(subcategory)query=query.eq("subcategory",subcategory);
  const {data}=await query;
  let products=(data||[]).filter(p=>p.category_slug===slug||(!p.category_slug&&matchesCategory(p.name,category))).filter(p=>(typeof p.preview_url==="string"&&p.preview_url.trim().length>0)||(typeof p.preview_image_url==="string"&&p.preview_image_url.trim().length>0));
  if(sort==="name")products=[...products].sort((a,b)=>a.name.localeCompare(b.name));
  if(sort==="oldest")products=[...products].sort((a,b)=>new Date(a.created_at).getTime()-new Date(b.created_at).getTime());

  return <main>
    <header>
      <a href="/">Edit Market Pro</a>
      <nav aria-label="Navigation">
        <a href="/explore">Explorer</a>
        <span> / </span>
        <strong><RichText value={category.title}/></strong>
        <span> </span>
        <a href="/explore">Toutes les catégories</a>
      </nav>
    </header>

    <section>
      <h1><RichText value={category.title}/></h1>
      <p><RichText value={category.description||"Explorez les ressources créatives de cette catégorie."}/></p>
    </section>

    <section aria-label="Recherche et tri">
      <form action={"/category/"+encodeURIComponent(slug)}>
        {subcategory&&<input type="hidden" name="subcategory" value={subcategory}/>}
        <label htmlFor="category-search">Rechercher dans la catégorie</label>
        <input id="category-search" type="search" name="q" defaultValue={q} placeholder="Rechercher…"/>
        <button type="submit">Rechercher</button>
      </form>
      <form action={"/category/"+encodeURIComponent(slug)}>
        {q&&<input type="hidden" name="q" value={q}/>}
        {subcategory&&<input type="hidden" name="subcategory" value={subcategory}/>}
        <label htmlFor="category-sort">Trier par</label>
        <select id="category-sort" name="sort" defaultValue={sort||"recent"}>
          <option value="recent">Plus récents</option>
          <option value="oldest">Plus anciens</option>
          <option value="name">Nom A–Z</option>
        </select>
        <button type="submit" aria-label="Appliquer le tri">Appliquer</button>
      </form>
    </section>

    {subcategories.length>0&&<section>
      <h2>Sous-catégories</h2>
      <a href={"/category/"+encodeURIComponent(slug)+(q?"?q="+encodeURIComponent(q):"")}>Tout</a>
      {subcategories.map(s=><a key={s} href={"/category/"+encodeURIComponent(slug)+"?"+(q?"q="+encodeURIComponent(q)+"&":"")+"subcategory="+encodeURIComponent(plainRichText(s))} aria-current={subcategory===plainRichText(s)?"page":undefined}>
        {" "}<RichText value={s}/>
      </a>)}
    </section>}

    <section>
      <h2>{subcategory||"Toutes les ressources"}</h2>
      <p>{products.length} aperçu{products.length===1?"":"s"}</p>
      {products.length>0?<div>
        {products.map(p=><article key={p.id}>
          <VideoPreviewCard previewUrl={p.preview_url} imageUrl={p.image_url} previewImageUrl={p.preview_image_url}/>
          <a href={"/product/"+p.id} aria-label="Voir le produit">Voir le produit</a>
        </article>)}
      </div>:<div>
        <h3>Aucune ressource trouvée</h3>
        <p>Essaie un autre mot-clé ou sélectionne une autre sous-catégorie.</p>
        <a href={"/category/"+encodeURIComponent(slug)}>Effacer les filtres</a>
      </div>}
    </section>

    <footer>
      <span>© Edit Market Pro</span>
      <span>Ressources créatives pour vos projets.</span>
    </footer>
  </main>;
}
