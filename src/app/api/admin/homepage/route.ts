import {NextRequest,NextResponse} from "next/server";
import {admin,db,json} from "@/lib/server";
import {z} from "zod";
export const dynamic="force-dynamic";
const settingsSchema=z.object({
 nav_explore:z.string().trim().max(10000),nav_products:z.string().trim().max(10000),nav_label_explore:z.string().trim().max(100).default("Découvrir"),nav_label_products:z.string().trim().max(100).default("Studio"),nav_label_categories:z.string().trim().max(100).default("Collections"),nav_label_new:z.string().trim().max(100).default("Nouveau"),
 search_placeholder:z.string().trim().max(10000),search_button:z.string().trim().max(10000),category_label:z.string().trim().max(10000),
 eyebrow:z.string().trim().max(10000),hero_title:z.string().trim().min(1).max(10000),hero_highlight:z.string().trim().max(10000),
 hero_description:z.string().trim().max(20000),hero_cta:z.string().trim().max(10000),
 section_eyebrow:z.string().trim().max(10000),section_title:z.string().trim().max(10000),section_description:z.string().trim().max(20000),
 floating_tag:z.string().trim().max(10000),footer_note:z.string().trim().max(20000),
 product_view_label:z.string().trim().max(10000),empty_heading:z.string().trim().max(10000),empty_description:z.string().trim().max(20000),
 hero_background_video_url:z.string().trim().max(2048).default(""),
 feature_cards:z.array(z.object({title:z.string().trim().max(10000),description:z.string().trim().max(20000),media_url:z.string().trim().max(2048)})).length(3).default([{title:"Process Automation",description:"",media_url:""},{title:"Performance Analytics",description:"",media_url:""},{title:"Creative Strategy",description:"",media_url:""}]),
 section_order:z.array(z.enum(["logo_strip","showcase","gallery","categories","promos","software","secondary_media","editorial","marquee","signature"])).max(10).optional().default(["logo_strip","showcase","gallery","categories","promos","software","secondary_media","editorial","marquee","signature"]),
 hero_images:z.array(z.string().trim().max(2048)).length(3),featured_product_ids:z.array(z.string().uuid()).max(24),animations:z.boolean(),logo_strip_items:z.array(z.object({id:z.string().max(100),title:z.string().trim().max(10000),description:z.string().trim().max(20000).optional(),media_url:z.string().trim().max(2048),href:z.string().trim().max(2048).optional(),logo_url:z.string().trim().max(2048).optional(),slug:z.string().trim().max(100).optional(),format:z.enum(["portrait","landscape"]).optional()})).max(30).optional().default([]),
 showcase_video_url:z.string().trim().max(2048).optional().default(""),
 video_gallery_items:z.array(z.object({id:z.string().max(100),title:z.string().trim().max(10000),description:z.string().trim().max(20000).optional(),media_url:z.string().trim().max(2048),href:z.string().trim().max(2048).optional()})).max(30).optional().default([]),
 homepage_category_cards:z.array(z.object({id:z.string().max(100),title:z.string().trim().max(10000),description:z.string().trim().max(20000).optional(),media_url:z.string().trim().max(2048),href:z.string().trim().max(2048).optional(),logo_url:z.string().trim().max(2048).optional(),slug:z.string().trim().max(100).optional(),format:z.enum(["portrait","landscape"])})).max(40).optional().default([]),
 promo_cards:z.array(z.object({id:z.string().max(100),title:z.string().trim().max(10000),description:z.string().trim().max(20000).optional(),media_url:z.string().trim().max(2048),href:z.string().trim().max(2048).optional()})).max(30).optional().default([]),
 software_cards:z.array(z.object({id:z.string().max(100),title:z.string().trim().max(10000),description:z.string().trim().max(20000).optional(),media_url:z.string().trim().max(2048),href:z.string().trim().max(2048).optional(),logo_url:z.string().trim().max(2048).optional()})).max(30).optional().default([]),
 secondary_media_url:z.string().trim().max(2048).optional().default(""),
 marquee_text:z.string().trim().max(20000).optional().default(""),
 signature_text:z.string().trim().max(10000).optional().default("Edit Market Pro"),
});
export async function GET(){
 if(!(await admin()))return json({error:"Non autorisé"},401);
 const {data,error}=await db().from("emp_homepage_settings").select("settings").eq("id",1).maybeSingle();
 if(error)return json({error:"Impossible de charger le design."},500);
 return NextResponse.json(data?.settings||{},{headers:{"Cache-Control":"no-store"}});
}
export async function PUT(req:NextRequest){
 if(!(await admin()))return json({error:"Non autorisé"},401);
 let body:unknown;try{body=await req.json()}catch{return json({error:"Données invalides."},400)}
 const parsed=settingsSchema.safeParse(body);
 if(!parsed.success)return json({error:"Vérifie les champs du design."},400);
 const client=db();
 const {data:row,error:readError}=await client.from("emp_homepage_settings").select("settings").eq("id",1).maybeSingle();
 if(readError){console.error("[homepage-settings-read]",readError);return json({error:"Impossible de préserver les autres réglages de l’accueil."},500)}
 const settings={...(row?.settings||{}),...parsed.data};
 const {error}=await client.from("emp_homepage_settings").upsert({id:1,settings,updated_at:new Date().toISOString()},{onConflict:"id"});
 if(error){console.error("[homepage-settings]",error);return json({error:"Enregistrement impossible."},500)}
 return json({ok:true});
}
