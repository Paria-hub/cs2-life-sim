# Matrice de régression

La mémoire de la QA : chaque feature livrée y a une ligne, et la garde. L'IA la remplit au premier passage, à partir des specs, du code et des tests, puis la complète à chaque mise à jour.

**Priorités** : **P0** à chaque campagne · **P1** si la mise à jour la touche, puis par rotation · **P2** par rotation et avant une version publique.
**Couverture** : 🤖 test automatique · 🟡 en partie · ✋ à la main ou à automatiser.
**Verdict** : ⚪ jamais exécuté · ✅ PASS · ❌ FAIL · ⛔ BLOQUÉ, avec la date et le rapport.

| ID | Priorité | Feature | Critère d'acceptation | Couverture | Verdict |
|---|---|---|---|---|---|
| REG-001 | P0 | Compilation | Zéro erreur, aucun nouvel avertissement | | ⚪ |
| REG-002 | P0 | Parcours principal | Du début à la fin, sans blocage | | ⚪ |
| REG-003 | P0 | Données du joueur | Écrites en entier ou pas du tout, relues à l'identique | | ⚪ |
| REG-004 | P0 | Anciennes données | Celles des versions précédentes restent lisibles | | ⚪ |
| REG-005 | P0 | Version compilée | Se lance hors de l'éditeur et va au bout du parcours principal | | ⚪ |

## Tenir la matrice

- Un ID ne change jamais et ne ressert jamais. Une feature retirée est marquée « Retirée » avec la date.
- Un bug S1 ou S2 corrigé ajoute son test à la ligne concernée.
