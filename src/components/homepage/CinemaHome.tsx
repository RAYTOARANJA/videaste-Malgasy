import React from "react";

type NavItem={label:string;href:string};
type Settings={title_image_url?:string;title_text?:string;description?:string;match_text?:string;year_text?:string;play_label?:string;play_href?:string;favorite_href?:string;avatar_url?:string;nav_items?:NavItem[];genres?:string[]};
type Product={id:string;name:string;image_url?:string|null;preview_image_url?:string|null;preview_url?:string|null;description?:string|null;category_slug?:string|null};
const defaultNav:NavItem[]=[{label:"Accueil",href:"/"},{label:"Explorer",href:"/explore"},{label:"Catégories",href:"/explore"},{label:"Administration",href:"/admin"}];

export default function CinemaHome({settings,products,brandName}:{settings:Settings;products:Product[];brandName:string}){
 const nav=settings.nav_items?.length?settings.nav_items:defaultNav;
 const genres=settings.genres||[];
 return <main>
  <header>
   <nav aria-label="Navigation principale">
    {nav.slice(0,4).map((item,i)=><a key={i} href={item.href||"#"}>{item.label}</a>)}
   </nav>
   <form action="/explore" method="get" role="search">
    <label>
     Rechercher
     <input name="q" type="search" placeholder="Rechercher des ressources" aria-label="Rechercher"/>
    </label>
    <button type="submit">Rechercher</button>
   </form>
   <a href="/admin" aria-label="Profil">
    {settings.avatar_url?<img src={settings.avatar_url} alt="Profil"/>:brandName}
   </a>
  </header>
  <section aria-labelledby="home-title">
   {genres.length>0&&<p>{genres.slice(0,3).join(" · ")}</p>}
   {settings.title_image_url?<img src={settings.title_image_url} alt={settings.title_text||brandName}/>:<h1 id="home-title">{settings.title_text||brandName}</h1>}
   <p>{settings.description||"Une sélection pour les créateurs"}</p>
   {settings.match_text&&<p>{settings.match_text}</p>}
   {settings.year_text&&<p>{settings.year_text}</p>}
   <p>
    <a href={settings.play_href||"/explore"}>{settings.play_label||"Explorer maintenant"}</a>
    {" "}
    <a href={settings.favorite_href||"#"} aria-label="Ajouter aux favoris">Ajouter aux favoris</a>
   </p>
  </section>
  <section id="movies" aria-labelledby="products-title">
   <h2 id="products-title">Produits</h2>
   {products.length>0?
    <ul>
     {products.map(movie=>{
      const image=movie.preview_image_url||movie.image_url||"";
      return <li key={movie.id}>
       <a href={"/product/"+movie.id}>
        {image&&<img src={image} alt={movie.name} loading="lazy"/>}
        <strong>{movie.name}</strong>
       </a>
       {movie.category_slug&&<p>{movie.category_slug.replace(/-/g," ")}</p>}
       {movie.description&&<p>{movie.description.replace(/<[^>]*>/g," ").trim()}</p>}
      </li>;
     })}
    </ul>
    :<p>Les nouveautés arrivent bientôt.</p>}
  </section>
 </main>;
}
