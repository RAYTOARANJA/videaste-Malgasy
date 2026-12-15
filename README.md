# Page catégorie – Edit Market Pro

Design pixel perfect (d'après la maquette) + fonctionnement complet côté affichage.
Pile : Next.js 15 (App Router), React 19, TypeScript.

## Contenu du zip (à copier à la racine du dépôt, en gardant les chemins)

```
app/categories/[slug]/page.tsx     page serveur (charge les données)
components/CategoryPage.tsx        page complète (client component)
components/CategoryPage.css        tout le design (scopé sous .cat-page)
lib/types.ts                       types
lib/media.ts                       détecte image / MP4 / YouTube / Vimeo
lib/category-data.ts               données de démo (à remplacer par Supabase)
supabase/schema.sql                proposition de tables + bucket
PROMPT_CHATGPT.md                  le prompt à donner à ChatGPT
```

## Installer sur GitHub (branche feature/all-changes)

1. Dézipper.
2. Copier les dossiers `app`, `components`, `lib`, `supabase` à la racine du dépôt
   (fusionner si les dossiers existent déjà : ne rien écraser d'autre).
3. Vérifier que l'alias `@/` existe dans `tsconfig.json`
   (`"paths": { "@/*": ["./*"] }`, ou `./src/*` si le projet utilise `src/`, dans ce cas déplacer les dossiers dans `src/`).
4. Lancer `npm run dev` puis ouvrir `/categories/premiere-pro`.
5. Donner `PROMPT_CHATGPT.md` à ChatGPT pour brancher l'admin et Supabase.

## Comportement

- Grand cadre : nom de la catégorie + fond image / vidéo (upload ou lien).
- 6 cadres : produits récents mélangés de toutes les sous-catégories, 6 par page, boutons Précédent / Suivant.
- Clic sur une sous-catégorie (à droite) : les 6 cadres affichent ses produits, sur place, sans changer de page.
  Un second clic, ou « Tout afficher », revient aux produits récents.
- Pastilles : filtre par type de produit. Barre de recherche : filtre par nom.
- Pas de compte client : aucune connexion nécessaire.
