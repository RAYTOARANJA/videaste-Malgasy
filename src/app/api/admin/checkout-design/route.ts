import {NextRequest,NextResponse} from "next/server";
import {admin,db} from "@/lib/server";
import {z} from "zod";
export const dynamic="force-dynamic";
const image=z.string().trim().max(2048).refine(v=>!v||/^https?:\/\//i.test(v),"URL d’image invalide.");
const section=z.object({
 title:z.string().trim().max(180).optional(),
 description:z.string().trim().max(1200).optional(),
 instructions:z.string().trim().max(1200).optional(),
 buttonText:z.string().trim().max(80).optional(),
 imageUrl:image.optional(),
 backgroundColor:z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
 cardColor:z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
 textColor:z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
 accentColor:z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
 logos:z.record(z.string(),image).optional()
}).strict();
const safeFont=z.enum(["Inter","Poppins","Montserrat","Playfair Display","Roboto","Lora"]);
const cardSetting=z.object({logoUrl:z.string().trim().max(2048).refine(v=>!v||/^https:\/\//i.test(v),"URL de logo HTTPS invalide."),videoUrl:z.string().trim().max(2048).refine(v=>!v||(()=>{try{const u=new URL(v);if(u.protocol!=="https:"&&u.protocol!=="http:")return false;const h=u.hostname.toLowerCase().replace(/^www\./,"");return ["youtube.com","m.youtube.com","youtu.be","youtube-nocookie.com","vimeo.com","player.vimeo.com"].includes(h)||/\.(mp4|webm|ogg|mov|m3u8)$/i.test(u.pathname)}catch{return false}})(),"Lien vidéo invalide."),titleColor:z.string().regex(/^#[0-9a-fA-F]{6}$/),subtitleColor:z.string().regex(/^#[0-9a-fA-F]{6}$/),fontFamily:safeFont}).strict();
const cardSettings=z.object({stripe:cardSetting,papi:cardSetting}).strict();
const paymentVideos=z.object({stripe:z.string().max(2048),mvola:z.string().max(2048),orange:z.string().max(2048),airtel:z.string().max(2048)}).optional();
const schema=z.object({payment:section,success:section,download:section,cardSettings,paymentVideos}).strict();
const defaults={payment:{title:"Choisis ton service Mobile Money",description:"Paiement sécurisé · Choisis ton opérateur",buttonText:"Continuer avec",backgroundColor:"#080d1b",cardColor:"#11182b",textColor:"#ffffff",accentColor:"#8b9cff",logos:{MVOLA:"",ORANGE_MONEY:"",AIRTEL_MONEY:""}},success:{title:"Paiement confirmé",description:"Merci pour votre achat. Votre téléchargement est prêt.",imageUrl:"",buttonText:"Accéder au téléchargement",accentColor:"#65d6a6"},download:{title:"Votre achat est prêt.",description:"Retrouvez ci-dessous vos liens de téléchargement.",instructions:"Cliquez sur le bouton pour récupérer votre fichier.",imageUrl:"",buttonText:"Télécharger",accentColor:"#8b9cff"}};
export async function GET(){if(!(await admin()))return NextResponse.json({error:"Non autorisé"},{status:401});const {data,error}=await db().from("emp_checkout_design_settings").select("settings").eq("id",1).maybeSingle();if(error)return NextResponse.json({error:"Impossible de charger les réglages."},{status:500});return NextResponse.json({...defaults,...(data?.settings||{}),cardSettings:(data?.settings as {cardSettings?:unknown}|null)?.cardSettings||{stripe:{videoUrl:"",logoUrl:"",titleColor:"#ffffff",subtitleColor:"#ffffff",fontFamily:"Inter"},papi:{videoUrl:"",logoUrl:"",titleColor:"#ffffff",subtitleColor:"#ffffff",fontFamily:"Inter"}},paymentVideos:(data?.settings as {paymentVideos?:unknown}|null)?.paymentVideos||{stripe:"",mvola:"",orange:"",airtel:""}},{headers:{"Cache-Control":"no-store"}})}
export async function PUT(req:NextRequest){if(!(await admin()))return NextResponse.json({error:"Non autorisé"},{status:401});let body:unknown;try{body=await req.json()}catch{return NextResponse.json({error:"Données invalides."},{status:400})}const parsed=schema.safeParse(body);if(!parsed.success)return NextResponse.json({error:"Vérifie les champs et les liens d’images."},{status:400});const client=db();const {data:existing}=await client.from("emp_checkout_design_settings").select("settings").eq("id",1).maybeSingle();const nextSettings={...parsed.data,...(parsed.data.paymentVideos?{}:{paymentVideos:(existing?.settings as {paymentVideos?:unknown}|null)?.paymentVideos||{stripe:"",mvola:"",orange:"",airtel:""}})};const {error}=await client.from("emp_checkout_design_settings").upsert({id:1,settings:nextSettings,updated_at:new Date().toISOString()},{onConflict:"id"});if(error)return NextResponse.json({error:"Enregistrement impossible."},{status:500});return NextResponse.json({ok:true})}
