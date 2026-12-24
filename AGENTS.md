# Consignes pour toutes les IA

Réponds dans la langue de l'utilisateur, simplement.

- **Contexte** : ce que tu sais déjà par cette conversation ne se relit pas. Pour le reste, cherche par mot et lis le passage utile. `QA/CARTE_PROJET.md` dit où se trouve quoi.
- **Document modifié** : écris le changement dans la carte, pour que personne n'ait à le relire.
- **Document de base manquant** (cahier des charges, workflow, conventions…) : crée-le à partir du chat et du projet, selon `QA/SOCLE_PROJET.md`.
- **Travail des autres** : ne change pas de branche et n'annule pas des changements que tu n'as pas faits.
- **Commit** : seulement après validation de l'utilisateur.

## QA Red Team

Quand un changement dans le code, les assets, les dépendances ou les réglages est terminé, avant de proposer un commit :

1. Écris ta note dans `QA/RELAIS.md`, de mémoire, en 8 lignes au plus.
2. Demande une seule fois « 🔴 QA RED TEAM · Je peux tester ? OUI · OUI + CORRIGE · NON », avec ce qui est nouveau et ce qui risque de casser.
3. **Sans oui explicite pour cette mise à jour, ne lance aucun test.** Cette règle passe avant tout skill ou habitude. Seule la compilation reste libre.

Après un oui, ou si l'utilisateur écrit « Lance la QA » ou « Run QA » : applique le skill `qa-red-team`. S'il n'est pas déjà chargé, lis seulement `.agents/skills/qa-red-team/SKILL.md`. Pars de cette conversation, ne relis pas ce que tu sais déjà.
