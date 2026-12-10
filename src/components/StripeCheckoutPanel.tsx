"use client";

import {useState} from "react";

type Props={productId:string;productName:string;imageUrl:string;price:string};

export default function StripeCheckoutPanel({productId,productName,imageUrl,price}:Props){
 const [email,setEmail]=useState("");
 const [focused,setFocused]=useState(false);
 const [redirecting,setRedirecting]=useState(false);
 const valid=/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
 const state=redirecting?"redirecting":valid?"ready":focused||email.length?"editing":"idle";
 const status=redirecting?"Preparing your secure checkout":valid?"Your email is ready":"Secure checkout is ready";
 return <main className="checkout-page stripe-checkout">
  <header className="checkout-header"><a className="checkout-brand" href="/"><span className="checkout-brand-symbol">E</span><span>Edit Market <b>Pro</b></span></a><div className="checkout-header-secure"><span className="checkout-lock">⌑</span><span>SECURE CHECKOUT</span></div></header>
  <div className="checkout-content">
   <section className="checkout-visual-column">
    <div className="checkout-product-card">
     <div className="checkout-product-image">{imageUrl?<img src={imageUrl} alt={productName+" product thumbnail"}/>:<div className="checkout-image-empty"><span>EMP</span><small>Digital product</small></div>}<span className="checkout-image-glow"/></div>
     <div className="checkout-product-caption"><span>YOUR SELECTED PRODUCT</span><strong>{productName}</strong></div>
    </div>
    <div className={"checkout-activity-card is-"+state}>
     <div className="checkout-activity-top"><div><span className="checkout-eyebrow">PAYMENT ACTIVITY</span><strong>Secure payment flow</strong></div><span className="checkout-live-dot"><i/>{redirecting?"REDIRECTING":"LIVE"}</span></div>
     <div className="checkout-graph" aria-label="Animated checkout status visualization">
      <div className="checkout-graph-grid"/>
      <svg viewBox="0 0 560 112" preserveAspectRatio="none" role="img" aria-hidden="true">
       <defs><linearGradient id="checkoutLine" x1="0" x2="1"><stop offset="0" stopColor="#6eebff"/><stop offset="1" stopColor="#9271ff"/></linearGradient><linearGradient id="checkoutFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#6eebff" stopOpacity=".2"/><stop offset="1" stopColor="#6eebff" stopOpacity="0"/></linearGradient></defs>
       <path className="checkout-graph-area" d="M0 86 C34 86 38 66 72 68 S116 92 145 68 S193 40 218 57 S267 83 296 55 S338 26 365 43 S411 65 438 37 S493 25 520 34 S544 24 560 12 L560 112 L0 112 Z"/>
       <path className="checkout-graph-line" d="M0 86 C34 86 38 66 72 68 S116 92 145 68 S193 40 218 57 S267 83 296 55 S338 26 365 43 S411 65 438 37 S493 25 520 34 S544 24 560 12"/>
       <circle className="checkout-graph-point point-one" cx="145" cy="68" r="4"/><circle className="checkout-graph-point point-two" cx="296" cy="55" r="4"/><circle className="checkout-graph-point point-three" cx="438" cy="37" r="4"/><circle className="checkout-graph-runner" cx="0" cy="86" r="5"/>
      </svg>
      <div className="checkout-graph-axis"><span>ORDER</span><span>SECURITY</span><span>STRIPE</span></div>
     </div>
     <div className="checkout-activity-status"><span className="checkout-status-indicator"/><span>{status}</span><span className="checkout-status-secure">ENCRYPTED</span></div>
    </div>
    <div className="checkout-trust-line"><span>✦</span> Your payment details are handled securely by Stripe.</div>
   </section>
   <section className="checkout-form-column">
    <div className="checkout-form-heading"><span className="checkout-eyebrow">EDIT MARKET PRO <i/> CHECKOUT</span><h1>Complete your <em>order.</em></h1><p>One last step before accessing your creative resource.</p></div>
    <div className="checkout-order-card"><div><span className="checkout-eyebrow">ORDER SUMMARY</span><strong>{productName}</strong><small>Digital product · Instant access after payment confirmation</small></div><div className="checkout-price">{price}</div></div>
    <form action="/api/payments/stripe" method="post" className="checkout-form" onSubmit={()=>setRedirecting(true)}>
     <input type="hidden" name="productId" value={productId}/>
     <label htmlFor="stripe-email">Email address</label>
     <div className={"checkout-email-wrap "+(focused?"is-focused":"")}><span className="checkout-email-icon">✉</span><input id="stripe-email" type="email" name="email" required maxLength={254} autoComplete="email" placeholder="Enter your email address" value={email} onChange={e=>setEmail(e.target.value)} onFocus={()=>setFocused(true)} onBlur={()=>setFocused(false)}/>{valid&&<span className="checkout-email-valid">✓</span>}</div>
     <button className="checkout-submit" type="submit" disabled={!valid||redirecting}><span>{redirecting?"Redirecting to Stripe…":"Continue to secure payment"}</span><b>↗</b></button>
     <p className="checkout-redirect-note"><span>↗</span> You will be redirected to Stripe's secure checkout to complete your payment.</p>
    </form>
    <div className="checkout-secure-footer"><span className="checkout-shield">✓</span><span><b>Secure checkout</b><small>Protected payment · SSL encrypted</small></span><span className="checkout-stripe-wordmark">stripe</span></div>
    <a className="checkout-back-link" href={"/pay/"+productId}>← Back to payment methods</a>
   </section>
  </div>
  <footer className="checkout-footer"><span>© {new Date().getFullYear()} Edit Market Pro</span><span>Secure payment powered by Stripe</span><a href="mailto:editmarketpronew@gmail.com">Need help?</a></footer>
 </main>;
}
