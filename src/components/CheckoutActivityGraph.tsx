export default function CheckoutActivityGraph(){
 return <div className="checkout-activity-card">
  <div className="checkout-activity-top"><div><span className="checkout-eyebrow">PAYMENT ACTIVITY</span><strong>Secure payment flow</strong></div><span className="checkout-live-dot"><i/>LIVE</span></div>
  <div className="checkout-graph" aria-label="Decorative payment activity graph">
   <div className="checkout-graph-grid"/>
   <svg viewBox="0 0 560 112" preserveAspectRatio="none" role="img" aria-hidden="true">
    <defs><linearGradient id="checkoutLine" x1="0" x2="1"><stop offset="0" stopColor="#6eebff"/><stop offset="1" stopColor="#9271ff"/></linearGradient><linearGradient id="checkoutFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#6eebff" stopOpacity=".2"/><stop offset="1" stopColor="#6eebff" stopOpacity="0"/></linearGradient></defs>
    <path className="checkout-graph-area" d="M0 86 C34 86 38 66 72 68 S116 92 145 68 S193 40 218 57 S267 83 296 55 S338 26 365 43 S411 65 438 37 S493 25 520 34 S544 24 560 12 L560 112 L0 112 Z"/>
    <path className="checkout-graph-line" d="M0 86 C34 86 38 66 72 68 S116 92 145 68 S193 40 218 57 S267 83 296 55 S338 26 365 43 S411 65 438 37 S493 25 520 34 S544 24 560 12"/>
    <circle className="checkout-graph-point point-one" cx="145" cy="68" r="4"/><circle className="checkout-graph-point point-two" cx="296" cy="55" r="4"/><circle className="checkout-graph-point point-three" cx="438" cy="37" r="4"/><circle className="checkout-graph-runner" cx="0" cy="86" r="5"/>
   </svg>
   <div className="checkout-graph-axis"><span>ORDER</span><span>SECURITY</span><span>PAYMENT</span></div>
  </div>
  <div className="checkout-activity-status"><span className="checkout-status-indicator"/><span>Secure payment connection</span><span className="checkout-status-secure">ENCRYPTED</span></div>
 </div>;
}