# Page de téléchargement (animation verre) — Edit Market Pro

## Option A — dans votre projet Next.js (branche feature/all-changes)
Copiez ces fichiers au même chemin dans votre dépôt :
- `components/download/`  (engine.ts, DownloadFX.tsx, download.css)
- `app/download/page.tsx`  → modifiez `downloadUrl` (votre lien) et `label` (le mot final)
- `docs/ADMIN_PARAMS.md`  (liste des paramètres pour l'admin / ChatGPT)

Aucune dépendance à installer. Si l'alias `@/` n'existe pas, utilisez un chemin relatif
(`../../components/download/DownloadFX`). Si vous avez un dossier `src/`, copiez sous `src/`.
Test : `npm run dev` → http://localhost:3000/download

## Option B — site statique (GitHub Pages, sans Next.js)
Copiez le dossier `standalone/` (index.html + engine.js) à la racine d'un dépôt ou dans `/docs`.
Ouvrez `index.html` et modifiez le bloc `CONFIG` (lien, mot, mode).
⚠ Ne pas ouvrir `index.html` en double-clic (file://) : les modules JS exigent un serveur
(GitHub Pages, `npx serve`, etc.).

## Fonctionnement
mode "click" (défaut) : bulle → tuile en verre avec l'icône Download, qui attend le clic →
effondrement en sphère → le mot « Télécharger » se déploie → redirection vers le lien.
mode "auto" : tout se joue seul ; le mot final est cliquable.
Si WebGL est indisponible : simple lien « Télécharger ». « Réduire les animations » : mot affiché directement.
