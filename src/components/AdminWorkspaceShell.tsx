"use client";
import {usePathname} from "next/navigation";
import Link from "next/link";
import "./AdminWorkspaceShell.css";
import {useMemo,useState} from "react";

type AdminNavItem = readonly [icon: string, label: string, href: string];
type AdminNavGroup = { title: string; items: readonly AdminNavItem[] };

const groups: readonly AdminNavGroup[] = [
 {title:"GÉNÉRAL",items:[["◫","Tableau de bord","/admin/dashboard"]]},
 {title:"MARKETPLACE",items:[["＋","Publier un produit","/admin/products"],["▤","Catalogue produits","/admin/products/list"],["▦","Catégories et Explorer","/admin/explorer"]]},
 {title:"PERSONNALISATION",items:[["✦","Centre de design","/admin/design"],["⌂","Page d’accueil","/admin/homepage"],["▶","Hero cinéma","/admin/design/cinema-home"],["▧","Design Explorer","/admin/design/explorer"],["Aa","Logo et typographies","/admin/fonts"],["◉","Connexion administrateur","/admin/design/login"]]},
 {title:"PAIEMENT",items:[["◇","Paiement et téléchargement","/admin/design/checkout"],["▶","Personnalisation du paiement","/admin/design/payment"]]}
];

export default function AdminWorkspaceShell({children}:{children:React.ReactNode}){
 const pathname=usePathname(),[query,setQuery]=useState("");
 const hidden=pathname==="/admin";
 const visible=useMemo(()=>groups.map(g=>({...g,items:g.items.filter(i=>(i[1]+" "+i[2]).toLowerCase().includes(query.toLowerCase()))})).filter(g=>g.items.length),[query]);
 if(hidden)return <>{children}</>;
 async function logout(){try{const r=await fetch("/api/admin/logout",{method:"POST",cache:"no-store",credentials:"same-origin"});if(r.ok)location.replace("/admin");}catch{}}
 return <div className="admin-workspace">
  <aside className="admin-sidebar">
   <Link href="/admin/dashboard" className="admin-brand"><span className="admin-brand-mark">E</span><span><b>Edit Market Pro</b><small>ADMIN WORKSPACE</small></span></Link>
   <div className="admin-sidebar-status"><i/> Espace sécurisé <span>LIVE</span></div>
   <label className="admin-nav-search"><span>⌕</span><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Rechercher une page…"/></label>
   <nav className="admin-nav">{visible.map(g=><section key={g.title}><small>{g.title}</small>{g.items.map(([icon,label,href])=><Link key={href} href={href} className={pathname===href||(href!=="/admin/dashboard"&&pathname.startsWith(href+"/"))?"active":""}><i>{icon}</i><span>{label}</span><b>›</b></Link>)}</section>)}</nav>
   <div className="admin-sidebar-bottom"><a href="/" target="_blank" rel="noreferrer">Voir la boutique <span>↗</span></a><button onClick={logout}><i>⇥</i> Déconnexion</button></div>
  </aside>
  <section className="admin-workspace-main">
   <header className="admin-workspace-topbar"><div><span>EDIT MARKET PRO</span><b>/</b><strong>{groups.flatMap(g=>g.items).find(i=>pathname===i[2]||pathname.startsWith(i[2]+"/"))?.[1]||"Administration"}</strong></div><div className="admin-topbar-right"><span className="admin-online"><i/> Système actif</span><span className="admin-user-avatar">E</span><span className="admin-user-name">Administrateur<small>Compte principal</small></span></div></header>
   <main className="admin-workspace-content">{children}</main>
  </section>
 </div>;
}
