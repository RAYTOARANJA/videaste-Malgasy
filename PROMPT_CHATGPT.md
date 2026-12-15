# PROMPT À DONNER À CHATGPT

Tu es développeur senior Next.js / TypeScript / Supabase. Je travaille sur mon site **Edit Market Pro** (Next.js 15, React 19, TypeScript, Tailwind + CSS perso, Supabase). Dépôt : `RAYTOARANJA/videaste-Malgasy`, branche `feature/all-changes`.

Je te livre une **page catégorie déjà entièrement designée et codée** (dossiers `app/categories/[slug]`, `components/CategoryPage.tsx` + `CategoryPage.css`, `lib/`, `supabase/schema.sql`). Ton travail est de la **brancher** à mon admin et à Supabase, rien d'autre.

## RÈGLE ABSOLUE
- **Ne change AUCUN détail du design** : ni couleurs, ni tailles, ni espacements, ni arrondis, ni polices, ni animations, ni textes, ni ordre des éléments. Le design est pixel perfect, on ne le « améliore » pas.
- **Ne change pas le fonctionnement** décrit plus bas.
- Ne convertis pas le CSS en Tailwind, ne le découpe pas, ne le renomme pas. `CategoryPage.css` est scopé sous `.cat-page` pour ne pas toucher le reste du site : garde-le ainsi.
- Ne touche pas aux autres pages du site (Explorer, Téléchargement, etc.).
- Si tu penses qu'un changement est nécessaire, **demande-moi avant**.

## Fonctionnement à conserver
1. **Grand cadre en haut** : affiche le nom de la catégorie (ex. « Premiere Pro ») et, en fond, une image ou une vidéo.
2. **6 cadres au centre** : ce sont les produits récents que j'uploade, **mélangés entre toutes les sous-catégories**, du plus récent au plus ancien. 6 produits par page, avec boutons **Précédent / Suivant** dessous (désactivés aux extrémités) et le numéro « 1 / 3 ».
3. **Cadres à droite (sous-catégories)** : liste verticale avec animation de scroll (la carte au centre grossit, les autres s'estompent). Quand le client clique sur une sous-catégorie, **les 6 cadres affichent directement les produits de cette sous-catégorie, sur la même page, sans redirection**, avec un fondu fluide. Un second clic sur la même sous-catégorie, ou le bouton « Tout afficher », revient aux produits récents. La pagination repart à la page 1.
4. **Pastilles en haut de la grille** (Tous, Vidéos, Templates, Presets, Sons, Gratuit) : filtrent par type de produit. La liste des types vient des données.
5. **Barre de recherche** : filtre par nom de produit.
6. **Aucun compte client** : les visiteurs ne se connectent pas, ils parcourent seulement. Ne rajoute ni login ni profil utilisateur.

## Paramètres à ajouter dans mon admin : « Personnalisation et design » (déjà existante)
Ajoute une section **« Pages catégories »** dans cette page admin, avec, pour chaque catégorie :
- **Nom de la catégorie** (texte) : c'est le texte du grand cadre en haut (`categories.name`).
- **Fond du grand cadre** : au choix
  - **uploader** une image (JPG, PNG, WebP) ou une vidéo MP4 vers Supabase Storage (bucket public `category-media`), ou
  - **coller un lien** : image, vidéo MP4, **Vimeo** ou **YouTube**.
  Le résultat est stocké dans `categories.hero_url`. Le composant détecte déjà le type avec `lib/media.ts`. Affiche un aperçu dans l'admin.
- **Sous-catégories** : pour chacune, nom, ordre (glisser-déposer ou flèches haut/bas) et **miniature uploadable** (image, ratio paysage, stockée dans `category-media`, champ `subcategories.thumb_url`). Sans miniature, le composant affiche déjà un dégradé de secours.
- Boutons « Enregistrer » avec message de confirmation, et message d'erreur clair si l'upload échoue.

## Branchement des données (`lib/category-data.ts`)
Remplace les données de démo par de vraies requêtes Supabase, en gardant **exactement** les types de `lib/types.ts` :
- `getCategoryData(slug)` lit la catégorie, ses sous-catégories (triées par `position`) et ses produits triés par `created_at` desc, **toutes sous-catégories mélangées**.
- Formate le prix : `0` → « Gratuit », sinon « 4,90 € ». Formate la durée en `mm:ss`.
- Retourne `null` si la catégorie n'existe pas (la page affiche alors la 404).
- Utilise `supabase/schema.sql` comme base, mais **adapte-le à mes tables existantes** (ne recrée pas ce qui existe, ajoute seulement les colonnes manquantes). Lecture publique, écriture réservée à l'admin (RLS).
- Prévois un cache raisonnable (revalidation toutes les 60 s) et invalide-le quand l'admin enregistre.

## Conseils de qualité (sans toucher au design)
- Valide les liens collés par l'admin : seulement `https`, et pour les vidéos intégrées uniquement les domaines YouTube et Vimeo (déjà géré dans `lib/media.ts`, ne l'affaiblis pas).
- Si tu utilises `next/image` pour les miniatures, déclare le domaine Supabase dans `remotePatterns`. Le rendu doit rester identique (même taille, même `cover`).
- Vérifie l'accessibilité sans changer l'apparence : les cadres sous-catégories sont des `<button>`, les produits des `<a>`, focus visible déjà présent.
- Respecte `prefers-reduced-motion` (déjà dans le CSS).
- Teste mobile : en dessous de 960 px la sidebar se cache et les panneaux s'empilent, c'est voulu.
- Vérifie que `npm run build` passe sans erreur TypeScript ni ESLint avant de me rendre le code.

## Livrable attendu
1. La liste des fichiers modifiés/ajoutés, avec les chemins exacts.
2. Le code complet de chaque fichier (pas d'extraits).
3. Le SQL à exécuter dans Supabase.
4. Une courte checklist pour que je teste : upload d'un fond image, d'un lien YouTube, d'une miniature de sous-catégorie, clic sur une sous-catégorie, pagination.
