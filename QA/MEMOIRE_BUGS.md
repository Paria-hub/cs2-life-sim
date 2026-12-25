# Mémoire des bugs

Les erreurs qui reviennent dans **ce** projet. L'IA cherche celles du haut en premier, à chaque campagne.

| Erreur type | Vue | Où | Comment la chercher | Test qui la bloque |
|---|:-:|---|---|---|
| Noms d'équipes non alignés avec `gameData.ts` (`FNATIC`/`NAVI`) | 1 | `standInDerbyPinsEngine.ts` (`ERA_DERBIES`) | Comparer chaque table d'équipes aux noms de `getEraTeams(year)` | `game.test.ts` (`for (const d of ERA_DERBIES)`) |
| Cooldown mensuel effacé lors de la résolution d'une action | 1 | `standInDerbyPinsEngine.ts` (`pendingStandIn`) | Vérifier qu'une clé `*MonthKey` distincte survit à `pending* = null` | `game.test.ts` (`lastStandInMonthKey` après `resolveStandInTournament`) |
| Caisse/drop payant à espérance positive (EV > prix d'entrée) | 1 | `signatureAndAwardsEngine.ts` (`openPlayoffSouvenirDrop`) | Calculer l'EV théorique de chaque drop payant vs revente `0.84×` | `game.test.ts` (`100` quantiles < `100 * price`) |
| Switch d'item gratuit/sans AP octroyant un bonus fixe | 1 | `signatureAndAwardsEngine.ts` (`launchSignatureDrop`) | Vérifier cooldown annuel + coût AP/argent + bonus 1er lancement seul | `game.test.ts` (`launchYear === state.year`) |

## Tenir la mémoire

- **Avant les attaques** : pour chaque ligne, cherche la même erreur dans les fichiers modifiés, puis dans le reste du projet.
- **Après le ré-audit** : pour chaque bug confirmé, trouve l'erreur type derrière lui. « La sauvegarde perd la batterie » est un bug ; « un champ ajouté sans valeur pour les anciennes sauvegardes » est une erreur type.
- Si elle existe déjà, ajoute 1 à **Vue** et complète **Où**. Sinon, crée une ligne.
- Trie par **Vue**, la plus fréquente en haut. Garde 20 lignes au plus : retire d'abord celles vues une fois et bloquées par un test.
- **Vue trois fois** : propose une vraie parade, comme un validateur, une règle dans les conventions ou un composant commun.
- N'écris jamais un soupçon ici. Un bug non reproduit reste dans le rapport.
