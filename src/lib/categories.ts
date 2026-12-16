export type Category={id:string;title:string;slug:string;image_url:string;description:string;visible:boolean;subcategories:string[];subcategory_image_urls?:string[];subcategory_avatar_image_urls?:string[];page_texts?:Record<string,string>;background_video_url?:string;hero_image_url?:string;background_image_url?:string;tile_image_url?:string};

export const DEFAULT_CATEGORIES:Category[]=[
  {id:"video-templates",title:"Templates vidéo",slug:"video-templates",image_url:"",description:"Templates et projets de montage prêts à personnaliser.",visible:true,subcategories:["Intros","Outros","Transitions","Titles","Lower Thirds","Slideshow","Logo Reveal","Broadcast Packages"]},
  {id:"luts",title:"LUTs",slug:"luts",image_url:"",description:"Looks et profils de colorimétrie.",visible:true,subcategories:["Color grading","Film looks","Cinematic"]},
  {id:"footage",title:"Footage",slug:"footage",image_url:"",description:"Plans vidéo et séquences de stock.",visible:true,subcategories:["Nature","City","People","Aerial"]},
  {id:"motion-graphics",title:"Motion Graphics",slug:"motion-graphics",image_url:"",description:"Éléments animés et motion design.",visible:true,subcategories:["Animation","Backgrounds","Elements","Overlays"]},
  {id:"music",title:"Musique",slug:"music",image_url:"",description:"Musiques pour tes montages.",visible:true,subcategories:["Cinematic","Corporate","Ambient","Hip-hop","Electronic"]},
  {id:"sound-effects",title:"Sound Effects",slug:"sound-effects",image_url:"",description:"Effets sonores et ambiances.",visible:true,subcategories:["Whooshes","Impacts","Ambience","UI Sounds"]},
  {id:"graphics",title:"Graphics",slug:"graphics",image_url:"",description:"Éléments graphiques et visuels.",visible:true,subcategories:["Overlays","Textures","Elements","Mockups"]},
  {id:"fonts",title:"Fonts",slug:"fonts",image_url:"",description:"Polices et typographies.",visible:true,subcategories:["Typography","Display","Sans Serif","Serif"]},
  {id:"plugins",title:"Plugins",slug:"plugins",image_url:"",description:"Extensions et outils créatifs.",visible:true,subcategories:["Extensions","Effects","Utilities"]}
];
