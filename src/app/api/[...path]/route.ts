import {NextRequest,NextResponse} from "next/server";import {createHmac,timingSafeEqual,randomUUID,randomBytes} from "node:crypto";import {admin,adminIdentity,db,env,supabaseServer,logout,productInput,email,order,paid,receiptOnce,listManualDeliveryOrders,sendManualDeliveryEmail,hash,json,stripe} from "@/lib/server";import {DEFAULT_CATEGORIES} from "@/lib/categories";
function equal(a:string,b:string){const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y)}
async function validProductCategory(categorySlug:string,subcategory:string){if(!categorySlug)return true;const {data}=await db().from("emp_explorer_settings").select("settings").eq("id",1).maybeSingle();const saved=Array.isArray(data?.settings?.categories)?data.settings.categories:[];const categories=saved.length?saved:DEFAULT_CATEGORIES;const category=categories.find((item:any)=>item.slug===categorySlug&&item.visible!==false);if(!category)return false;const subs=Array.isArray(category.subcategories)?category.subcategories:[];return !subcategory||subs.some((item:any)=>String(item).replace(/<[^>]*>/g,"").trim()===subcategory)}
async function dispatch(req:NextRequest,path:string[]){const p=path.join("/"),method=req.method;
if(p==="admin/login"&&method==="POST"){const ip=req.headers.get("x-real-ip")||req.headers.get("x-forwarded-for")?.split(",")[0]||"unknown",e=env(),ipHash=createHmac("sha256",e.url).update("admin-login:"+ip).digest("hex");const {data:allowed,error:rateError}=await db().rpc("emp_check_admin_login_rate",{p_ip_hash:ipHash});if(rateError||allowed!==true)return json({error:"Trop de tentatives. Réessaie plus tard."},429);let b:any;try{b=await req.json()}catch{return json({error:"Requête invalide"},400)}const mail=String(b.email||"").trim().toLowerCase(),pass=String(b.password||"");if(mail!==e.email.toLowerCase()||!pass){const {data:recorded,error:recordError}=await db().rpc("emp_record_admin_login_failure",{p_ip_hash:ipHash});if(recordError)return json({error:"Vérification de sécurité indisponible"},503);return json({error:"Identifiants incorrects"},recorded===true?401:429)}const auth=await supabaseServer();const {data,error}=await auth.auth.signInWithPassword({email:mail,password:pass});if(error||!data.user||data.user.email?.toLowerCase()!==e.email.toLowerCase()){await auth.auth.signOut();const {data:recorded,error:recordError}=await db().rpc("emp_record_admin_login_failure",{p_ip_hash:ipHash});if(recordError)return json({error:"Vérification de sécurité indisponible"},503);return json({error:"Identifiants incorrects"},recorded===true?401:429)}const {data:factors,error:factorError}=await auth.auth.mfa.listFactors();if(factorError){await auth.auth.signOut();return json({error:"Impossible de vérifier la double authentification."},503)}const verified=(factors?.totp||[]).find((factor:any)=>factor.status==="verified");if(!verified)return json({ok:true,needsEnrollment:true});return json({ok:true,needsMfa:true,factorId:verified.id})}
if(p==="admin/mfa/recovery/start"&&method==="POST"){
 const auth=await supabaseServer(),{data:userData,error:userError}=await auth.auth.getUser();
 if(userError||userData.user?.email?.toLowerCase()!==env().email.toLowerCase())return json({error:"Reconnecte-toi avec les identifiants administrateur avant de lancer la récupération."},401);
 const {data:factors,error:factorError}=await auth.auth.mfa.listFactors();
 if(factorError)return json({error:"Impossible de vérifier le facteur de sécurité."},503);
 if(!(factors?.totp||[]).some((factor:any)=>factor.status==="verified"))return json({error:"Aucun ancien facteur vérifié à réinitialiser. Reconnecte-toi pour créer un nouveau QR code."},409);
 const e=env();if(!e.brevo||!e.sender||!e.senderName)return json({error:"L’envoi de l’e-mail de récupération n’est pas configuré."},503);
 const generated=await db().auth.admin.generateLink({type:"magiclink",email:e.email});
 const otp=generated.data?.properties?.email_otp;
 if(generated.error||!otp)return json({error:"Impossible de générer le code de récupération."},503);
 const sent=await fetch("https://api.brevo.com/v3/smtp/email",{method:"POST",headers:{"api-key":e.brevo,"Content-Type":"application/json"},body:JSON.stringify({sender:{name:e.senderName,email:e.sender},to:[{email:e.email}],subject:"Code de récupération 2FA — Edit Market Pro",htmlContent:`<div style="font-family:Arial,sans-serif;color:#171717"><h2>Récupération de l’accès administrateur</h2><p>Voici ton code de confirmation à usage unique :</p><p style="font-size:30px;font-weight:700;letter-spacing:8px">${otp}</p><p>Ce code expire rapidement. Si tu n’as pas demandé cette opération, ignore cet e-mail.</p></div>`}),cache:"no-store"});
 if(!sent.ok){console.error("[mfa-recovery-email]",await sent.text());return json({error:"L’e-mail de récupération n’a pas pu être envoyé."},503)}
 return json({ok:true});
}
if(p==="admin/mfa/recovery/verify"&&method==="POST"){
 const auth=await supabaseServer(),e=env();let b:any;try{b=await req.json()}catch{return json({error:"Code invalide."},400)}
 const code=String(b.code||"").replace(/\s/g,"");if(!/^\d{6}$/.test(code))return json({error:"Saisis le code de récupération à 6 chiffres."},400);
 const {data:otpData,error:otpError}=await auth.auth.verifyOtp({email:e.email,token:code,type:"magiclink"});
 if(otpError||otpData.user?.email?.toLowerCase()!==e.email.toLowerCase())return json({error:"Code incorrect ou expiré. Demande un nouveau code."},401);
 const {data:factors,error:factorError}=await auth.auth.mfa.listFactors();
 if(factorError)return json({error:"Impossible de retrouver l’ancien facteur de sécurité."},503);
 const verified=(factors?.totp||[]).filter((factor:any)=>factor.status==="verified");
 if(!verified.length)return json({error:"Aucun ancien facteur vérifié n’a été trouvé. Reconnecte-toi pour configurer le QR code."},409);
 for(const factor of verified){const removed=await db().auth.admin.mfa.deleteFactor({id:factor.id,userId:otpData.user.id});if(removed.error){console.error("[mfa-recovery-delete]",removed.error);return json({error:"La réinitialisation du facteur a échoué. Contacte le support."},503)}}
 await auth.auth.signOut({scope:"local"}).catch(()=>{});
 return json({ok:true});
}
if(p==="admin/mfa/enroll"&&method==="POST"){const auth=await supabaseServer(),{data:userData,error:userError}=await auth.auth.getUser();if(userError||userData.user?.email?.toLowerCase()!==env().email.toLowerCase())return json({error:"Session administrateur invalide."},401);const {data:factors,error}=await auth.auth.mfa.listFactors();if(error)return json({error:"Impossible de vérifier les facteurs de sécurité."},503);const verified=(factors?.totp||[]).find((factor:any)=>factor.status==="verified");if(verified)return json({alreadyEnrolled:true});for(const factor of factors?.totp||[]){if(factor.status!=="verified"){const removed=await auth.auth.mfa.unenroll({factorId:factor.id});if(removed.error)return json({error:"Une configuration 2FA incomplète doit être réinitialisée."},409)}}const enrolled=await auth.auth.mfa.enroll({factorType:"totp",friendlyName:"Edit Market Pro Admin"});if(enrolled.error)return json({error:"Impossible de créer le QR code de sécurité."},503);return json({factorId:enrolled.data.id,qrCode:enrolled.data.totp.qr_code,secret:enrolled.data.totp.secret})}
if(p==="admin/mfa/verify"&&method==="POST"){const auth=await supabaseServer(),{data:userData,error:userError}=await auth.auth.getUser();if(userError||userData.user?.email?.toLowerCase()!==env().email.toLowerCase())return json({error:"Session administrateur invalide."},401);let b:any;try{b=await req.json()}catch{return json({error:"Code invalide."},400)}const factorId=String(b.factorId||""),code=String(b.code||"").replace(/\s/g,"");if(!factorId||!/^\d{6}$/.test(code))return json({error:"Saisis le code à 6 chiffres."},400);const challenge=await auth.auth.mfa.challenge({factorId});if(challenge.error)return json({error:"Impossible de préparer la vérification du code. Recommence la connexion."},503);const verified=await auth.auth.mfa.verify({factorId,challengeId:challenge.data.id,code});if(verified.error)return json({error:"Code temporaire incorrect ou expiré. Réessaie."},401);const aal=await auth.auth.mfa.getAuthenticatorAssuranceLevel();if(aal.error||aal.data.currentLevel!=="aal2")return json({error:"La vérification à deux facteurs n'est pas terminée."},403);return json({ok:true})}
if(p==="admin/session"&&method==="GET"){return await admin()?json({ok:true}):json({error:"Session administrateur expirée."},401)}
if(p==="admin/manual-deliveries"&&method==="GET"){
 if(!(await admin()))return json({error:"Non autorisé"},401);
 try{return json(await listManualDeliveryOrders())}catch(error){console.error("[manual-delivery-list]",error);return json({error:"Impossible de charger les commandes à livrer."},500)}
}
if(p.startsWith("admin/orders/")&&p.endsWith("/manual-email/send")&&method==="POST"){
 if(!(await admin()))return json({error:"Non autorisé"},401);
 const parts=p.split("/"),orderId=parts[2]||"";
 if(!/^[0-9a-f-]{36}$/i.test(orderId))return json({error:"Commande invalide."},400);
 let body:any;try{body=await req.json()}catch{return json({error:"Données invalides."},400)}
 const downloadUrl=String(body.downloadUrl||"").trim(),message=String(body.message||"");
 if(!downloadUrl)return json({error:"Colle le lien de téléchargement."},400);
 try{return json(await sendManualDeliveryEmail(orderId,downloadUrl,message))}catch(error){const detail=error instanceof Error?error.message:"Erreur inconnue lors de l'envoi Brevo";console.error("[manual-delivery-email]",{orderId,detail});return json({error:detail},502)}
}

if(p==="admin/logout"&&method==="POST"){if(!(await adminIdentity()))return json({error:"Non autorisé"},401);try{await logout();return json({ok:true})}catch{return json({error:"La déconnexion sécurisée a échoué. Réessaie."},503)}}
if(p==="admin/products/image-upload"&&method==="POST"){
 if(!(await admin()))return json({error:"Non autorisé"},401);
 const form=await req.formData(),file=form.get("file");
 if(!(file instanceof File))return json({error:"Aucune image reçue"},400);
 const allowed=new Set(["image/jpeg","image/png","image/webp","image/avif"]);
 if(!allowed.has(file.type)||file.size<1||file.size>5*1024*1024)return json({error:"Image invalide. Formats autorisés : JPG, PNG, WEBP ou AVIF, 5 Mo maximum."},400);
 const ext=({"image/jpeg":"jpg","image/png":"png","image/webp":"webp","image/avif":"avif"} as Record<string,string>)[file.type];
 const key=randomUUID()+"."+ext;
 const {error:uploadError}=await db().storage.from("product-thumbnails").upload(key,await file.arrayBuffer(),{contentType:file.type,upsert:false,cacheControl:"31536000"});
 if(uploadError){console.error("[thumbnail-upload]",uploadError);return json({error:"Impossible d'enregistrer cette image."},500)}
 const {data}=db().storage.from("product-thumbnails").getPublicUrl(key);
 return json({url:data.publicUrl},201);
}
if(p==="explorer"&&method==="GET"){const {data,error}=await db().from("emp_explorer_settings").select("settings").eq("id",1).maybeSingle();if(error)return json({error:"Impossible de charger Explorer"},500);return NextResponse.json(data?.settings||{categories:[]},{headers:{"Cache-Control":"no-store"}})}
if(p==="admin/explorer"&&method==="GET"){if(!(await admin()))return json({error:"Non autorisé"},401);const {data,error}=await db().from("emp_explorer_settings").select("settings").eq("id",1).maybeSingle();if(error)return json({error:"Impossible de charger les catégories"},500);return json(data?.settings||{categories:[]})}
if(p==="admin/explorer"&&method==="PUT"){
 if(!(await admin()))return json({error:"Non autorisé"},401);
 let b:any;try{b=await req.json()}catch{return json({error:"Données invalides"},400)}
 if(!b||!Array.isArray(b.categories)||b.categories.length>40)return json({error:"Liste de catégories invalide"},400);
 const seen=new Set<string>();
 for(const c of b.categories){
  if(!c||typeof c.id!=="string"||c.id.length>80||typeof c.title!=="string"||!c.title.trim()||c.title.length>5000||typeof c.slug!=="string"||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(c.slug)||c.slug.length>60||seen.has(c.slug)||typeof c.image_url!=="string"||c.image_url.length>2048||typeof c.description!=="string"||c.description.length>10000||typeof c.visible!=="boolean"||!Array.isArray(c.subcategories)||c.subcategories.length>60||c.subcategories.some((v:any)=>typeof v!=="string"||!v.replace(/<[^>]*>/g,"").trim()||v.length>5000)||new Set(c.subcategories.map((v:string)=>v.replace(/<[^>]*>/g,"").trim().toLowerCase())).size!==c.subcategories.length)return json({error:"Vérifie le titre, l’identifiant, les sous-catégories, l’image et la visibilité de chaque catégorie."},400);
  if(typeof c.page_texts!=="undefined"&&(!c.page_texts||typeof c.page_texts!=="object"||Array.isArray(c.page_texts)||Object.entries(c.page_texts).length>80||Object.entries(c.page_texts).some(([key,value]:any)=>typeof key!=="string"||key.length>80||typeof value!=="string"||value.length>5000)))return json({error:"Les textes personnalisés de la page catégorie sont invalides."},400);
  seen.add(c.slug);
  if(c.image_url){try{const u=new URL(c.image_url);if(u.protocol!=="https:")throw Error()}catch{return json({error:"Une URL de miniature est invalide."},400)}}
  for(const field of ["tile_image_url","hero_image_url","background_image_url"]){const value=c[field];if(typeof value!=="undefined"&&(typeof value!=="string"||value.length>2048))return json({error:"Une URL d’image de catégorie est invalide."},400);if(value){try{const u=new URL(value);if(u.protocol!=="https:")throw Error()}catch{return json({error:"Les images de catégorie doivent utiliser une URL HTTPS valide."},400)}}}
  if(typeof c.subcategory_image_urls!=="undefined"&&(!Array.isArray(c.subcategory_image_urls)||c.subcategory_image_urls.length!==c.subcategories.length||c.subcategory_image_urls.some((value:any)=>typeof value!=="string"||value.length>2048)))return json({error:"Les photos des sous-catégories sont invalides."},400);
  if(Array.isArray(c.subcategory_image_urls))for(const value of c.subcategory_image_urls){if(value){try{const u=new URL(value);if(u.protocol!=="https:")throw Error()}catch{return json({error:"Chaque photo de sous-catégorie doit utiliser un lien HTTPS valide."},400)}}}
  if(typeof c.background_video_url!=="undefined"&&(typeof c.background_video_url!=="string"||c.background_video_url.length>2048))return json({error:"Le lien de vidéo est invalide."},400);
  if(c.background_video_url){try{const u=new URL(c.background_video_url);const host=u.hostname.toLowerCase();const embedHost=["youtube.com","www.youtube.com","m.youtube.com","youtu.be","vimeo.com","www.vimeo.com","player.vimeo.com"].includes(host);const directVideo=/\\.(mp4|webm)$/i.test(u.pathname);if(u.protocol!=="https:"||(!embedHost&&!directVideo))throw Error()}catch{return json({error:"Utilise un lien HTTPS MP4/WebM, YouTube ou Vimeo."},400)}}
 }
 const current=await db().from("emp_explorer_settings").select("settings").eq("id",1).maybeSingle();
 if(current.error)return json({error:"Impossible de lire les réglages Explorer."},500);
 const previous=current.data?.settings||{};
 const extraSettings=b.settings&&typeof b.settings==="object"&&!Array.isArray(b.settings)?{...b.settings}:{};
 delete extraSettings.categories;delete extraSettings.featured_cards;
 if(typeof extraSettings.hero_autoplay_enabled!=="undefined"&&typeof extraSettings.hero_autoplay_enabled!=="boolean")return json({error:"Le réglage du défilement automatique est invalide."},400);
 if(typeof extraSettings.hero_autoplay_ms!=="undefined"&&(!Number.isInteger(extraSettings.hero_autoplay_ms)||extraSettings.hero_autoplay_ms<1000||extraSettings.hero_autoplay_ms>60000))return json({error:"Le délai du carrousel doit être compris entre 1 et 60 secondes."},400);
 if(typeof extraSettings.hero_direction!=="undefined"&&!["ltr","rtl"].includes(extraSettings.hero_direction))return json({error:"Le sens du carrousel est invalide."},400);
 if(typeof extraSettings.hero_transition_ms!=="undefined"&&(!Number.isInteger(extraSettings.hero_transition_ms)||extraSettings.hero_transition_ms<200||extraSettings.hero_transition_ms>5000))return json({error:"La durée de l’animation doit être comprise entre 200 et 5000 ms."},400);
 if(typeof extraSettings.hero_slides!=="undefined"){
  if(!Array.isArray(extraSettings.hero_slides)||extraSettings.hero_slides.length>30)return json({error:"La liste des cadres du carrousel est invalide."},400);
  const usedSlugs=new Set<string>();
  for(const slide of extraSettings.hero_slides){
   if(!slide||typeof slide.id!=="string"||slide.id.length>100||typeof slide.title!=="string"||slide.title.length>300||typeof slide.subtitle!=="undefined"&&(typeof slide.subtitle!=="string"||slide.subtitle.length>160)||typeof slide.category_slug!=="string"||typeof slide.visible!=="undefined"&&typeof slide.visible!=="boolean"||typeof slide.card_image_url!=="string"||slide.card_image_url.length>2048||typeof slide.background_image_url!=="string"||slide.background_image_url.length>2048)return json({error:"Les informations d’un cadre du carrousel sont invalides."},400);
   if(slide.visible!==false){
    if(!slide.title.trim()||!slide.category_slug||!b.categories.some((category:any)=>category.slug===slide.category_slug&&category.visible!==false)||!slide.card_image_url||!slide.background_image_url)return json({error:"Chaque cadre visible doit avoir un titre, une catégorie et ses deux médias."},400);
    if(usedSlugs.has(slide.category_slug))return json({error:"Une catégorie ne peut être utilisée qu’une seule fois dans le carrousel."},400);
    usedSlugs.add(slide.category_slug);
   }
   for(const value of [slide.card_image_url,slide.background_image_url]){
    if(value){try{const url=new URL(value);if(url.protocol!=="https:")throw Error()}catch{return json({error:"Les médias du carrousel doivent utiliser des liens HTTPS valides."},400)}}
   }
  }
 }
 if(JSON.stringify(extraSettings).length>100000)return json({error:"Les réglages Explorer sont trop volumineux. Réduis le nombre d’images ou de textes."},400);
 let cards=Array.isArray(previous.featured_cards)?previous.featured_cards:[];
 if(Object.prototype.hasOwnProperty.call(b,"featured_cards")){
  if(!Array.isArray(b.featured_cards)||b.featured_cards.length>16)return json({error:"Liste des cartes produits invalide."},400);
  const ids:string[]=[];
  for(const card of b.featured_cards){
   if(!card||typeof card.id!=="string"||card.id.length>80||typeof card.product_id!=="string"||(card.product_id!==""&&!/^[0-9a-f-]{36}$/i.test(card.product_id))||typeof card.image_url!=="string"||card.image_url.length>2048||typeof card.title!=="string"||card.title.length>5000||typeof card.subtitle!=="string"||card.subtitle.length>10000||typeof card.visible!=="boolean")return json({error:"Vérifie l’image, le titre et le produit associé à chaque carte."},400);
   if(card.image_url){try{const u=new URL(card.image_url);if(u.protocol!=="https:")throw Error()}catch{return json({error:"Une URL d’image de carte est invalide."},400)}}
   if(card.product_id)ids.push(card.product_id);
  }
  if(new Set(ids).size!==ids.length)return json({error:"Un même produit ne peut être associé qu’à une seule carte."},400);
  if(ids.length){const {data:published,error}=await db().from("emp_products").select("id").in("id",ids).eq("published",true);if(error)return json({error:"Impossible de vérifier les produits associés."},500);const valid=new Set((published||[]).map((x:any)=>x.id));if(ids.some(id=>!valid.has(id)))return json({error:"Un produit associé n’est plus publié. Choisis un autre produit."},400)}
  cards=b.featured_cards;
 }
 const {error}=await db().from("emp_explorer_settings").upsert({id:1,settings:{...previous,...extraSettings,categories:b.categories,featured_cards:cards},updated_at:new Date().toISOString()},{onConflict:"id"});
 if(error){console.error("[explorer-settings]",error);return json({error:"Enregistrement impossible"},500)}
 return json({ok:true});
}
if(p==="admin/explorer/media-upload"&&method==="POST"){if(!(await admin()))return json({error:"Non autorisé"},401);const form=await req.formData(),file=form.get("file");if(!(file instanceof File))return json({error:"Aucun média reçu"},400);const types:Record<string,string>={"image/jpeg":"jpg","image/png":"png","image/webp":"webp","image/avif":"avif","video/mp4":"mp4","video/webm":"webm"};const ext=types[file.type];const max=4194304;if(!ext||file.size<1||file.size>max)return json({error:"Format ou taille du média invalide. Images et vidéos MP4/WebM : 4 Mo maximum."},400);const key=randomUUID()+"."+ext;const {error}=await db().storage.from("explorer-category-assets").upload(key,await file.arrayBuffer(),{contentType:file.type,upsert:false,cacheControl:"31536000"});if(error){console.error("[explorer-media-upload]",error);return json({error:"Impossible d’enregistrer ce média."},500)}const {data}=db().storage.from("explorer-category-assets").getPublicUrl(key);return json({url:data.publicUrl},201)}
if(p==="admin/explorer/image-upload"&&method==="POST"){if(!(await admin()))return json({error:"Non autorisé"},401);const form=await req.formData(),file=form.get("file");if(!(file instanceof File))return json({error:"Aucune image reçue"},400);const allowed=new Set(["image/jpeg","image/png","image/webp","image/avif"]);if(!allowed.has(file.type)||file.size<1||file.size>5*1024*1024)return json({error:"Formats autorisés : JPG, PNG, WEBP ou AVIF, 5 Mo maximum."},400);const ext=({"image/jpeg":"jpg","image/png":"png","image/webp":"webp","image/avif":"avif"} as Record<string,string>)[file.type],key=randomUUID()+"."+ext;const {error}=await db().storage.from("explorer-category-assets").upload(key,await file.arrayBuffer(),{contentType:file.type,upsert:false,cacheControl:"31536000"});if(error){console.error("[explorer-category-upload]",error);return json({error:"Impossible d’enregistrer cette image."},500)}const {data}=db().storage.from("explorer-category-assets").getPublicUrl(key);return json({url:data.publicUrl},201)}
if(p.startsWith("admin/products/")&&p.split("/").length===3){
 const id=p.split("/")[2];
 if(!/^[0-9a-f-]{36}$/i.test(id))return json({error:"Produit introuvable"},404);
 if(!(await admin()))return json({error:"Non autorisé"},401);
 const c=db();
 if(method==="GET"){
  const {data:prod,error}=await c.from("emp_products").select("id,name,description,name_font_family,description_font_family,image_url,preview_image_url,product_images,price_ariary,price_eur_cents,original_price_ariary,original_price_eur_cents,preview_url,published,category_slug,subcategory,is_free,free_label,free_label_color,free_label_font_family,free_label_font_size,delivery_mode,manual_confirmation_message,manual_delivery_eta_minutes,manual_link_expiry_hours").eq("id",id).maybeSingle();
  if(error||!prod)return json({error:"Produit introuvable"},404);
  const {data:links,error:le}=await c.from("emp_download_links").select("id,download_url,position,active").eq("product_id",id).eq("active",true).order("position",{ascending:true});
  if(le)return json({error:"Impossible de charger les liens"},500);
  const {data:manualUrl}=await c.from("emp_product_manual_delivery_urls").select("url").eq("product_id",id).maybeSingle();return json({...prod,manual_delivery_url:manualUrl?.url||"",download_links:(links||[]).map((x:any)=>x.download_url)});
 }
 if(method==="PUT"){
  let b:any;try{b=await req.json()}catch{return json({error:"JSON invalide"},400)}
  const v=productInput.safeParse(b);if(!v.success)return json({error:"Vérifie les champs et les liens de téléchargement"},400);
  const x=v.data;if(!(await validProductCategory(x.category_slug,x.subcategory)))return json({error:"La sous-catégorie ne correspond pas à la catégorie sélectionnée."},400);
  const {data:existing,error:findError}=await c.from("emp_products").select("id").eq("id",id).maybeSingle();
  if(findError||!existing)return json({error:"Produit introuvable"},404);
  const {error:upError}=await c.from("emp_products").update({name:x.name,description:x.description,name_font_family:x.name_font_family,description_font_family:x.description_font_family,image_url:x.image_url,preview_image_url:x.preview_image_url,product_images:x.product_images,is_free:x.is_free,free_label:x.free_label,free_label_color:x.free_label_color,free_label_font_family:x.free_label_font_family,free_label_font_size:x.free_label_font_size,delivery_mode:x.delivery_mode,manual_confirmation_message:x.manual_confirmation_message,manual_delivery_eta_minutes:x.manual_delivery_eta_minutes,manual_link_expiry_hours:x.manual_link_expiry_hours,price_ariary:x.is_free?0:x.price_ariary,price_eur_cents:x.is_free?0:x.price_eur_cents,original_price_ariary:x.is_free?null:(x.original_price_ariary??null),original_price_eur_cents:x.is_free?null:(x.original_price_eur_cents??null),preview_url:x.preview_url,category_slug:x.category_slug||null,subcategory:x.subcategory||null,updated_at:new Date().toISOString()}).eq("id",id);
  if(upError)return json({error:"Modification du produit impossible"},500);
   if(x.delivery_mode==="manual"){const {error:manualError}=await c.from("emp_product_manual_delivery_urls").upsert({product_id:id,url:x.manual_delivery_url,updated_at:new Date().toISOString()},{onConflict:"product_id"});if(manualError)return json({error:"Produit modifié, mais URL privée non enregistrée"},500)}else{const {error:manualDeleteError}=await c.from("emp_product_manual_delivery_urls").delete().eq("product_id",id);if(manualDeleteError)return json({error:"Produit modifié, mais ancienne URL privée non supprimée"},500)}
  const {data:oldLinks,error:oldError}=await c.from("emp_download_links").select("id,position").eq("product_id",id).eq("active",true).order("position",{ascending:true});
  if(oldError)return json({error:"Produit modifié, mais impossible de charger ses liens"},500);
  for(let i=0;i<x.download_links.length;i++){
   const old=oldLinks?.[i];
   const result=old
    ?await c.from("emp_download_links").update({download_url:x.download_links[i],position:i,active:true}).eq("id",old.id)
    :await c.from("emp_download_links").insert({product_id:id,download_url:x.download_links[i],position:i,active:true});
   if(result.error)return json({error:"Produit modifié, mais erreur lors de l'enregistrement des liens"},500);
  }
  const obsolete=(oldLinks||[]).slice(x.download_links.length).map((l:any)=>l.id);
  if(obsolete.length){const {error:deactivateError}=await c.from("emp_download_links").update({active:false}).in("id",obsolete);if(deactivateError)return json({error:"Produit modifié, mais certains anciens liens n'ont pas pu être désactivés"},500)}
  return json({ok:true});
 }
 if(method==="DELETE"){
  const {data:prod,error:findError}=await c.from("emp_products").select("id").eq("id",id).maybeSingle();
  if(findError||!prod)return json({error:"Produit introuvable"},404);
  const {count,error:ordersError}=await c.from("emp_orders").select("id",{count:"exact",head:true}).eq("product_id",id);
  if(ordersError)return json({error:"Impossible de vérifier les commandes associées"},500);
  if((count||0)>0){
   const {error}=await c.from("emp_products").update({published:false,updated_at:new Date().toISOString()}).eq("id",id);
   if(error)return json({error:"Désactivation du produit impossible"},500);
   return json({ok:true,archived:true});
  }
  const {error}=await c.from("emp_products").delete().eq("id",id);
  if(error){
   const {error:archiveError}=await c.from("emp_products").update({published:false,updated_at:new Date().toISOString()}).eq("id",id);
   if(archiveError)return json({error:"Suppression impossible"},500);
   return json({ok:true,archived:true});
  }
  return json({ok:true,archived:false});
 }
 return json({error:"Méthode non autorisée"},405);
}
if(p==="admin/products"&&method==="GET"){if(!(await admin()))return json({error:"Non autorisé"},401);const {data,error}=await db().from("emp_products").select("id,name,published,name_font_family,description_font_family,image_url,preview_image_url,preview_url,category_slug,subcategory,is_free,free_label,free_label_color,free_label_font_family,free_label_font_size").eq("published",true).order("created_at",{ascending:false});if(error)return json({error:"Erreur serveur"},500);return json(data||[])}
if(p==="admin/products"&&method==="POST"){if(!(await admin()))return json({error:"Non autorisé"},401);let b:any;try{b=await req.json()}catch{return json({error:"JSON invalide"},400)}const v=productInput.safeParse(b);if(!v.success)return json({error:"Données invalides"},400);const x=v.data;if(!x.category_slug)return json({error:"Sélectionne une catégorie."},400);if(!(await validProductCategory(x.category_slug,x.subcategory)))return json({error:"La sous-catégorie ne correspond pas à la catégorie sélectionnée."},400);const c=db(),{data:prod,error}=await c.from("emp_products").insert({name:x.name,description:x.description,name_font_family:x.name_font_family,description_font_family:x.description_font_family,image_url:x.image_url,preview_image_url:x.preview_image_url,product_images:x.product_images,is_free:x.is_free,free_label:x.free_label,free_label_color:x.free_label_color,free_label_font_family:x.free_label_font_family,free_label_font_size:x.free_label_font_size,delivery_mode:x.delivery_mode,manual_confirmation_message:x.manual_confirmation_message,manual_delivery_eta_minutes:x.manual_delivery_eta_minutes,manual_link_expiry_hours:x.manual_link_expiry_hours,price_ariary:x.is_free?0:x.price_ariary,price_eur_cents:x.is_free?0:x.price_eur_cents,original_price_ariary:x.is_free?null:(x.original_price_ariary??null),original_price_eur_cents:x.is_free?null:(x.original_price_eur_cents??null),preview_url:x.preview_url,category_slug:x.category_slug,subcategory:x.subcategory||null,published:true}).select("id,name").single();if(error||!prod)return json({error:"Enregistrement impossible"},500);if(x.delivery_mode==="manual"){const {error:manualError}=await c.from("emp_product_manual_delivery_urls").insert({product_id:prod.id,url:x.manual_delivery_url});if(manualError){await c.from("emp_products").delete().eq("id",prod.id);return json({error:"Erreur URL privée"},500)}}if(x.download_links.length){const {error:le}=await c.from("emp_download_links").insert(x.download_links.map((url,i)=>({product_id:prod.id,download_url:url,position:i,active:true})));if(le){await c.from("emp_products").delete().eq("id",prod.id);return json({error:"Erreur liens"},500)}}return json(prod,201)}
if((p==="payments/stripe"||p==="payments/papi")&&method==="POST"){const f=await req.formData(),honeypot=String(f.get("website")||"").trim();if(honeypot)return NextResponse.redirect(new URL("/payment/failed",req.url),303);const fullName=String(f.get("fullName")||"").trim().replace(/\s+/g," "),id=String(f.get("productId")||""),mail=email.safeParse(String(f.get("email")||""));if(fullName.length<2||fullName.length>160||/[\u0000-\u001f\u007f]/.test(fullName)||!/^[0-9a-f-]{36}$/i.test(id)||!mail.success)return NextResponse.redirect(new URL("/payment/failed",req.url),303);const isPapi=p.endsWith("papi"),provider=String(f.get("provider")||""),phone=String(f.get("phoneNumber")||"").trim(),temporaryCode=String(f.get("temporaryCode")||"").trim();if(isPapi&&(!["MVOLA","ORANGE_MONEY","AIRTEL_MONEY"].includes(provider)||!/^[+0-9(). -]{8,24}$/.test(phone)||(provider==="ORANGE_MONEY"&&(!temporaryCode||temporaryCode.length>64))))return NextResponse.redirect(new URL("/payment/failed",req.url),303);try{const currency=p.endsWith("stripe")?"EUR":"AR",country=isPapi?"MG":String(req.headers.get("x-vercel-ip-country")||req.headers.get("cf-ipcountry")||"").toUpperCase(),{p:prod,o}=await order(id,fullName,mail.data,currency,country);if(currency==="EUR"){const s=await stripe().checkout.sessions.create({mode:"payment",customer_email:mail.data,line_items:[{quantity:1,price_data:{currency:"eur",unit_amount:o.amount,product_data:{name:prod.name}}}],metadata:{order_id:o.id,order_number:o.order_number,customer_name:fullName},success_url:new URL(req.url).origin+"/payment/success?session_id={CHECKOUT_SESSION_ID}",cancel_url:new URL(req.url).origin+"/payment/failed"});const {error:sessionSaveError}=await db().from("emp_orders").update({provider_payment_id:s.id}).eq("id",o.id).eq("status","pending");if(sessionSaveError||!s.url)throw Error("Stripe session could not be saved");return NextResponse.redirect(s.url,303)}const e=env();if(!e.papiKey||!e.site)throw Error("Configuration Papi manquante");const body:any={paymentMethod:provider,amount:o.amount,currency:"MGA",reference:o.order_number,description:"Commande "+o.order_number,notificationUrl:e.site+"/api/webhooks/papi",clientName:"Edit Market Pro",payerEmail:mail.data,phoneNumber:phone,lang:"fr"};if(provider==="ORANGE_MONEY")body.temporaryCode=temporaryCode;const res=await fetch("https://app.papi.mg/engine/api/v1/payments",{method:"POST",headers:{"Token":e.papiKey,"Content-Type":"application/json"},body:JSON.stringify(body),cache:"no-store"});if(!res.ok)throw Error("Papi init failed");const payload=await res.json() as any,d=payload.data;if(!d||d.reference!==o.order_number||Number(d.amount)!==Number(o.amount)||d.currency!=="MGA"||d.paymentMethod!==provider||typeof d.notificationToken!=="string"||!d.notificationToken||!["PENDING","SUCCESS","FAILED"].includes(d.paymentStatus))throw Error("Invalid Papi response");const {error:saveError}=await db().from("emp_orders").update({provider_payment_id:d.notificationToken,status:d.paymentStatus==="FAILED"?"failed":"pending"}).eq("id",o.id).eq("status","pending");if(saveError)throw Error("Papi reference could not be saved");if(d.paymentStatus==="FAILED")return NextResponse.redirect(new URL("/payment/failed",req.url),303);return NextResponse.redirect(new URL("/payment/papi/pending?order="+encodeURIComponent(o.id)+"&provider="+encodeURIComponent(provider),req.url),303)}catch{return NextResponse.redirect(new URL("/payment/failed",req.url),303)}}
if(p==="webhooks/stripe"&&method==="POST"){const raw=await req.text(),sig=req.headers.get("stripe-signature");if(!sig||!env().stripeHook)return json({error:"signature required"},400);let ev;try{ev=stripe().webhooks.constructEvent(raw,sig,env().stripeHook)}catch{return json({error:"invalid signature"},400)}if(ev.type==="checkout.session.completed"){const s=ev.data.object as any;if(s.payment_status==="paid"&&s.mode==="payment"&&s.metadata?.order_id){const {data:o}=await db().from("emp_orders").select("id,amount,currency,payment_provider,provider_payment_id,customer_name,customer_email,status").eq("id",s.metadata.order_id).maybeSingle();const paidAmount=Number(s.amount_total),paidCurrency=String(s.currency||"").toUpperCase(),mail=String(s.customer_details?.email||s.customer_email||"").toLowerCase(),pi=typeof s.payment_intent==="string"?s.payment_intent:s.payment_intent?.id||s.id;if(!o||!(o.status==="pending"||o.status==="paid")||o.payment_provider!=="stripe"||o.currency!=="EUR"||paidCurrency!=="EUR"||paidAmount!==Number(o.amount)||mail!==String(o.customer_email).toLowerCase()||String(s.metadata?.customer_name||"")!==String(o.customer_name||"")||(o.status==="pending"&&String(o.provider_payment_id||"")!==String(s.id))||(o.status==="paid"&&String(o.provider_payment_id||"")!==String(pi)))return json({error:"payment mismatch"},400);const done=await paid(o.id,String(pi),"stripe",ev.id);if(done){const {data:pr}=await db().from("emp_products").select("name").eq("id",done.o.product_id).single();await receiptOnce(done.o,String(pr?.name||"Produit").replace(/<[^>]*>/g,"").trim()||"Produit",done.t,"Stripe")}}}return json({received:true})}
if(p==="webhooks/papi"&&method==="POST"){const raw=await req.text(),header=req.headers.get("x-papi-signature")||"",parts=header.split(",").map(x=>x.trim().split("=",2)),ts=parts.find(x=>x[0]==="t")?.[1]||"",sigs=parts.filter(x=>x[0]==="v1").map(x=>x[1]);if(!env().papiHook||!/^\d+$/.test(ts)||Math.abs(Math.floor(Date.now()/1000)-Number(ts))>300||!sigs.length)return json({error:"invalid signature"},401);const expected=createHmac("sha256",env().papiHook).update(ts+"."+raw).digest();let valid=false;for(const sig of sigs){if(/^[0-9a-f]{64}$/.test(sig)){const b=Buffer.from(sig,"hex");if(b.length===expected.length&&timingSafeEqual(expected,b))valid=true}}if(!valid)return json({error:"invalid signature"},401);let d:any;try{d=JSON.parse(raw)}catch{return json({error:"invalid payload"},400)}const status=String(d.paymentStatus||"").toUpperCase(),ref=String(d.merchantPaymentReference||""),notificationToken=String(d.notificationToken||""),paymentRef=String(d.paymentReference||""),currency=String(d.currency||"").toUpperCase(),method=String(d.paymentMethod||"").toUpperCase();if(!["SUCCESS","FAILED","PENDING"].includes(status))return json({error:"unsupported payment status"},400);if(!ref||!notificationToken||!paymentRef)return json({error:"missing payment fields"},400);if(currency!=="MGA"||!["MVOLA","AIRTEL_MONEY","ORANGE_MONEY"].includes(method))return json({error:"unsupported payment"},401);const c=db(),{data:o}=await c.from("emp_orders").select("id,order_number,provider_payment_id,amount,payment_provider,status,currency").eq("order_number",ref).eq("payment_provider","papi").maybeSingle();if(!o||!["pending","paid"].includes(o.status)||o.currency!=="AR"||!equal(String(o.provider_payment_id||""),notificationToken)||Number(d.amount)!==Number(o.amount))return json({error:"payment mismatch"},401);if(status==="PENDING")return json({received:true});if(status==="FAILED"){if(o.status==="pending"){const {error:updateError}=await c.from("emp_orders").update({status:"failed"}).eq("id",o.id).eq("status","pending");if(updateError)return json({error:"order update failed"},500)}return json({received:true})}const done=await paid(o.id,notificationToken,"papi",paymentRef);if(done){const {error:transactionError}=await db().from("emp_orders").update({provider_transaction_id:paymentRef}).eq("id",o.id).eq("status","paid");if(transactionError)return json({error:"transaction reference could not be saved"},500);const {data:pr}=await db().from("emp_products").select("name").eq("id",done.o.product_id).single();await receiptOnce(done.o,pr?.name||"Produit",done.t,"Papi.mg — "+(method==="MVOLA"?"MVola":method==="ORANGE_MONEY"?"Orange Money":"Airtel Money"))}return json({received:true})}
if(p==="downloads/free/start"&&method==="POST"){
 let b:any;try{b=await req.json()}catch{return json({error:"Requête invalide"},400)}
 const productId=String(b.productId||"");if(!/^[0-9a-f-]{36}$/i.test(productId))return json({error:"Produit invalide."},400);
 const {data:product,error:productError}=await db().from("emp_products").select("id,is_free,published").eq("id",productId).maybeSingle();
 if(productError||!product||product.published!==true||product.is_free!==true)return json({error:"Ce produit gratuit n’est pas disponible."},404);
 const token=randomBytes(32).toString("base64url");
 const {error}=await db().from("emp_free_download_tokens").insert({product_id:productId,token_hash:hash(token),expires_at:new Date(Date.now()+30*60*1000).toISOString()});
 if(error){console.error("[free-download-start]",error);return json({error:"Impossible de préparer le téléchargement. Réessaie."},503)}
 return json({url:"/telecharger?freeToken="+encodeURIComponent(token)},201);
}
return json({error:"Not found"},404)}
export async function GET(r:NextRequest,{params}:{params:Promise<{path:string[]}>}){return dispatch(r,(await params).path)}
export async function POST(r:NextRequest,{params}:{params:Promise<{path:string[]}>}){return dispatch(r,(await params).path)}
export async function PUT(r:NextRequest,{params}:{params:Promise<{path:string[]}>}){return dispatch(r,(await params).path)}
export async function DELETE(r:NextRequest,{params}:{params:Promise<{path:string[]}>}){return dispatch(r,(await params).path)}
