import {db,hash} from "@/lib/server";
export const dynamic="force-dynamic";
export const revalidate=0;
export default async function Download({params}:{params:Promise<{token:string}>}){
 const {token}=await params;
 if(!/^[A-Za-z0-9_-]{40,60}$/.test(token))return <Expired/>;
 const c=db(),{data:t}=await c.from("emp_download_tokens").select("order_id,expires_at,revoked_at,emp_orders!inner(status,product_id)").eq("token_hash",hash(token)).maybeSingle();
 if(!t||t.revoked_at||(t.expires_at&&new Date(t.expires_at)<new Date())||(t.emp_orders as any).status!=="paid")return <Expired/>;
 const productId=(t.emp_orders as any).product_id;
 const {data:ls}=await c.from("emp_download_links").select("id,position").eq("product_id",productId).eq("active",true).order("position");
 const {data:us}=await c.from("emp_download_usages").select("download_link_id").eq("order_id",t.order_id);
 const used=new Set((us||[]).map(x=>x.download_link_id)),available=(ls||[]).filter(x=>!used.has(x.id));
 if(!available.length)return <main className="wrap"><header className="top"><b>EDIT MARKET PRO</b></header><section className="hero"><div className="panel status-card"><div className="status-mark">✓</div><h1>Téléchargements utilisés</h1><p>Tous les liens de cette commande ont déjà été utilisés. Si vous rencontrez un problème, contactez notre support.</p><a className="btn secondary" href="mailto:editmarketpronew@gmail.com">Contacter le support</a></div></section></main>;
 return <main className="wrap"><header className="top"><b>EDIT MARKET PRO</b><span className="muted">Espace de téléchargement sécurisé</span></header><section className="hero"><div className="panel download-card"><div className="status-mark">✓</div><p className="muted">PAIEMENT CONFIRMÉ</p><h1>Votre achat est prêt.</h1><p className="muted">Chaque lien est personnel. Après le premier clic, vous disposez de 24 heures pour ouvrir à nouveau votre page de téléchargement si nécessaire.</p><div style={{marginTop:24}}>{available.map((l,i)=><div className="download-item" key={l.id}><div><b>Fichier {i+1}</b><div className="muted">Lien sécurisé · Utilisation unique</div></div><form method="post" action={"/api/download/"+token+"/"+l.id}><button className="btn">Télécharger <span aria-hidden="true">↓</span></button></form></div>)}</div><p className="muted">Si la page externe ne s’ouvre pas correctement, revenez ici et réessayez pendant les 24 heures suivant votre premier clic.</p></div></section></main>;
}
function Expired(){return <main className="wrap"><header className="top"><b>EDIT MARKET PRO</b></header><section className="hero"><div className="panel status-card"><div className="status-mark failed">×</div><h1>Lien indisponible</h1><p>Ce lien est invalide, expiré ou a déjà été utilisé. Si vous avez besoin d'aide, contactez notre support.</p><a className="btn secondary" href="mailto:editmarketpronew@gmail.com">Contacter le support</a></div></section></main>}
