import {NextRequest,NextResponse} from "next/server";
import {createServerClient} from "@supabase/ssr";
export async function middleware(request:NextRequest){
 const forwarded=request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim().toLowerCase();
 if(forwarded==="http"){const secureUrl=request.nextUrl.clone();secureUrl.protocol="https:";return NextResponse.redirect(secureUrl,308)}
 let response=NextResponse.next({request});
 const url=(process.env.SUPABASE_URL||"").replace(/\/rest\/v1\/?$/i,"").replace(/\/+$/,"");
 const key=process.env.SUPABASE_ANON_KEY||process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY||process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY||process.env.SUPABASE_PUBLISHABLE_KEY;
 const path=request.nextUrl.pathname;
 if(path==="/admin/login"){
  const target=request.nextUrl.clone();
  target.pathname="/admin";
  target.search="";
  const redirect=NextResponse.redirect(target,308);
  redirect.headers.set("Cache-Control","no-store, no-cache, must-revalidate, private");
  return redirect;
 }
 const adminPage=path.startsWith("/admin/");
 if(adminPage&&(!url||!key)){const target=request.nextUrl.clone();target.pathname="/admin";target.search="";const redirect=NextResponse.redirect(target);redirect.headers.set("Cache-Control","no-store, no-cache, must-revalidate, private");redirect.headers.set("Pragma","no-cache");redirect.headers.set("Expires","0");return redirect}
 if(url&&key){
  const supabase=createServerClient(url,key,{cookies:{getAll(){return request.cookies.getAll()},setAll(values){values.forEach(({name,value})=>request.cookies.set(name,value));response=NextResponse.next({request});values.forEach(({name,value,options})=>response.cookies.set(name,value,options))}}});
  if(adminPage){
   const {data,error}=await supabase.auth.getUser();
   let authorized=!error&&data.user?.email?.toLowerCase()==="editmarketpronew@gmail.com";
   if(authorized){
    const [{data:aal,error:aalError},{data:factors,error:factorError}]=await Promise.all([supabase.auth.mfa.getAuthenticatorAssuranceLevel(),supabase.auth.mfa.listFactors()]);
    authorized=!aalError&&!factorError&&aal?.currentLevel==="aal2"&&(factors?.totp||[]).some((factor:any)=>factor.status==="verified");
   }
   if(!authorized){const target=request.nextUrl.clone();target.pathname="/admin";target.search="";const redirect=NextResponse.redirect(target);redirect.headers.set("Cache-Control","no-store, no-cache, must-revalidate, private");redirect.headers.set("Pragma","no-cache");redirect.headers.set("Expires","0");return redirect}
  }else{await supabase.auth.getUser()}
 }
 if(path==="/admin"||adminPage||path.startsWith("/api/admin/")){
  response.headers.set("Cache-Control","no-store, no-cache, must-revalidate, private");
  response.headers.set("Pragma","no-cache");
  response.headers.set("Expires","0");
  response.headers.set("Vary","Cookie");
 }
 response.headers.set("Strict-Transport-Security","max-age=63072000; includeSubDomains; preload");
 response.headers.set("X-Content-Type-Options","nosniff");
 response.headers.set("X-Frame-Options","SAMEORIGIN");
 response.headers.set("Referrer-Policy","strict-origin-when-cross-origin");
 response.headers.set("Permissions-Policy","camera=(), microphone=(), geolocation=()");
 return response;
}
export const config={matcher:["/((?!_next/static|_next/image|favicon.ico).*)"]};