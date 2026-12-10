import {NextRequest,NextResponse} from "next/server";
import {randomUUID} from "node:crypto";
import {admin,db,json} from "@/lib/server";
export const runtime="nodejs";
export async function POST(req:NextRequest){
 if(!(await admin()))return json({error:"Non autorisé"},401);
 const form=await req.formData(),file=form.get("file");
 if(!(file instanceof File))return json({error:"Aucune image reçue."},400);
 const allowed=new Set(["image/jpeg","image/png","image/webp","image/avif"]);
 if(!allowed.has(file.type)||file.size<1||file.size>5*1024*1024)return json({error:"Formats autorisés : JPG, PNG, WEBP ou AVIF, 5 Mo maximum."},400);
 const ext=({"image/jpeg":"jpg","image/png":"png","image/webp":"webp","image/avif":"avif"} as Record<string,string>)[file.type];
 const key=randomUUID()+"."+ext;
 const {error}=await db().storage.from("homepage-assets").upload(key,await file.arrayBuffer(),{contentType:file.type,upsert:false,cacheControl:"31536000"});
 if(error){console.error("[homepage-image-upload]",error);return json({error:"Impossible d’enregistrer cette image."},500)}
 const {data}=db().storage.from("homepage-assets").getPublicUrl(key);
 return NextResponse.json({url:data.publicUrl},{status:201,headers:{"Cache-Control":"no-store"}});
}
