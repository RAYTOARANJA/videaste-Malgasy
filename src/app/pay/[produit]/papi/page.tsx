import {notFound,redirect} from "next/navigation";
import {db} from "@/lib/server";

export const dynamic = "force-dynamic";
const providers = ["MVOLA","ORANGE_MONEY","AIRTEL_MONEY"];

export default async function PapiPay({params,searchParams}:{params:Promise<{produit:string}>;searchParams:Promise<{provider?:string}>}) {
  const {produit} = await params, {provider = ""} = await searchParams;
  const {data:p} = await db().from("emp_products").select("id,name,price_ariary,image_url").eq("id",produit).eq("published",true).maybeSingle();
  if (!p) notFound();

  const price = new Intl.NumberFormat("fr-FR").format(p.price_ariary);
  if (!provider) return <main className="wrap">
    <header className="top"><b className="logo">Papi.mg</b> · Paiement sécurisé</header>
    <section className="hero">
      <h1>{p.name}</h1><p>Choisis ton service Mobile Money · {price} Ar</p>
      {p.image_url?<img src={p.image_url} alt={"Miniature — "+p.name} style={{display:"block",width:"100%",maxWidth:680,aspectRatio:"16 / 9",objectFit:"cover",borderRadius:16,margin:"18px auto"}}/>:<div className="panel" style={{aspectRatio:"16 / 9",maxWidth:680,margin:"18px auto",display:"grid",placeItems:"center"}}>Miniature non disponible</div>}
      <div className="grid">
        {providers.map((key)=><a className="paychoice panel" key={key} href={"/pay/"+p.id+"/papi?provider="+key}>
          <span className="logo">{key==="MVOLA"?"MVola":key==="ORANGE_MONEY"?"Orange Money":"Airtel Money"}</span>
          <b>Continuer avec {key==="MVOLA"?"MVola":key==="ORANGE_MONEY"?"Orange Money":"Airtel Money"}</b>
          <strong>{price} Ar</strong>
        </a>)}
      </div>
      <a href={"/pay/"+p.id}>Retour au choix du paiement</a>
    </section>
  </main>;

  if (!providers.includes(provider)) redirect("/pay/"+produit+"/papi");
  const label = provider==="MVOLA"?"MVola":provider==="ORANGE_MONEY"?"Orange Money":"Airtel Money";

  return <main className="wrap">
    <header className="top"><b className="logo">Papi.mg</b> · {label} · Paiement sécurisé</header>
    <section className="hero grid">
      <div className="panel">
        <h1>{p.name}</h1>
        {p.image_url
          ? <img src={p.image_url} alt={"Miniature — "+p.name} style={{display:"block",width:"100%",aspectRatio:"16 / 9",objectFit:"cover",borderRadius:14}} />
          : <div className="video" style={{display:"grid",placeItems:"center",aspectRatio:"16 / 9",color:"var(--muted)"}}>Miniature non disponible</div>}
      </div>
      <div className="panel stack">
        <h2>{label}</h2><p>Clients de Madagascar · Paiement 100 % sécurisé</p><h2>{price} Ar</h2>
        <form action="/api/payments/papi" method="post" className="stack">
          <input type="hidden" name="productId" value={p.id}/>
          <input type="hidden" name="provider" value={provider}/>
          <label className="field">Adresse email obligatoire<input type="email" name="email" required maxLength={254}/></label>
          <label className="field">Numéro {label}<input type="tel" name="phoneNumber" required minLength={8} maxLength={24} placeholder="+261..." pattern="[+0-9(). -]{8,24}"/></label>
          {provider==="ORANGE_MONEY"&&<><p>Compose #144*3*3# sur ton téléphone Orange Money pour obtenir ton code temporaire.</p><label className="field">Code temporaire<input name="temporaryCode" required maxLength={64}/></label></>}
          <button className="btn">Confirmer le paiement</button>
        </form>
        <a href={"/pay/"+p.id+"/papi"}>Changer de moyen de paiement</a>
      </div>
    </section>
  </main>;
}
