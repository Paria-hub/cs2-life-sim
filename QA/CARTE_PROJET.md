# Carte du projet

Le résumé que l'IA lit **à la place** des documents déjà lus. Elle l'écrit au premier passage, puis corrige seulement ce qui a changé.

**À jour au commit** : *pas encore remplie*

| Source | Ce qu'il faut en retenir | Lue au commit |
|---|---|---|
| | *une à trois lignes : exigences avec leur ID, règles, pièges* | |

**Lancer les tests** : *commandes trouvées dans le projet*
**Ne pas toucher** : *vraies sauvegardes, fichiers générés, travail en cours*

## Tenir la carte

- **Celui qui modifie une source met sa ligne à jour tout de suite.** Il connaît déjà le changement : les autres n'ont plus besoin d'ouvrir le document.
- Une source modifiée sans que la carte le dise ne se relit pas en entier : lis seulement ses lignes changées, avec `git diff <commit de la ligne> -- <fichier>`, puis corrige sa ligne.
- Seule une source nouvelle, ou absente de Git, se lit en entier, une fois.
- Pour savoir quoi vérifier : `git diff --name-only <commit de la carte>` et `git status`.
- La carte oriente, elle ne prouve rien : avant d'écrire une anomalie, vérifie le passage exact de la source.
- 80 lignes au plus. Au-delà, résume davantage.
