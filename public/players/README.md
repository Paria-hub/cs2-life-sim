# Portraits joueurs (`public/players/`)

Ce dossier permet d'afficher de **vraies photos autorisées / libres de droits** des joueurs dans `<ProPortrait />` (sans hotlink externe ni risque de `403` / droit d'auteur).

## Comment ajouter une photo

1. Déposer le fichier image ici (format recommandé : carré ou portrait `256×256` en `.webp`, `.png` ou `.jpg`), par exemple :
   - `zywoo.webp`
   - `donk.webp`
   - `ropz.webp`
2. Déclarer le nom du fichier dans `PLAYER_PHOTO_FILES` dans `src/components/ProPortrait.tsx` :
   ```ts
   const PLAYER_PHOTO_FILES: Record<string, string> = {
     zywoo: "zywoo.webp",
     donk: "donk.webp"
   };
   ```

Tant qu'un joueur n'est pas déclaré (ou si l'image ne charge pas), le jeu affiche automatiquement son **portrait studio SVG** sans aucune erreur console.
