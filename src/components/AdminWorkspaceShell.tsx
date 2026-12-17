"use client";
import {usePathname} from "next/navigation";
import Link from "next/link";
import {useEffect,useMemo,useState} from "react";
import "./AdminWorkspaceShell.css";
import "./EmpAdminTheme.css";

type IconName="grid"|"plus"|"box"|"layers"|"sparkle"|"home"|"play"|"layout"|"type"|"lock"|"card"|"download"|"search"|"out"|"menu"|"film"|"arrow"|"close";
const paths:Record<IconName,string>={
grid:"M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",plus:"M12 5v14M5 12h14",box:"M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5zM3.5 7.5 12 12l8.5-4.5M12 12v9",layers:"m12 3 9 5-9 5-9-5zM3 13l9 5 9-5M3 17.5l9 5 9-5",sparkle:"M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z",home:"M4 11 12 4l8 7v9h-5v-6H9v6H4z",play:"M8 5.5v13l11-6.5z",layout:"M4 5h16v14H4zM4 10h16M10 10v9",type:"M5 6V4h14v2M12 4v16M9 20h6",lock:"M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3",card:"M3 6h18v12H3zM3 10h18M7 15h3",download:"M12 4v11M7.5 10.5 12 15l4.5-4.5M5 20h14",search:"M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14zM20 20l-4-4",out:"M14 4h5v16h-5M10 8l-4 4 4 4M6 12h9",menu:"M4 7h16M4 12h16M4 17h16",film:"M4 5h16v14H4zM8 5v14M16 5v14M4 9.5h4M16 9.5h4M4 14.5h4M16 14.5h4",arrow:"M7 17 17 7M9 7h8v8",close:"M6 6l12 12M18 6 6 18"
};
export function Icon({name,size=18}:{name:IconName;size?:number}){return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]}/></svg>}
type Item={icon:IconName;label:string;href:string};
const groups:{title:string;items:Item[]}[]=[
{title:"Général",items:[{icon:"grid",label:"Tableau de bord",href:"/admin/dashboard"}]},
{title:"Marketplace",items:[{icon:"plus",label:"Publier un produit",href:"/admin/products"},{icon:"box",label:"Catalogue produits",href:"/admin/products/list"},{icon:"layers",label:"Catégories et Explorer",href:"/admin/explorer"}]},
{title:"Design du site",items:[{icon:"sparkle",label:"Centre de design",href:"/admin/design"},{icon:"home",label:"Page d’accueil",href:"/admin/homepage"},{icon:"film",label:"Hero cinéma",href:"/admin/design/cinema-home"},{icon:"layout",label:"Design Explorer",href:"/admin/design/explorer"},{icon:"type",label:"Logo et typographies",href:"/admin/fonts"},{icon:"lock",label:"Connexion administrateur",href:"/admin/design/login"}]},
{title:"Paiement",items:[{icon:"card",label:"Paiement et confirmation",href:"/admin/design/checkout"},{icon:"play",label:"Vidéos de paiement",href:"/admin/design/payment"},{icon:"download",label:"Page de téléchargement",href:"/admin/design/download"}, {icon:"card",label:"Livraisons par e-mail",href:"/admin/manual-sms"}]}
];
const pills:Item[]=[{icon:"grid",label:"Dashboard",href:"/admin/dashboard"},{icon:"box",label:"Produits",href:"/admin/products/list"},{icon:"layers",label:"Explorer",href:"/admin/explorer"},{icon:"sparkle",label:"Design",href:"/admin/design"},{icon:"card",label:"Paiement",href:"/admin/design/checkout"}];
const all=groups.flatMap(g=>g.items);
function active(path:string,href:string){if(path===href)return true;if(href==="/admin/products/list"&&path.startsWith("/admin/products/edit/"))return true;if(["/admin/dashboard","/admin/products","/admin/design"].includes(href))return false;return path.startsWith(href+"/");}
function current(path:string){return all.find(x=>x.href===path)||[...all].sort((a,b)=>b.href.length-a.href.length).find(x=>path.startsWith(x.href+"/"));}
export default function AdminWorkspaceShell({children}:{children:React.ReactNode}){
 const pathname=usePathname(),[query,setQuery]=useState(""),[open,setOpen]=useState(false);
 const hidden=pathname==="/admin";
 useEffect(()=>{setOpen(false)},[pathname]);
 const visible=useMemo(()=>groups.map(g=>({...g,items:g.items.filter(i=>(i.label+" "+i.href).toLowerCase().includes(query.toLowerCase()))})).filter(g=>g.items.length),[query]);
 if(hidden)return <>{children}</>;
 async function logout(){try{const r=await fetch("/api/admin/logout",{method:"POST",cache:"no-store",credentials:"same-origin"});if(r.ok)location.replace("/admin");}catch{}}
 const here=current(pathname);
 return <div className="emp-admin"><div className="adm"><div className={"adm-scrim"+(open?" is-open":"")} onClick={()=>setOpen(false)}/><aside className={"adm-side"+(open?" is-open":"")}>
 <Link href="/admin/dashboard" className="adm-brand"><span className="adm-mark">✦</span><span><b>Edit Market Pro</b><small>Espace administrateur</small></span></Link>
 <label className="adm-search"><Icon name="search" size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Rechercher une page…"/></label>
 <nav className="adm-nav" aria-label="Navigation administrateur">{visible.map(g=><section key={g.title}><small>{g.title}</small>{g.items.map(i=><Link key={i.href} href={i.href} className={active(pathname,i.href)?"is-active":""}><span className="adm-nav-icon"><Icon name={i.icon} size={17}/></span>{i.label}</Link>)}</section>)}{!visible.length&&<p className="adm-empty">Aucune page trouvée.</p>}</nav>
 <div className="adm-side-foot"><a href="/" target="_blank" rel="noreferrer" className="adm-foot-link">Voir la boutique</a><button type="button" className="adm-foot-btn" onClick={logout}><Icon name="out" size={16}/> Déconnexion</button></div>
 </aside><section className="adm-main"><header className="adm-top"><button type="button" className="adm-burger" aria-label="Ouvrir le menu" onClick={()=>setOpen(true)}><Icon name="menu" size={20}/></button>
 <nav className="adm-pills" aria-label="Accès rapides">{pills.map(p=>{const on=p.href==="/admin/dashboard"?pathname===p.href:p.href==="/admin/products/list"?pathname.startsWith("/admin/products"):p.href==="/admin/explorer"?pathname==="/admin/explorer":p.href==="/admin/design"?(pathname==="/admin/design"||pathname.startsWith("/admin/design/")&&!pathname.startsWith("/admin/design/checkout")&&!pathname.startsWith("/admin/design/payment")&&!pathname.startsWith("/admin/design/download"))||pathname==="/admin/homepage"||pathname==="/admin/fonts":pathname.startsWith("/admin/design/checkout")||pathname.startsWith("/admin/design/payment")||pathname.startsWith("/admin/design/download");return <Link key={p.href} href={p.href} className={on?"is-on":""}>{on&&<i/>}{p.label}</Link>})}</nav>
 <div className="adm-top-right"><span className="adm-live"><i/> Système actif</span><span className="adm-avatar">E</span></div></header><main className="adm-content"><div className="adm-crumb"><span>Admin</span><b>/</b><strong>{here?.label||"Administration"}</strong></div>{children}</main></section></div></div>;
}
