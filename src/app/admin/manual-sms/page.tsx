"use client";
import {useState} from "react";
import Link from "next/link";

const TEST_ORDER="3aee8484-8b37-48be-b08d-5d4ee120e1da";

export default function ManualSmsPage(){
 const [orderId,setOrderId]=useState(TEST_ORDER);
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState("");
 const [error,setError]=useState(false);
 async function retry(){
  setBusy(true);setMessage("");setError(false);
  try{
   const response=await fetch("/api/admin/orders/"+encodeURIComponent(orderId.trim())+"/manual-sms/retry",{method:"POST",cache:"no-store",credentials:"same-origin"});
   const data=await response.json().catch(()=>({}));
   if(!response.ok)throw new Error(data.error||"Impossible de relancer le SMS.");
   setMessage(data.alreadySent?"Ce SMS est déjà marqué comme envoyé.":"TextBee a accepté la demande d’envoi. Vérifie ton téléphone et l’état du message dans TextBee.");
  }catch(e){setError(true);setMessage(e instanceof Error?e.message:"Erreur inconnue.");}
  finally{setBusy(false);}
 }
 return <main style={{maxWidth:760,margin:"48px auto",padding:"24px",color:"#fff"}}>
  <Link href="/admin/dashboard" style={{color:"#ffdb00",textDecoration:"none"}}>← Retour au tableau de bord</Link>
  <section style={{marginTop:24,padding:28,border:"1px solid #383838",borderRadius:18,background:"#171717"}}>
   <p style={{color:"#ffdb00",fontSize:12,letterSpacing:2,fontWeight:700}}>NOTIFICATIONS ADMIN</p>
   <h1 style={{fontSize:30,margin:"8px 0"}}>Relancer un SMS de livraison</h1>
   <p style={{color:"#aaa",lineHeight:1.6}}>Cette action renvoie le SMS TextBee d’une commande déjà payée. Elle ne prélève aucun paiement. La même clé anti-doublon est conservée pour éviter un deuxième envoi accidentel.</p>
   <label htmlFor="order-id" style={{display:"block",marginTop:24,marginBottom:8}}>Identifiant de la commande</label>
   <input id="order-id" value={orderId} onChange={e=>setOrderId(e.target.value)} spellCheck={false} style={{width:"100%",padding:14,borderRadius:10,border:"1px solid #555",background:"#090909",color:"#fff",fontSize:14}}/>
   <button type="button" onClick={retry} disabled={busy||!orderId.trim()} style={{marginTop:16,padding:"13px 20px",border:0,borderRadius:10,background:"#ffdb00",color:"#111",fontWeight:700,cursor:"pointer",opacity:busy?.6:1}}>{busy?"Envoi en cours…":"Relancer le SMS"}</button>
   {message&&<p role="status" style={{marginTop:18,color:error?"#ff7777":"#8ee6a2",lineHeight:1.5}}>{message}</p>}
  </section>
 </main>;
}
