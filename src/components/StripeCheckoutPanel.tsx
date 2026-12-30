"use client";

import {useState} from "react";
import CheckoutPaymentVideo from "@/components/CheckoutPaymentVideo";
import SiteBrand from "@/components/SiteBrand";

type Props={productId:string;productName:string;imageUrl:string;price:string;videoUrl?:string;brandName:string;logoUrl?:string;trustLogoUrl?:string};

export default function StripeCheckoutPanel({productId,productName,imageUrl,price,videoUrl,brandName,logoUrl,trustLogoUrl}:Props){
 const [fullName,setFullName]=useState("");
 const [email,setEmail]=useState("");
 const [focused,setFocused]=useState(false);
 const [redirecting,setRedirecting]=useState(false);
 const nameValid=fullName.trim().length>=2&&fullName.trim().length<=160;
 const valid=nameValid&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
 const status=redirecting?"Preparing your secure checkout":valid?"Your email is ready":"Secure checkout is ready";
 return <main className="checkout-page stripe-checkout">
  <header className="checkout-header"><SiteBrand brandName={brandName} logoUrl={logoUrl} size={38} className="checkout-brand"/><div className="checkout-header-secure checkout-header-logo">{trustLogoUrl?<img src={trustLogoUrl} alt="Stripe" style={{display:"block",width:"112px",maxWidth:"34vw",maxHeight:"38px",objectFit:"contain"}} />:<span>SECURE CHECKOUT</span>}</div></header>
  <div className="checkout-content">
   <section className="checkout-visual-column">
    <div className="checkout-product-card">
     <div className="checkout-product-image">{imageUrl?<img src={imageUrl} alt={productName+" product thumbnail"}/>:<div className="checkout-image-empty"><span>EMP</span><small>Digital product</small></div>}<span className="checkout-image-glow"/></div>
     <div className="checkout-product-caption"><span>YOUR SELECTED PRODUCT</span><strong>{productName}</strong></div>
    </div>
    {videoUrl&&<CheckoutPaymentVideo videoUrl={videoUrl}/>}
    <div className="checkout-trust-line"><span>✦</span> Your payment details are handled securely by Stripe.</div>
   </section>
   <section className="checkout-form-column">
    <div className="checkout-form-heading"><span className="checkout-eyebrow">{brandName.toUpperCase()} <i/> CHECKOUT</span><h1>Complete your <em>order.</em></h1><p>One last step before accessing your creative resource.</p></div>
    <div className="checkout-order-card"><div><span className="checkout-eyebrow">ORDER SUMMARY</span><strong>{productName}</strong><small>Digital product · Instant access after payment confirmation</small></div><div className="checkout-price">{price}</div></div>
    <form action="/api/payments/stripe" method="post" className="checkout-form" onSubmit={()=>setRedirecting(true)}>
     <input type="hidden" name="productId" value={productId}/><input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{position:"absolute",left:"-10000px",width:1,height:1}}/>
     <label htmlFor="stripe-name">Full name</label>
     <div className="checkout-email-wrap"><span className="checkout-email-icon">♙</span><input id="stripe-name" type="text" name="fullName" required minLength={2} maxLength={160} autoComplete="name" placeholder="Enter your full name" value={fullName} onChange={e=>setFullName(e.target.value)}/></div>
     <label htmlFor="stripe-email">Email address</label>
     <div className={"checkout-email-wrap "+(focused?"is-focused":"")}><span className="checkout-email-icon">✉</span><input id="stripe-email" type="email" name="email" required maxLength={254} autoComplete="email" placeholder="Enter your email address" value={email} onChange={e=>setEmail(e.target.value)} onFocus={()=>setFocused(true)} onBlur={()=>setFocused(false)}/>{valid&&<span className="checkout-email-valid">✓</span>}</div>
     <button className="checkout-submit" type="submit" disabled={!valid||redirecting}><span>{redirecting?"Redirecting to Stripe…":"Continue to secure payment"}</span></button>
     <p className="checkout-redirect-note">You will be redirected to Stripe's secure checkout to complete your payment.</p>
    </form>
    <div className="checkout-secure-footer"><span className="checkout-shield">✓</span><span><b>Secure checkout</b><small>Protected payment · SSL encrypted</small></span><span className="checkout-stripe-wordmark">stripe</span></div>
    <a className="checkout-back-link" href={"/pay/"+productId}>Back to payment methods</a>
   </section>
  </div>
  <footer className="checkout-footer"><span>© {new Date().getFullYear()} {brandName}</span><span>Secure payment powered by Stripe</span><a href="mailto:editmarketpronew@gmail.com">Need help?</a></footer>
 </main>;
}
