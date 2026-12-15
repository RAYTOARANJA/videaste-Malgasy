# Paramètres — page /download (pour ChatGPT / admin)
Props de `<DownloadFX />` (components/download/DownloadFX.tsx). Ne pas toucher au moteur (`engine.ts`) ni au CSS.

| Prop | Défaut | Rôle |
|---|---|---|
| downloadUrl | (obligatoire) | lien vers lequel le client est redirigé (fichier ou page) |
| label | "Télécharger" | mot final qui remplace « Apple Music » |
| mode | "click" | "click" : la tuile Download attend le clic, puis anime le mot, puis redirige. "auto" : l'animation se joue seule, le mot devient cliquable |
| redirectDelayMs | 700 | délai entre la fin de l'animation et la redirection |
| openInNewTab | false | ouvrir le lien dans un nouvel onglet (peut être bloqué par le navigateur après une animation : laisser false pour un fichier) |
| fontFamily | Unbounded | police du mot (chargée avant le rendu) |
| background | #000 | fond de page |
