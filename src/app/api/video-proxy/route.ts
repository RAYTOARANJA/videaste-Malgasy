import {NextRequest,NextResponse} from "next/server";

export const runtime="edge";
export const dynamic="force-dynamic";

const ALLOWED_HOSTS=new Set(["cms-public-artifacts.motionarray.com"]);
function proxyUrl(url:string){return "/api/video-proxy?url="+encodeURIComponent(url)}

export async function GET(request:NextRequest){
 const raw=request.nextUrl.searchParams.get("url");
 if(!raw)return NextResponse.json({error:"URL vidéo manquante."},{status:400});
 let target:URL;
 try{target=new URL(raw)}catch{return NextResponse.json({error:"URL vidéo invalide."},{status:400})}
 if(target.protocol!=="https:"||!ALLOWED_HOSTS.has(target.hostname.toLowerCase()))return NextResponse.json({error:"Hôte vidéo non autorisé."},{status:403});
 try{
  const headers=new Headers();
  const range=request.headers.get("range");if(range)headers.set("range",range);
  const upstream=await fetch(target.toString(),{method:"GET",headers,redirect:"follow",cache:"no-store",signal:AbortSignal.timeout(25000)});
  if(!upstream.ok)return new NextResponse("Source vidéo indisponible.",{status:upstream.status});
  const finalUrl=new URL(upstream.url||target.toString());
  if(!ALLOWED_HOSTS.has(finalUrl.hostname.toLowerCase()))return new NextResponse("Redirection vidéo non autorisée.",{status:502});
  const isPlaylist=/\.m3u8(?:$|\?)/i.test(target.pathname);
  const responseHeaders=new Headers();
  const cachePolicy = request.headers.has("range") ? "private, no-store" : isPlaylist ? "public, max-age=30, s-maxage=30, stale-while-revalidate=120" : "public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800, immutable";
  responseHeaders.set("Cache-Control", cachePolicy);
  responseHeaders.set("Vercel-CDN-Cache-Control", cachePolicy);
  responseHeaders.set("Access-Control-Allow-Origin","*");
  if(isPlaylist){
   let body=await upstream.text();
   body=body.split(/\r?\n/).map(line=>{
    const trimmed=line.trim();
    if(!trimmed)return line;
    if(trimmed.startsWith("#")){
     return line.replace(/URI="([^"]+)"/g,(_match,uri:string)=>'URI="'+proxyUrl(new URL(uri,finalUrl).toString())+'"');
    }
    return proxyUrl(new URL(trimmed,finalUrl).toString());
   }).join("\n");
   responseHeaders.set("Content-Type","application/vnd.apple.mpegurl; charset=utf-8");
   return new NextResponse(body,{status:200,headers:responseHeaders});
  }
  responseHeaders.set("Content-Type",upstream.headers.get("content-type")||"video/mp2t");
  const contentLength=upstream.headers.get("content-length");if(contentLength)responseHeaders.set("Content-Length",contentLength);
  const contentRange=upstream.headers.get("content-range");if(contentRange)responseHeaders.set("Content-Range",contentRange);
  responseHeaders.set("Accept-Ranges","bytes");
  return new NextResponse(upstream.body,{status:upstream.status,headers:responseHeaders});
 }catch{return new NextResponse("Impossible de charger la vidéo distante.",{status:502})}
}
