-- Proposition de schéma. ChatGPT : adapte aux tables déjà existantes du projet.

create table if not exists categories (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,                 -- texte du grand cadre (modifiable dans l'admin)
  hero_url text,                      -- image / MP4 / YouTube / Vimeo (upload ou lien collé)
  created_at timestamptz default now()
);

create table if not exists subcategories (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references categories(id) on delete cascade,
  slug text not null,
  name text not null,
  thumb_url text,                     -- miniature uploadée dans l'admin
  position int default 0,
  unique (category_id, slug)
);

-- Si la table des produits existe déjà : ajouter seulement les colonnes manquantes.
create table if not exists products (
  id uuid primary key default gen_random_uuid(),
  subcategory_id uuid references subcategories(id) on delete set null,
  name text not null,
  type text,                          -- Vidéos, Templates, Presets, Sons...
  author text,
  price_cents int default 0,          -- 0 = Gratuit
  duration_seconds int,
  thumb_url text,
  created_at timestamptz default now()
);
create index if not exists products_recent on products (created_at desc);

-- Lecture publique (les clients n'ont pas de compte), écriture réservée à l'admin.
alter table categories enable row level security;
alter table subcategories enable row level security;
create policy "lecture publique categories" on categories for select using (true);
create policy "lecture publique subcategories" on subcategories for select using (true);

-- Storage : créer un bucket PUBLIC "category-media" (bannières + miniatures).
