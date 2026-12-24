# Mémoire des bugs

Les erreurs qui reviennent dans **ce** projet. L'IA cherche celles du haut en premier, à chaque campagne.

| Erreur type | Vue | Où | Comment la chercher | Test qui la bloque |
|---|:-:|---|---|---|
| | | *Vide : se remplit avec les bugs confirmés.* | | |

## Tenir la mémoire

- **Avant les attaques** : pour chaque ligne, cherche la même erreur dans les fichiers modifiés, puis dans le reste du projet.
- **Après le ré-audit** : pour chaque bug confirmé, trouve l'erreur type derrière lui. « La sauvegarde perd la batterie » est un bug ; « un champ ajouté sans valeur pour les anciennes sauvegardes » est une erreur type.
- Si elle existe déjà, ajoute 1 à **Vue** et complète **Où**. Sinon, crée une ligne.
- Trie par **Vue**, la plus fréquente en haut. Garde 20 lignes au plus : retire d'abord celles vues une fois et bloquées par un test.
- **Vue trois fois** : propose une vraie parade, comme un validateur, une règle dans les conventions ou un composant commun.
- N'écris jamais un soupçon ici. Un bug non reproduit reste dans le rapport.
