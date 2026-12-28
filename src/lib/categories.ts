export type Category={id:string;title:string;slug:string;image_url:string;logo_url?:string;description:string;visible:boolean;subcategories:string[];subcategory_image_urls?:string[];subcategory_media_urls?:string[];page_texts?:Record<string,string>;background_video_url?:string;hero_image_url?:string;background_image_url?:string;tile_image_url?:string};

// Keep Explorer empty until new categories are created in the admin.
export const DEFAULT_CATEGORIES:Category[]=[];
