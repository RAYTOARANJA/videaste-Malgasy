export type Subcategory = {
  id: string;
  name: string;
  thumbUrl: string | null; // image uploadée depuis l'admin
};

export type Product = {
  id: string;
  name: string;
  type: string; // Vidéos, Templates, Presets, Sons...
  subId: string;
  author: string;
  price: string; // "Gratuit", "4,90 €"
  duration: string; // "00:12"
  thumbUrl: string | null;
  href: string;
};

export type CategoryData = {
  slug: string;
  name: string;
  heroUrl: string | null; // image, MP4, YouTube ou Vimeo
  subs: Subcategory[];
  products: Product[]; // déjà triés du plus récent au plus ancien
  types: string[]; // pastilles de filtre (sans "Tous")
};
