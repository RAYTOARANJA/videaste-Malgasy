import React from "react";
type Movie={id:string;name:string;image_url?:string|null;preview_image_url?:string|null;preview_url?:string|null;description?:string|null;category_slug?:string|null};
export default function MovieCard({movie,index}:{movie:Movie;index:number}){
 const image=movie.preview_image_url||movie.image_url||"";
 const href="/product/"+movie.id;
 const meta=[movie.category_slug?.replace(/-/g," "),movie.description?.replace(/<[^>]*>/g," ").trim()].filter(Boolean).join(" · ");
 if(index===0)return <article className="cinema-movie-card cinema-movie-feature">
  <a href={href} aria-label={"Ouvrir "+movie.name} className="cinema-movie-link">
   {image&&<img src={image} alt={movie.name} loading="lazy"/>}
   <span className="cinema-card-gradient"/>
   <span className="cinema-feature-copy"><strong>{movie.name}</strong><small>{meta||"Ressource créative"}</small></span>
   <span className="cinema-feature-play" aria-hidden="true">▶</span>
  </a>
 </article>;
 return <article className="cinema-movie-card cinema-movie-poster">
  <a href={href} aria-label={"Ouvrir "+movie.name} className="cinema-movie-link">
   {image?<img src={image} alt={movie.name} loading="lazy"/>:<span className="cinema-poster-empty"/>}
   <span className="cinema-poster-overlay"><strong>{movie.name}</strong></span>
  </a>
 </article>;
}
