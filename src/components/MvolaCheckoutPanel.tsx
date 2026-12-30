"use client";
import CheckoutPaymentVideo from "@/components/CheckoutPaymentVideo";
import SiteBrand from "@/components/SiteBrand";

type Props={productId:string;productName:string;imageUrl:string;price:string;videoUrl?:string;brandName:string;logoUrl?:string;trustLogoUrl?:string};

export default function MvolaCheckoutPanel({productId,productName,imageUrl,price,videoUrl,brandName,logoUrl,trustLogoUrl}:Props){
 return <main className="checkout-page mobile-checkout mvola-checkout">
  <header className="checkout-header"><SiteBrand brandName={brandName} logoUrl={logoUrl} size={38} className="checkout-brand"/><div className="checkout-header-secure checkout-header-logo">{trustLogoUrl?<img src={trustLogoUrl} alt="PAPI.MG" style={{display:"block",width:"112px",maxWidth:"34vw",maxHeight:"38px",objectFit:"contain"}} />:<span>PAPI.MG · MOBILE MONEY</span>}</div></header>
  <div className="checkout-content mobile-checkout-content">
   <section className="checkout-visual-column">
    <div className="checkout-product-card"><div className="checkout-product-image">{imageUrl?<img src={imageUrl} alt={productName+" product thumbnail"}/>:<div className="checkout-image-empty"><span>EMP</span><small>Digital product</small></div>}<span className="checkout-image-glow"/></div><div className="checkout-product-caption"><span>YOUR SELECTED PRODUCT</span><strong>{productName}</strong></div></div>
    {videoUrl&&<CheckoutPaymentVideo videoUrl={videoUrl}/>}
   </section>
   <section className="checkout-form-column">
    <div className="checkout-form-heading"><span className="checkout-eyebrow">{brandName.toUpperCase()} <i/> MADAGASCAR</span><h1>Pay with <em>MVola.</em></h1><p>Clients de Madagascar · Paiement 100 % sécurisé</p></div>
    <div className="checkout-order-card"><div><span className="checkout-eyebrow">ORDER SUMMARY</span><strong>{productName}</strong><small>Digital product · Access after payment confirmation</small></div><div className="checkout-price">{price}</div></div>
    <form action="/api/payments/papi" method="post" className="checkout-form">
     <input type="hidden" name="productId" value={productId}/><input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{position:"absolute",left:"-10000px",width:1,height:1}}/><input type="hidden" name="provider" value="MVOLA"/>
     <label htmlFor="mvola-name">Nom complet obligatoire</label><div className="checkout-email-wrap"><span className="checkout-email-icon">♙</span><input id="mvola-name" type="text" name="fullName" required minLength={2} maxLength={160} autoComplete="name" placeholder="Nom complet"/></div>
     <label htmlFor="mvola-email">Adresse email obligatoire</label><div className="checkout-email-wrap"><span className="checkout-email-icon">✉</span><input id="mvola-email" type="email" name="email" required maxLength={254} autoComplete="email" placeholder="Adresse email"/></div>
     <label htmlFor="mvola-phone">Numéro MVola</label><div className="checkout-email-wrap"><span className="checkout-email-icon">☎</span><input id="mvola-phone" type="tel" name="phoneNumber" required minLength={8} maxLength={24} pattern="[+0-9(). -]{8,24}" placeholder="+261..."/></div>
     <button className="checkout-submit mobile-submit" type="submit"><span>Confirmer le paiement</span></button>
    </form>
    <div className="checkout-secure-footer"><span className="checkout-shield">✓</span><span><b>Paiement sécurisé</b><small>Statut de paiement vérifié par PAPI.MG</small></span><span className="papi-wordmark">MVOLA</span></div>
    <a className="checkout-back-link" href={"/pay/"+productId+"/papi"}>Changer de moyen de paiement</a>
   </section>
  </div>
  <footer className="checkout-footer"><span>© {new Date().getFullYear()} {brandName}</span><span>Mobile Money powered by PAPI.MG</span><a href="mailto:editmarketpronew@gmail.com">Need help?</a></footer>
 </main>;
}
