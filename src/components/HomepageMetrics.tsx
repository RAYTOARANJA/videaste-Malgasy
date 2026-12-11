"use client";

import {useEffect,useRef,useState} from "react";

type Props={totalProducts:number;enabled:boolean};

const bars=[28,44,36,58,43,72,54,82,63,92,70,100];

export default function HomepageMetrics({totalProducts,enabled}:Props){
  const root=useRef<HTMLElement|null>(null);
  const [visible,setVisible]=useState(false);
  const [count,setCount]=useState(enabled?0:totalProducts);

  useEffect(()=>{
    const node=root.current;
    if(!node)return;
    const reduce=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if(!enabled||reduce){setVisible(true);setCount(totalProducts);return;}
    const observer=new IntersectionObserver(([entry])=>{
      if(entry.isIntersecting){setVisible(true);observer.disconnect();}
    },{threshold:.24});
    observer.observe(node);
    return ()=>observer.disconnect();
  },[enabled,totalProducts]);

  useEffect(()=>{
    if(!visible)return;
    const reduce=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if(!enabled||reduce){setCount(totalProducts);return;}
    let frame=0;
    const duration=1250;
    let start=0;
    const animate=(now:number)=>{
      if(!start)start=now;
      const progress=Math.min((now-start)/duration,1);
      const eased=1-Math.pow(1-progress,3);
      setCount(Math.round(totalProducts*eased));
      if(progress<1)frame=requestAnimationFrame(animate);
    };
    frame=requestAnimationFrame(animate);
    return ()=>cancelAnimationFrame(frame);
  },[visible,totalProducts,enabled]);

  return <section ref={root} className={"trust-metrics"+(visible?" is-visible":"")+(enabled?" animations-enabled":"")} aria-label="Présentation et statistiques">
    <article className="trust-metric-intro">
      <span className="trust-metric-label">EDIT MARKET PRO</span>
      <h2>Creative resources.</h2>
      <p>Un espace conçu pour les créateurs et les professionnels de la vidéo.</p>
      <div className="trust-metric-orbit" aria-hidden="true"><i/><i/><i/></div>
    </article>
    <article className="trust-metric-counter">
      <span className="trust-metric-label">VOTRE BIBLIOTHÈQUE</span>
      <strong><span>{count.toLocaleString("fr-FR")}</span><small>+</small></strong>
      <p>Ressources numériques disponibles dans la marketplace.</p>
      <div className="trust-counter-track" aria-hidden="true"><i style={{width:visible?"100%":"0%"}}/></div>
    </article>
    <article className="trust-metric-chart">
      <div className="trust-chart-heading"><span className="trust-metric-label">VOTRE ESPACE CRÉATIF</span><span className="trust-chart-live"><i/> VISUEL</span></div>
      <div className="trust-chart-visual" aria-hidden="true">
        <div className="trust-chart-grid"><i/><i/><i/></div>
        <svg className="trust-line-chart" viewBox="0 0 320 100" preserveAspectRatio="none">
          <defs><linearGradient id="trustLineFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#c2ed54" stopOpacity=".24"/><stop offset="100%" stopColor="#c2ed54" stopOpacity="0"/></linearGradient></defs>
          <path className="trust-line-area" d="M0 82 C22 76 25 65 48 68 S78 74 96 54 S126 62 145 43 S178 52 195 35 S225 47 244 25 S280 30 320 8 L320 100 L0 100 Z"/>
          <path className="trust-line-path" pathLength="1" d="M0 82 C22 76 25 65 48 68 S78 74 96 54 S126 62 145 43 S178 52 195 35 S225 47 244 25 S280 30 320 8"/>
          <circle className="trust-line-dot" cx="320" cy="8" r="4"/>
        </svg>
        <div className="trust-bars">{bars.map((height,index)=><i key={index} style={{"--bar-height":height+"%"} as React.CSSProperties}/>)}</div>
      </div>
      <p>Une représentation visuelle de votre univers créatif.</p>
    </article>
  </section>;
}
