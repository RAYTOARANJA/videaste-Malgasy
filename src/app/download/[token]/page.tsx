import {db,hash} from "@/lib/server";
export const dynamic="force-dynamic";
export const revalidate=0;

export default async function Download({params}:{params:Promise<{token:string}>}){
 const {token}=await params;
 if(!/^[A-Za-z0-9_-]{40,60}$/.test(token))return <Unavailable/>;
 const c=db();
 const {data:t,error:tokenError}=await c.from("emp_download_tokens")
  .select("order_id,emp_orders!inner(status,product_id)")
  .eq("token_hash",hash(token)).maybeSingle();
 if(tokenError||!t||(t.emp_orders as any).status!=="paid")return <Unavailable/>;

 const productId=(t.emp_orders as any).product_id;
 const {data:links,error:linksError}=await c.from("emp_download_links")
  .select("id,download_url,position").eq("product_id",productId)
  .eq("active",true).order("position",{ascending:true});
 const available=(links||[]).filter((link)=> {
  try { const url=new URL(link.download_url); return url.protocol==="https:"||url.protocol==="http:"; }
  catch { return false; }
 });
 if(linksError||!available.length)return <main className="wrap"><header className="top"><b>EDIT MARKET PRO</b></header><section className="hero"><div className="panel status-card"><div className="status-mark failed">!</div><h1>Lien de téléchargement indisponible</h1><p>Le lien du fichier n’est pas disponible pour le moment. Contactez notre support.</p><a className="btn secondary" href="mailto:editmarketpronew@gmail.com">Contacter le support</a></div></section></main>;

 return <main className="wrap">
  <header className="top"><b>EDIT MARKET PRO</b><span className="muted">Téléchargement de votre achat</span></header>
  <section className="hero"><div className="panel download-card">
   <div className="status-mark">✓</div><p className="muted">PAIEMENT CONFIRMÉ</p><h1>Votre achat est prêt.</h1>
   <p className="muted">Cliquez sur le bouton pour ouvrir directement votre lien de téléchargement.</p>
   <div style={{marginTop:24}}>{available.map((link,i)=><div className="download-item" key={link.id}>
    <div><b>Fichier {i+1}</b><div className="muted">Lien de téléchargement</div></div>
    <a className="btn" href={link.download_url} target="_blank" rel="noopener noreferrer">Télécharger <span aria-hidden="true">↓</span></a>
   </div>)}</div>
  </div></section>
 </main>;
}

function Unavailable(){return <main className="wrap"><header className="top"><b>EDIT MARKET PRO</b></header><section className="hero"><div className="panel status-card"><div className="status-mark failed">×</div><h1>Lien indisponible</h1><p>Cette page de téléchargement est invalide ou la commande n’est pas confirmée. Si vous avez besoin d'aide, contactez notre support.</p><a className="btn secondary" href="mailto:editmarketpronew@gmail.com">Contacter le support</a></div></section></main>}
