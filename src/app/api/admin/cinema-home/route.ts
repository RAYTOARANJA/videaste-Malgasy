import {NextRequest,NextResponse} from "next/server";
import {admin,db,json} from "@/lib/server";
import {z} from "zod";
export const dynamic="force-dynamic";
const navItem=z.object({label:z.string().trim().min(1).max(80),href:z.string().trim().max(2048)});
const cinemaSchema=z.object({
 video_url:z.string().trim().max(2048).default(""),
 fallback_image_url:z.string().trim().max(2048).default(""),
 title_image_url:z.string().trim().max(2048).default(""),
 title_text:z.string().trim().max(160).default("Votre univers créatif"),
 description:z.string().trim().max(240).default(""),
 match_text:z.string().trim().max(80).default(""),
 year_text:z.string().trim().max(20).default(""),
 play_label:z.string().trim().max(80).default("Play now"),
 play_href:z.string().trim().max(2048).default("/explore"),
 favorite_href:z.string().trim().max(2048).default(""),
 avatar_url:z.string().trim().max(2048).default(""),
 nav_items:z.array(navItem).length(4).default([{label:"Home",href:"/"},{label:"Movies",href:"/explore"},{label:"TV Shows",href:"/explore"},{label:"My Library",href:"/admin"}]),
 genres:z.array(z.string().trim().max(40)).max(3).default(["Animation","Action","Adventure"])
});
export async function GET(){
 if(!(await admin()))return json({error:"Non autorisé"},401);
 const {data,error}=await db().from("emp_homepage_settings").select("settings").eq("id",1).single();
 if(error)return json({error:"Impossible de charger les réglages."},500);
 return NextResponse.json(data?.settings?.cinema_home||{},{headers:{"Cache-Control":"no-store"}});
}
export async function PUT(req:NextRequest){
 if(!(await admin()))return json({error:"Non autorisé"},401);
 let body:unknown;try{body=await req.json()}catch{return json({error:"Données invalides."},400)}
 const parsed=cinemaSchema.safeParse(body);
 if(!parsed.success)return json({error:"Vérifie les champs de personnalisation."},400);
 const client=db();
 const {data:row,error:readError}=await client.from("emp_homepage_settings").select("settings").eq("id",1).single();
 if(readError)return json({error:"Impossible de lire les réglages existants."},500);
 const settings={...(row?.settings||{}),cinema_home:parsed.data};
 const {error}=await client.from("emp_homepage_settings").update({settings,updated_at:new Date().toISOString()}).eq("id",1);
 if(error)return json({error:"Enregistrement impossible."},500);
 return json({ok:true});
}
