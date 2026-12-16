import {db, hash} from "@/lib/server";
import DownloadExperience from "@/components/DownloadExperience";
import DownloadRobotVerification from "@/components/DownloadRobotVerification";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type Search = {
  token?: string;
  freeToken?: string;
  preview?: string;
  bgType?: string;
  bgUrl?: string;
};

export default async function DownloadPage({searchParams}: {searchParams: Promise<Search>}) {
  const query = await searchParams;

  if (query.preview === "1") {
    const allowed = new Set(["color", "image", "video", "youtube", "vimeo"]);
    const type = allowed.has(String(query.bgType || "")) ? String(query.bgType) : "color";
    return <>
      <DownloadExperience preview previewBackgroundType={type} previewBackgroundUrl={String(query.bgUrl || "")} />
      <DownloadRobotVerification token="" linkId="" preview />
    </>;
  }

  const freeToken = String(query.freeToken || "");
  if (freeToken) return <FreeDownloadPage token={freeToken} />;

  const token = String(query.token || "");
  if (!/^[A-Za-z0-9_-]{40,60}$/.test(token)) return <Unavailable />;

  const client = db();
  const {data: tokenRow, error: tokenError} = await client
    .from("emp_download_tokens")
    .select("order_id,emp_orders!inner(status)")
    .eq("token_hash", hash(token))
    .maybeSingle();

  if (tokenError || !tokenRow || (tokenRow.emp_orders as any)?.status !== "paid") {
    return <Unavailable />;
  }

  const orderId = tokenRow.order_id;
  const [{data: links, error: linksError}, {data: consumed, error: consumedError}] = await Promise.all([
    client.from("emp_order_download_links")
      .select("link_id,position,download_url")
      .eq("order_id", orderId)
      .order("position", {ascending: true}),
    client.from("emp_download_link_consumptions")
      .select("link_id")
      .eq("order_id", orderId)
  ]);

  if (linksError || consumedError) return <Unavailable />;

  const used = new Set((consumed || []).map((item: any) => item.link_id));
  const available = (links || []).filter((link: any) => {
    try {
      const url = new URL(link.download_url);
      return !used.has(link.link_id) && (url.protocol === "https:" || url.protocol === "http:");
    } catch {
      return false;
    }
  });

  if (!available.length) return <Unavailable completed={used.size > 0} />;

  return <>
    <DownloadExperience token={token} linkId={available[0].link_id} />
    <DownloadRobotVerification token={token} linkId={available[0].link_id} />
  </>;
}

async function FreeDownloadPage({token}:{token:string}) {
  if (!/^[A-Za-z0-9_-]{40,60}$/.test(token)) return <Unavailable />;
  const client=db();
  const {data:tokenRow,error:tokenError}=await client
    .from("emp_free_download_tokens")
    .select("id,product_id")
    .eq("token_hash",hash(token))
    .gt("expires_at",new Date().toISOString())
    .maybeSingle();
  if(tokenError||!tokenRow)return <Unavailable />;
  const {data:product,error:productError}=await client
    .from("emp_products")
    .select("id,is_free,published")
    .eq("id",tokenRow.product_id)
    .maybeSingle();
  if(productError||!product||product.published!==true||product.is_free!==true)return <Unavailable />;
  const [{data:links,error:linksError},{data:consumed,error:consumedError}]=await Promise.all([
    client.from("emp_download_links").select("id,download_url,position").eq("product_id",tokenRow.product_id).eq("active",true).order("position",{ascending:true}),
    client.from("emp_free_download_consumptions").select("link_id").eq("token_id",tokenRow.id)
  ]);
  if(linksError||consumedError)return <Unavailable />;
  const used=new Set((consumed||[]).map((item:any)=>item.link_id));
  const available=(links||[]).filter((link:any)=>{
    try{const url=new URL(link.download_url);return !used.has(link.id)&&(url.protocol==="https:"||url.protocol==="http:")}catch{return false}
  });
  if(!available.length)return <Unavailable completed={used.size>0} />;
  return <>
    <DownloadExperience token={token} linkId={available[0].id} />
    <DownloadRobotVerification token={token} linkId={available[0].id} free />
  </>;
}

function Unavailable({completed = false}: {completed?: boolean}) {
  return <main className="wrap download-blank-page">
    <header className="top"><b>EDIT MARKET PRO</b></header>
    <section className="hero">
      <div className="panel status-card">
        <div className="status-mark failed">×</div>
        <h1>{completed ? "Téléchargements terminés" : "Lien indisponible"}</h1>
        <p>{completed
          ? "Tous les liens de téléchargement de cette commande ont déjà été utilisés. Pour obtenir un nouvel accès, une nouvelle commande est nécessaire."
          : "Cette page de téléchargement est invalide ou la commande n’est pas confirmée. Si vous avez besoin d'aide, contactez notre support."}</p>
        <a className="btn secondary" href="mailto:editmarketpronew@gmail.com">Contacter le support</a>
      </div>
    </section>
  </main>;
}
