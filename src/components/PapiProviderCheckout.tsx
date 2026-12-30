"use client";

import {useState} from "react";
import CheckoutPaymentVideo from "@/components/CheckoutPaymentVideo";
import SiteBrand from "@/components/SiteBrand";
type Props={productId:string;productName:string;imageUrl:string;price:string;provider:"AIRTEL_MONEY"|"ORANGE_MONEY";videoUrl?:string;brandName:string;logoUrl?:string;trustLogoUrl?:string};
export default function PapiProviderCheckout({productId,productName,imageUrl,price,provider,videoUrl,brandName,logoUrl,trustLogoUrl}:Props){
 const orange=provider==="ORANGE_MONEY",brand=orange?"Orange Money":"Airtel Money";
 const [fullName,setFullName]=useState(""),[email,setEmail]=useState(""),[phone,setPhone]=useState(""),[code,setCode]=useState("");
 const [sending,setSending]=useState(false);
 const emailValid=/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
 const phoneValid=/^[+0-9(). -]{8,24}$/.test(phone.trim());
 const codeValid=!orange||!!code.trim();
 const nameValid=fullName.trim().length>=2&&fullName.trim().length<=160;
 const valid=nameValid&&emailValid&&phoneValid&&codeValid;
 return <main className={"checkout-page mobile-checkout "+(orange?"orange-checkout":"airtel-checkout")}>
  <header className="checkout-header"><SiteBrand brandName={brandName} logoUrl={logoUrl} size={38} className="checkout-brand"/><div className="checkout-header-secure checkout-header-logo">{trustLogoUrl?<img src={trustLogoUrl} alt="PAPI.MG" style={{display:"block",width:"112px",maxWidth:"34vw",maxHeight:"38px",objectFit:"contain"}} />:<span>PAPI.MG · MOBILE MONEY</span>}</div></header>
  <div className="checkout-content mobile-checkout-content">
   <section className="checkout-visual-column">
    <div className="checkout-product-card"><div className="checkout-product-image">{imageUrl?<img src={imageUrl} alt={productName+" product thumbnail"}/>:<div className="checkout-image-empty"><span>EMP</span><small>Digital product</small></div>}<span className="checkout-image-glow"/></div><div className="checkout-product-caption"><span>YOUR SELECTED PRODUCT</span><strong>{productName}</strong></div></div>
    {videoUrl&&<CheckoutPaymentVideo videoUrl={videoUrl}/>}
   </section>
   <section className="checkout-form-column">
    <div className="checkout-form-heading"><span className="checkout-eyebrow">{brandName.toUpperCase()} <i/> MADAGASCAR</span><h1>Pay with <em>{orange?"Orange Money":"Airtel Money"}.</em></h1><p>Complete your details to initiate your secure Mobile Money payment.</p></div>
    <div className="mobile-provider-card"><span className="checkout-eyebrow">PAYMENT METHOD</span><div className="mobile-provider-brand"><span className="mobile-provider-symbol">{orange?"O":"A"}</span><div><strong>{brand}</strong><small>via PAPI.MG</small></div><span className="mobile-provider-check">✓</span></div><div className="mobile-provider-price"><span>Total to pay</span><strong>{price}</strong></div><div className="mobile-provider-steps"><div><i>1</i><span>Enter your payment details</span></div><div><i>2</i><span>Confirm the payment on your phone</span></div><div><i>3</i><span>We verify your payment securely</span></div></div></div>
    <div className="checkout-order-card"><div><span className="checkout-eyebrow">ORDER SUMMARY</span><strong>{productName}</strong><small>Digital product · Access after payment confirmation</small></div><div className="checkout-price">{price}</div></div>
    <form action="/api/payments/papi" method="post" className="checkout-form" onSubmit={()=>setSending(true)}>
     <input type="hidden" name="productId" value={productId}/><input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{position:"absolute",left:"-10000px",width:1,height:1}}/><input type="hidden" name="provider" value={provider}/>
     <label htmlFor="papi-name">Full name</label><div className="checkout-email-wrap"><span className="checkout-email-icon">♙</span><input id="papi-name" type="text" name="fullName" required minLength={2} maxLength={160} autoComplete="name" placeholder="Enter your full name" value={fullName} onChange={e=>setFullName(e.target.value)}/></div>
     <label htmlFor="papi-email">Email address</label><div className="checkout-email-wrap"><span className="checkout-email-icon">✉</span><input id="papi-email" type="email" name="email" required maxLength={254} autoComplete="email" placeholder="Enter your email address" value={email} onChange={e=>setEmail(e.target.value)}/></div>
     <label htmlFor="papi-phone">Your {brand} phone number</label><div className="checkout-email-wrap"><span className="checkout-email-icon">☎</span><input id="papi-phone" type="tel" name="phoneNumber" required minLength={8} maxLength={24} pattern="[+0-9(). -]{8,24}" autoComplete="tel" placeholder="+261 3X XX XXX XX" value={phone} onChange={e=>setPhone(e.target.value)}/></div>
     {orange&&<div className="orange-code-panel"><div className="orange-code-heading"><span className="orange-code-icon">#</span><div><strong>Temporary payment code</strong><small>Required by Orange Money</small></div></div><p>Dial <b>#144*3*3#</b> on your Orange Money phone to obtain your temporary code, then enter it below.</p><label htmlFor="orange-temporary-code">Temporary code</label><input id="orange-temporary-code" name="temporaryCode" required maxLength={64} placeholder="Enter your temporary code" value={code} onChange={e=>setCode(e.target.value)}/></div>}
     <button className="checkout-submit mobile-submit" type="submit" disabled={!valid||sending}><span>{sending?"Sending payment request…":"Continue with "+brand}</span></button>
     <p className="checkout-redirect-note"><span>⌁</span> Your payment request will be sent to PAPI.MG. Confirm it on your phone. Your download is enabled only after verified payment.</p>
    </form>
    <div className="checkout-secure-footer"><span className="checkout-shield">✓</span><span><b>Protected Mobile Money payment</b><small>Payment status verified by PAPI.MG</small></span><span className="papi-wordmark">PAPI.MG</span></div>
    <a className="checkout-back-link" href={"/pay/"+productId+"/papi"}>Change Mobile Money provider</a>
   </section>
  </div>
  <footer className="checkout-footer"><span>© {new Date().getFullYear()} {brandName}</span><span>Mobile Money powered by PAPI.MG</span><a href="mailto:editmarketpronew@gmail.com">Need help?</a></footer>
 </main>;
}
