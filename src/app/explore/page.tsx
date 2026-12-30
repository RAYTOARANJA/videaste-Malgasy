import {db} from "@/lib/server";
import {headers} from "next/headers";
import {DEFAULT_CATEGORIES} from "@/lib/categories";
import ExploreDesign from "@/components/explore/ExploreDesign";
import SearchResultsSection from "@/components/explore/SearchResultsSection";
import LegalLinks from "@/components/LegalLinks";
import GlassFeatureCard from "@/components/GlassFeatureCard";

export const dynamic="force-dynamic";

function shortProductSummary(value:any,max=180){
 const summary=String(value||"").replace(/\s+/g," ").trim();
 return summary.length>max?summary.slice(0,max-1).trimEnd()+"…":summary;
}

function productPrice(p:any,isMadagascar:boolean){
 if(p?.is_free===true)return String(p.free_label||"GRATUIT");
 if(isMadagascar){
  if(Number(p?.price_ariary)>0)return new Intl.NumberFormat("fr-FR").format(Number(p.price_ariary))+" Ar";
  return "Prix en Ariary indisponible";
 }
 if(Number(p?.price_eur_cents)>0)return (Number(p.price_eur_cents)/100).toLocaleString("fr-FR",{style:"currency",currency:"EUR"});
 return "Prix en euros indisponible";
}

export default async function Explore({searchParams}:{searchParams?:Promise<{q?:string}>}){
 const requestHeaders=await headers();
 const country=(requestHeaders.get("x-vercel-ip-country")||requestHeaders.get("cf-ipcountry")||"").toUpperCase();
 const params=searchParams?await searchParams:{};
 const query=String(params.q||"").trim().toLocaleLowerCase("fr");
 const client=db();
 const [{data:row},{data:rows},{data:designAssets}]=await Promise.all([
  client.from("emp_explorer_settings").select("settings").eq("id",1).maybeSingle(),
  client.from("emp_products").select("id,name,description,image_url,preview_image_url,preview_url,price_ariary,price_eur_cents,is_free,free_label,free_label_color,free_label_font_family,free_label_font_size,category_slug,subcategory,created_at").eq("published",true).order("created_at",{ascending:false}).limit(120),
  client.from("emp_design_assets").select("logo_url").eq("id",1).maybeSingle()
 ]);
 const saved=row?.settings||{};
 const design=saved.page_design||{};
 const allCategories=Array.isArray(saved.categories)&&saved.categories.length?saved.categories:DEFAULT_CATEGORIES;
 const categories=allCategories.filter((c:any)=>c.visible!==false);
 const allProducts=(rows||[]).filter((p:any)=>Boolean(p.image_url||p.preview_image_url||p.preview_url));
 const products=allProducts;

 // Une recherche qui correspond exactement à une catégorie filtre le Hero.
 // Un mot-clé libre ne modifie jamais les catégories du Hero Carousel.
 const normalizedQuery=query.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("fr");
 const selectedHeroSlide=Array.isArray(saved.hero_slides)?saved.hero_slides.find((slide:any)=>
  String(slide?.title||"").trim().normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("fr")===normalizedQuery
 ):undefined;
 const selectedCategory=(selectedHeroSlide?.category_slug
  ?categories.find((c:any)=>c.slug===selectedHeroSlide.category_slug)
  :undefined)||categories.find((c:any)=>{
  const title=String(c.title||c.name||"").trim().normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("fr");
  return title===normalizedQuery || String(c.slug||"").trim().toLocaleLowerCase("fr")===normalizedQuery;
 });

 // Pour une recherche, interroger directement Supabase et paginer les résultats
 // afin de ne pas limiter la recherche aux 120 produits chargés pour la page.
 const filteredProducts:any[]=[];
 if(query){
  const searchTerm=query.replace(/[^\p{L}\p{N}\s_-]/gu," ").replace(/\s+/g," ").trim();
  for(let offset=0;searchTerm;offset+=1000){
   let searchRequest=client.from("emp_products")
    .select("id,name,description,image_url,preview_image_url,price_ariary,price_eur_cents,is_free,category_slug,subcategory,created_at")
    .eq("published",true)
    .order("created_at",{ascending:false});
   if(selectedCategory){
    searchRequest=searchRequest.eq("category_slug",selectedCategory.slug);
   }else{
    searchRequest=searchRequest.or("name.ilike.%"+searchTerm+"%,description.ilike.%"+searchTerm+"%,subcategory.ilike.%"+searchTerm+"%");
   }
   const {data:batch,error}=await searchRequest.range(offset,offset+999);
   if(error){
    console.error("Explore search query failed:",error.message);
    break;
   }
   filteredProducts.push(...(batch||[]));
   if(!batch||batch.length<1000)break;
  }
 }
 const resultProducts=filteredProducts
  .filter((p:any)=>Boolean(p.image_url||p.preview_image_url))
  .map((p:any)=>({
   ...p,
   category_title:String(categories.find((c:any)=>c.slug===p.category_slug)?.title||categories.find((c:any)=>c.slug===p.category_slug)?.name||""),
   price_label:productPrice(p,country==="MG")
  }));
 const configuredHeroSlides=Array.isArray(saved.hero_slides)?saved.hero_slides.filter((slide:any)=>slide&&slide.visible!==false):[];
 // Un tableau hero_slides vide ne doit jamais masquer le carrousel : revenir aux catégories actives.
 const heroSlides=configuredHeroSlides.length?configuredHeroSlides:categories.map((c:any)=>({id:String(c.id||c.slug),title:c.title||c.name||c.slug,category_slug:c.slug,card_image_url:c.tile_image_url||c.image_url||c.hero_image_url||c.background_image_url||design.heroFallback||"",background_image_url:c.hero_image_url||c.background_image_url||c.image_url||design.heroFallback||"",visible:c.visible}));
 const categoryItems=heroSlides.filter((slide:any)=>slide.visible!==false).map((slide:any)=>{
  const category=categories.find((c:any)=>c.slug===slide.category_slug);
  return {id:String(slide.id||slide.category_slug),title:slide.title||category?.title||category?.name||"Catégorie",subtitle:slide.subtitle||category?.description||"Ressources créatives",cardMediaUrl:slide.card_image_url||"",backgroundMediaUrl:slide.background_image_url||"",href:category?"/category/"+category.slug:"/explore"};
 }).filter((item:any)=>!selectedCategory||item.href==="/category/"+selectedCategory.slug);
 const featuredProductId=design.featuredProductId||saved.hero_product_id||saved.bottom_product_id;
 const selectedFromRows=(rows||[]).find((p:any)=>p.id===featuredProductId);
 const {data:configuredFeatured}=featuredProductId&&!selectedFromRows
  ?await client.from("emp_products").select("id,name,description,image_url,preview_image_url,preview_url,price_ariary,price_eur_cents,is_free,free_label,free_label_color,free_label_font_family,free_label_font_size,category_slug,subcategory,created_at").eq("id",featuredProductId).maybeSingle()
  :{data:null};
 const selected=configuredFeatured||selectedFromRows||allProducts[0];
 const media=(p:any)=>p?.preview_url||p?.preview_image_url||p?.image_url||"";
 const gallerySource=query?products:(products.length?products:allProducts);
 const galleryItems=gallerySource.filter((p:any)=>p.preview_image_url||p.image_url).slice(0,16).map((p:any)=>({id:p.id,imageUrl:p.preview_image_url||p.image_url,alt:p.name}));
 const legacySubItems=categories.flatMap((c:any)=>Array.isArray(c.subcategories)?c.subcategories.map((sub:any,i:number)=>{
  const subName=String(typeof sub==="string"?sub:(sub?.name||sub?.title||"")).replace(/<[^>]*>/g,"").trim();
  const subMedia=typeof sub==="object"&&sub?(sub.mediaUrl||sub.media_url||sub.imageUrl||sub.image_url||sub.thumbnailUrl||sub.thumbnail_url||""):"";
  return {id:String(c.id||c.slug)+"-"+i,title:subName,mediaUrl:String(subMedia||c.subcategory_media_urls?.[i]||c.subcategory_image_urls?.[i]||c.tile_image_url||c.image_url||""),href:"/category/"+c.slug+"?subcategory="+encodeURIComponent(subName)};
 }):[]);
 const configuredSubcategoryFrames=Array.isArray(saved.subcategory_frames)?saved.subcategory_frames.filter((frame:any)=>frame&&frame.visible!==false):[];
 // Si le mode de cadres personnalisés est activé mais qu’aucun cadre n’est enregistré,
 // conserver les 74 sous-catégories historiques au lieu de masquer le carrousel.
 const subItems=saved.subcategory_frames_configured===true&&configuredSubcategoryFrames.length
  ? configuredSubcategoryFrames.map((frame:any)=>({
    id:String(frame.id),title:String(frame.title||frame.subcategory||""),
    mediaUrl:String(frame.mediaUrl||""),
    href:"/category/"+String(frame.category_slug||"")+"?subcategory="+encodeURIComponent(String(frame.subcategory||""))
   }))
  : legacySubItems;
 const features=Array.isArray(design.productFeatures)&&design.productFeatures.length?design.productFeatures.slice(0,3):[
  {icon:"star",title:"Pensé pour les créateurs",text:"Des ressources pour donner vie à vos idées."},
  {icon:"check",title:"Qualité sélectionnée",text:"Des outils adaptés à vos projets créatifs."},
  {icon:"plan",title:"Accès simple",text:"Trouvez rapidement ce qu’il vous faut."}
 ];
 const content={
  brand:{logoUrl:String(designAssets?.logo_url||"").trim(),siteName:country==="MG"?"Vidéaste Malgache":"Edit Market Pro",heroTitle:String(saved.explorer_title_text||"Edit Market Pro"),heroTitleSize:Math.min(240,Math.max(60,Number(saved.explorer_title_size)||150)),tagline:"Digital Assets & Creative Resources"},
  hero:{
   heading:saved.intro_title||saved.hero_title||design.heroHeading||"Créez sans limites. Donnez vie à vos idées.",
   text:saved.intro_description||saved.hero_description||design.heroText||"Des ressources numériques pour les créateurs, vidéastes et monteurs.",
   presentation:saved.hero_presentation||"",
   stats:[{value:String(saved.hero_stat_one_value||categories.length+"+"),label:saved.hero_stat_one_label||"Catégories créatives"},{value:String(saved.hero_stat_two_value||products.length+"+"),label:saved.hero_stat_two_label||(country==="MG"?"Ressources disponibles à Madagascar":"Ressources disponibles en ligne")},{value:String(saved.hero_stat_three_value||"4.9"),label:saved.hero_stat_three_label||"Note moyenne"}],
   search:{placeholder:String(saved.hero_search_placeholder||"Rechercher un produit ou une catégorie…"),action:"/explore",param:"q",buttonLabel:String(saved.hero_search_button||"Rechercher")},
   since:String(saved.intro_eyebrow||saved.hero_kicker||"RESSOURCES CRÉATIVES"),autoplayMs:saved.hero_autoplay_enabled===false?0:Math.max(1000,Math.min(60000,Number(saved.hero_autoplay_ms)||6500)),direction:(saved.hero_direction==="rtl"?"rtl":"ltr") as "rtl" | "ltr",transitionMs:Math.max(200,Math.min(5000,Number(saved.hero_transition_ms)||1000)),cardTransitionMs:Math.max(200,Math.min(3000,Number(saved.hero_card_transition_ms)||950)),clickEnabled:saved.hero_click_enabled!==false,touchEnabled:saved.hero_touch_enabled!==false,wheelEnabled:saved.hero_wheel_enabled!==false,categories:categoryItems
  },
  about:{
   title:design.productTitle||"Des ressources créatives. Des possibilités infinies.",
   text:design.productDescription||"Edit Market Pro est une marketplace de ressources numériques pour les créateurs, vidéastes et monteurs.",
   features:features.map((f:any)=>({icon:f.icon||"star",title:f.title||"",text:f.text||""})),
   button:{label:(!design.productButton||design.productButton==="More About Us")?(country==="MG"?"À propos du produit":"About the product"):design.productButton,href:selected?"/product/"+selected.id:(design.productButtonLink||"/explore")},
   imageUrl:design.productVideo||media(selected)||design.heroFallback||"",
   badgeLabel:design.productBadgeLabel||"RESSOURCES NUMÉRIQUES",badgeValue:design.productPrice||"Edit Market Pro",
   badgeText:design.productGlass||"Des outils pour accélérer votre créativité."
  },
  services:{
   title:design.servicesTitle||"Explorez les catégories",
   items:(Array.isArray(design.services)&&design.services.length?design.services:categories.map((c:any)=>({id:String(c.id||c.slug),imageUrl:"",videoUrl:""}))).map((x:any,i:number)=>({id:String(x.id||i),imageUrl:String(x.imageUrl||x.image_url||""),videoUrl:String(x.videoUrl||x.video_url||"")}))
  },
  gallery:{title:design.galleryTitle||"Des ressources pour vos prochains projets.",speedSeconds:40,items:galleryItems,direction:(design.galleryDirection==="right"?"right":"left") as "left" | "right",sections:(Array.isArray(saved.gallery_sections)?saved.gallery_sections:[]).map((g:any,i:number)=>({id:String(g.id||"gallery-"+i),eyebrow:String(g.eyebrow||""),title:String(g.title||"Galerie"),description:String(g.description||""),caption:String(g.caption||""),imageUrls:Array.isArray(g.image_urls)?g.image_urls.filter((url:any)=>typeof url==="string"&&url.trim()):[],speedSeconds:Math.max(10,Math.min(120,Number(g.speed)||40)),direction:(g.direction==="right"?"right":"left") as "left" | "right"})).filter((g:any)=>g.imageUrls.length>0)},
  subcategories:{title:design.subcategoriesTitle||"Parcourez les sous-catégories",text:design.subcategoriesText||"Sélectionnez un cadre pour ouvrir sa collection.",exploreAll:{label:"Tout explorer",href:"/explore"},speedSeconds:Math.max(10,Math.min(120,Number(design.subcategoriesSpeed)||45)),direction:(design.subcategoriesDirection==="left"?"left":"right") as "left" | "right",items:subItems},
  featured:{
   eyebrow:design.featuredEyebrow||"PRODUIT À LA UNE",title:design.featuredTitle||"Report Product",
   description:design.featuredDescription||shortProductSummary(selected?.description)||"Une sélection de ressources numériques pour enrichir vos projets.",
   details:selected?[selected.category_slug||"Ressource numérique","Disponible sur Edit Market Pro"]:["Ressources numériques","Paiement sécurisé","Accès depuis la fiche produit"],
   price:selected?productPrice(selected,country==="MG"):"",
   isFree:selected?.is_free===true,
   freeLabel:String(selected?.free_label||"GRATUIT"),
   freeColor:String(selected?.free_label_color||"#ffdb00"),
   freeFont:String(selected?.free_label_font_family||"Arial, sans-serif"),
   freeSize:Number(selected?.free_label_font_size)||13,
   mediaUrl:design.featuredMedia||media(selected)||design.productVideo||design.heroFallback||"",
   buttonLabel:design.featuredButtonLabel||"Voir le produit",href:design.featuredButtonLink||(selected?"/product/"+selected.id:"/explore")
  },
  quote:{title:design.testimonialTitle||"Les bons outils pour donner vie à vos idées.",text:design.testimonialText||"Edit Market Pro rassemble des ressources numériques pensées pour accompagner les créateurs à chaque étape de leurs projets.",author:design.testimonialAuthor||"Edit Market Pro",place:design.testimonialRole||"Pour les créateurs",avatarUrl:design.testimonialAvatar||media(selected)||"",rating:design.testimonialStars||"Marketplace de ressources créatives"},
  contact:{title:design.contactTitle||"Créons quelque chose d’extraordinaire ensemble.",text:design.contactText||"Une question ? Contactez notre équipe.",phone:design.contactPhone||"",email:design.contactEmail||"editmarketpronew@gmail.com",address:design.contactAddress||"Edit Market Pro",button:{label:design.contactButtonText||"Nous contacter",href:design.contactButtonLink||("mailto:"+(design.contactEmail||"editmarketpronew@gmail.com"))},videoUrl:design.contactMediaConfigured?(design.contactVideo||design.contactImage||""):(design.contactVideo||design.heroVideo||design.heroFallback||"")},
  footer:{copyright:design.footerCopyright||"© Edit Market Pro. Tous droits réservés.",links:Array.isArray(design.footerLinks)?design.footerLinks.filter((l:any)=>l&&l.label&&l.href).map((l:any)=>({label:String(l.label),href:String(l.href)})):[{label:"Confidentialité",href:"/privacy"},{label:"Conditions générales",href:"/terms"}]}
 };
 return <><ExploreDesign content={content} results={query?(
  <SearchResultsSection
   key={query}
   query={query}
   products={resultProducts}
   categories={categories.map((c:any)=>({slug:String(c.slug),title:String(c.title||c.name||c.slug)}))}
   isMadagascar={country==="MG"}
  />
 ):null}/>{categories.length>0&&<section className="emp-feature-strip" aria-label="Catégories à découvrir">{categories.slice(0,3).map((c:any)=>{const words=String(c.title||c.name||c.slug).split(/\s+/);const icons=[String(words[0]||"CR").slice(0,2).toUpperCase(),String(words[1]||"FX").slice(0,2).toUpperCase()];return <GlassFeatureCard key={c.slug} href={`/category/${c.slug}`} icons={icons} logoUrl={String(c.page_texts?.ref_category_logo||c.image_url||"")}>{String(c.title||c.name||c.slug)}</GlassFeatureCard>})}</section>}<LegalLinks/></>;
}
