import {db,hash} from "@/lib/server";
import DownloadLinks from "@/components/DownloadLinks";
export const dynamic="force-dynamic";
export const revalidate=0;

export default async function Download({params}:{params:Promise<{token:string}>}){
 const {token}=await params;
 if(!/^[A-Za-z0-9_-]{40,60}$/.test(token))return <Unavailable/>;
 const c=db();
 const {data:t,error:tokenError}=await c.from("emp_download_tokens")
  .select("order_id,emp_orders!inner(status)")
  .eq("token_hash",hash(token)).maybeSingle();
 if(tokenError||!t||(t.emp_orders as any).status!=="paid")return <Unavailable/>;

 const orderId=t.order_id;
 const [{data:links,error:linksError},{data:consumed,error:consumedError}]=await Promise.all([
  c.from("emp_order_download_links").select("link_id,position,download_url")
   .eq("order_id",orderId).order("position",{ascending:true}),
  c.from("emp_download_link_consumptions").select("link_id").eq("order_id",orderId)
 ]);
 if(linksError||consumedError)return <Unavailable/>;
 const used=new Set((consumed||[]).map((item:any)=>item.link_id));
 const available=(links||[]).filter((link:any)=>{
  try {const url=new URL(link.download_url);return !used.has(link.link_id)&&(url.protocol==="https:"||url.protocol==="http:")}
  catch{return false}
 });
 if(!available.length)return <Unavailable completed={used.size>0}/>;
 const {data:designRow}=await c.from("emp_checkout_design_settings").select("settings").eq("id",1).maybeSingle();
 const successDesign=designRow?.settings?.success||{};
 const downloadDesign=designRow?.settings?.download||{};

 return <main className="wrap">
  <header className="top"><b>EDIT MARKET PRO</b><span className="muted">Téléchargement de votre achat</span></header>
  <section className="hero"><div className="panel download-card" style={{borderColor:downloadDesign.accentColor||undefined}}>
   <div className="status-mark" style={{color:successDesign.accentColor||undefined}}>✓</div><p className="muted">PAIEMENT CONFIRMÉ</p><h2 style={{color:successDesign.accentColor||undefined}}>{successDesign.title||"Paiement confirmé"}</h2><p>{successDesign.description||"Merci pour votre achat. Votre téléchargement est prêt."}</p>{successDesign.imageUrl?<img src={successDesign.imageUrl} alt="Illustration de confirmation" style={{display:"block",maxWidth:220,maxHeight:150,objectFit:"contain",margin:"18px auto"}}/>:null}<h1>{downloadDesign.title||"Votre achat est prêt."}</h1>
   <p className="muted">{downloadDesign.description||"Retrouvez ci-dessous vos liens de téléchargement."}</p>{downloadDesign.imageUrl?<img src={downloadDesign.imageUrl} alt="Illustration de téléchargement" style={{display:"block",maxWidth:220,maxHeight:150,objectFit:"contain",margin:"18px auto"}}/>:null}<p className="muted">{downloadDesign.instructions||"Chaque lien peut être utilisé une seule fois. Le fichier s’ouvrira dans un nouvel onglet."}</p>
   <DownloadLinks token={token} links={available.map((link:any)=>({id:link.link_id,position:link.position}))} buttonLabel={downloadDesign.buttonText||"Télécharger"}/>
  </div></section>
 </main>;
}

function Unavailable({completed=false}:{completed?:boolean}){
 return <main className="wrap"><header className="top"><b>EDIT MARKET PRO</b></header><section className="hero"><div className="panel status-card"><div className="status-mark failed">×</div><h1>{completed?"Téléchargements terminés":"Lien indisponible"}</h1><p>{completed?"Tous les liens de téléchargement de cette commande ont déjà été utilisés. Pour obtenir un nouvel accès, une nouvelle commande est nécessaire.":"Cette page de téléchargement est invalide ou la commande n’est pas confirmée. Si vous avez besoin d'aide, contactez notre support."}</p><a className="btn secondary" href="mailto:editmarketpronew@gmail.com">Contacter le support</a></div></section></main>
}
