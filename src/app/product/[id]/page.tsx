import {notFound} from "next/navigation";
import {headers} from "next/headers";
import {db} from "@/lib/server";
import type {Metadata} from "next";
import ProductImageGallery from "@/components/ProductImageGallery";
import RichText,{plainRichText} from "@/components/RichText";
export const dynamic="force-dynamic";
type Props={params:Promise<{id:string}>};
function videoEmbed(raw:string){
 const u=new URL(raw);
 if(["youtube.com","www.youtube.com","m.youtube.com"].includes(u.hostname)){const id=u.searchParams.get("v")||u.pathname.split("/").filter(Boolean).pop();return id?"https://www.youtube-nocookie.com/embed/"+id:null}
 if(u.hostname==="youtu.be")return "https://www.youtube-nocookie.com/embed/"+u.pathname.slice(1);
 if(["vimeo.com","www.vimeo.com"].includes(u.hostname)){const id=u.pathname.split("/").filter(Boolean).pop();return id?"https://player.vimeo.com/video/"+id:null}
 return null;
}
export async function generateMetadata({params}:Props):Promise<Metadata>{
 const {id}=await params;if(!/^[0-9a-f-]{36}$/i.test(id))return {title:"Produit introuvable | Edit Market Pro"};
 const {data:p}=await db().from("emp_products").select("name,description").eq("id",id).eq("published",true).maybeSingle();
 return p?{title:plainRichText(p.name)+" | Edit Market Pro",description:plainRichText(p.description||"").slice(0,160)||"Découvrez ce produit numérique sur Edit Market Pro.",alternates:{canonical:"/product/"+id},openGraph:{title:plainRichText(p.name)+" | Edit Market Pro",description:plainRichText(p.description||"").slice(0,160)||"Découvrez ce produit numérique sur Edit Market Pro.",type:"website"}}:{title:"Produit introuvable | Edit Market Pro",robots:{index:false,follow:false}};
}
export default async function ProductPage({params}:Props){
 const {id}=await params;if(!/^[0-9a-f-]{36}$/i.test(id))notFound();
 const [{data:p},{countryHeader}]=await Promise.all([db().from("emp_products").select("id,name,description,name_font_family,description_font_family,image_url,preview_image_url,product_images,price_ariary,price_eur_cents,original_price_ariary,original_price_eur_cents,preview_url").eq("id",id).eq("published",true).maybeSingle(),headers().then(h=>({countryHeader:(h.get("x-vercel-ip-country")||h.get("cf-ipcountry")||"").toUpperCase()}))]);
 if(!p)notFound();
 const isMadagascar=countryHeader==="MG",price=isMadagascar?p.price_ariary:p.price_eur_cents,old=isMadagascar?p.original_price_ariary:p.original_price_eur_cents;
 const currentLabel=isMadagascar?new Intl.NumberFormat("fr-FR").format(price)+" Ar":(price/100).toLocaleString("fr-FR",{minimumFractionDigits:2,maximumFractionDigits:2})+" €";
 const oldLabel=old?(isMadagascar?new Intl.NumberFormat("fr-FR").format(old)+" Ar":(old/100).toLocaleString("fr-FR",{minimumFractionDigits:2,maximumFractionDigits:2})+" €"):null;
 const previewUrl=typeof p.preview_url==="string"?p.preview_url:"",embed=previewUrl?videoEmbed(previewUrl):null,isMp4=!!previewUrl&&new URL(previewUrl).pathname.toLowerCase().endsWith(".mp4"),galleryImages=!previewUrl&&!p.image_url?[...(p.preview_image_url?[p.preview_image_url]:[]),...(Array.isArray(p.product_images)?p.product_images:[])]:[];
 return <main className="product-shell"><header className="product-top"><a className="brand" href="/">Edit Market Pro</a><span className="muted">Ressources créatives premium</span></header>
 <section className="product-layout"><div className="stack"><div className="product-preview">{previewUrl?(isMp4?<video src={previewUrl} controls playsInline preload="metadata"/>:embed?<iframe src={embed} title={"Aperçu vidéo — "+p.name} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen/>:<iframe src={previewUrl} title={"Aperçu vidéo — "+p.name} allowFullScreen/>):galleryImages.length?<ProductImageGallery images={galleryImages} title={p.name}/>:p.preview_image_url?<img className="product-preview-image" src={p.preview_image_url} alt={"Aperçu — "+p.name}/>:<div className="explore-no-results"><h3>Aucun aperçu disponible</h3></div>}</div><div className="product-details"><h2>À propos de ce produit</h2><RichText className="product-description" style={p.description_font_family?{fontFamily:p.description_font_family}:undefined} value={p.description?.trim()||"Découvrez cette ressource numérique et son aperçu."}/></div></div>
 <aside className="product-info">{p.image_url?<img src={p.image_url} alt={"Miniature — "+p.name} style={{display:"block",width:"100%",aspectRatio:"16 / 9",objectFit:"cover",borderRadius:14,marginBottom:20}}/>:null}<div className="product-kicker">Produit numérique · {previewUrl?"Aperçu vidéo":galleryImages.length?"Galerie d’images":p.preview_image_url?"Aperçu image":"Sans aperçu"}</div><h1 className="product-title" style={p.name_font_family?{fontFamily:p.name_font_family}:undefined}><RichText value={p.name}/></h1><div className="product-price"><strong>{currentLabel}</strong>{oldLabel&&old>price?<del>{oldLabel}</del>:null}</div><a className="btn product-buy" href={"/pay/"+p.id}>Acheter maintenant</a><p className="product-trust">Paiement sécurisé · Accès au lien de téléchargement après confirmation du paiement.</p><div className="product-details"><h2>Informations</h2><p>La devise et le tarif affichés sont adaptés à votre pays : {isMadagascar?"Ariary malgache (Ar)":"Euro (€)"}.</p><p>Votre achat est protégé. Le lien de téléchargement est communiqué après validation du paiement.</p></div></aside></section></main>;
}