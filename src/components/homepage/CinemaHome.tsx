import React from "react";
import HeroBackground from "./HeroBackground";
import MovieCard from "./MovieCard";

type NavItem={label:string;href:string};
type Settings={video_url?:string;fallback_image_url?:string;title_image_url?:string;title_text?:string;description?:string;match_text?:string;year_text?:string;play_label?:string;play_href?:string;favorite_href?:string;avatar_url?:string;nav_items?:NavItem[];genres?:string[]};
type Product={id:string;name:string;image_url?:string|null;preview_image_url?:string|null;preview_url?:string|null;description?:string|null;category_slug?:string|null};
const defaults:Required<Pick<Settings,"nav_items"|"genres">>={nav_items:[{label:"Home",href:"/"},{label:"Movies",href:"/explore"},{label:"TV Shows",href:"/explore"},{label:"My Library",href:"/admin"}],genres:["Animation","Action","Adventure"]};
export default function CinemaHome({settings,products,brandName}:{settings:Settings;products:Product[];brandName:string}){
 const nav=settings.nav_items?.length?settings.nav_items:defaults.nav_items;
 const genres=settings.genres?.length?settings.genres:defaults.genres;
 return <main className="cinema-shell">
  <section className="cinema-hero">
   <HeroBackground url={settings.video_url||""} fallback={settings.fallback_image_url||""}/>
   <header className="cinema-nav">
    <nav className="cinema-nav-links" aria-label="Navigation principale">{nav.slice(0,4).map((item,i)=><a key={i} href={item.href||"#"} className={i===0?"active":""}>{item.label}</a>)}</nav>
    <div className="cinema-nav-tools">
     <form className="cinema-search" action="/explore" method="get" role="search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/></svg><input name="q" type="search" placeholder="Search" aria-label="Search"/></form>
     <a className="cinema-avatar" href="/admin" aria-label="Profil">{settings.avatar_url?<img src={settings.avatar_url} alt=""/>:<span>{brandName.slice(0,1)}</span>}</a>
    </div>
   </header>
   <div className="cinema-hero-content">
    <div className="cinema-genres">{genres.slice(0,3).map((g,i)=><span key={i}>{g}</span>)}</div>
    <div className="cinema-title-mark">{settings.title_image_url?<img src={settings.title_image_url} alt={settings.title_text||brandName}/>:<h1>{settings.title_text||brandName}</h1>}</div>
    <div className="cinema-meta"><span>{settings.description||"Une sélection pour les créateurs"}</span>{settings.match_text&&<strong>{settings.match_text}</strong>}{settings.year_text&&<span>{settings.year_text}</span>}</div>
    <div className="cinema-actions"><a className="cinema-play-button" href={settings.play_href||"/explore"}><span aria-hidden="true">▶</span>{settings.play_label||"Play now"}</a><a className="cinema-favorite" href={settings.favorite_href||"#"} aria-label="Ajouter aux favoris"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 8.8c0 5.1-8.8 11-8.8 11s-8.8-5.9-8.8-11A4.7 4.7 0 0 1 12 6.2a4.7 4.7 0 0 1 8.8 2.6Z"/></svg></a></div>
   </div>
  </section>
  <section className="cinema-movies" id="movies">
   <h2>Movies</h2>
   {products.length?<div className="cinema-movie-row">{products.map((movie,i)=><MovieCard key={movie.id} movie={movie} index={i}/>)}</div>:<p className="cinema-empty">Les nouveautés arrivent bientôt.</p>}
  </section>
 </main>;
}
