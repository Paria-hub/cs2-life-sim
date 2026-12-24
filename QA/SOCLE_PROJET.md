# Socle du projet : ce qui manque, la QA le crée

Complément du `MANDAT_RED_TEAM.md`. On ne teste bien que contre une règle écrite : si elle n'existe pas, la QA l'écrit.

## 1. La règle

Au début de chaque campagne, et au premier passage dans un projet :

1. **Cherche** chaque pièce du tableau, sous n'importe quel nom et dans n'importe quel dossier. Une section d'un document compte.
2. **Déduis** le contenu de trois sources : ce que l'utilisateur a demandé dans le chat, le code et les fichiers du projet, l'historique Git et QA. Lis les autres chats seulement si ton outil le permet, et dis-le quand tu ne peux pas.
3. **Crée** directement ce qui manque, sans demander. Complète un document existant au lieu d'en faire un deuxième.
4. **Tiens à jour** ce qui existe, dans le même lot que le changement qui le rend faux.
5. **Annonce** en une ligne par document ce que tu as créé ou modifié.

Créer ces documents ne demande pas le OUI de la QA : aucun test ne tourne et le jeu ne change pas.

### Limites

- Chaque affirmation porte son origine : **[décidé]** par l'utilisateur, **[constaté]** dans le projet, **[proposé]** par l'IA, à valider. N'écris jamais une proposition comme une décision.
- Une information introuvable et importante devient une question ouverte dans le document. Regroupe ces questions dans le rapport, ne les pose pas une par une.
- Une convention décrit d'abord ce que le code fait déjà. Ne réécris pas le code pour suivre une norme que tu viens d'inventer.
- Crée ce qui sera utilisé, à la taille du projet. Une pièce inutile aujourd'hui est notée « pas encore », avec ce qui la déclenchera.
- Installer un package, changer de framework, ajouter une CI qui s'exécute ou modifier le code du jeu demande toujours l'accord de l'utilisateur.

## 2. Les pièces et leur état

À remplir au premier passage : ✅ présent · 🟡 en partie · ⏳ pas encore, avec le déclencheur.

| Pièce | Contenu minimal | État | Où |
|---|---|---|---|
| **Consignes IA** | Règles communes à toutes les IA | ✅ | `AGENTS.md` |
| **Workflow** | Étapes, entrée et sortie de chacune, qui valide | | `Docs/WORKFLOW.md` |
| **Framework** | Moteur, versions, briques choisies et refusées, avec la raison | | |
| **Cahier des charges** | Exigences avec ID, critère, priorité, moyen de vérification | | |
| **Conventions** | Nommage, structure, code, scènes, Git | | `Docs/CONVENTIONS.md` |
| **Documentation parallèle** | Ce que fait le projet aujourd'hui, mis à jour avec le code | | |
| **Maintenabilité** | Exigences mesurables | | |
| **Ce qui maintient les bugs** | Zones à risque mesurées, cause, parade | | `Docs/ZONES_A_BUGS.md` |
| **Bibliothèque de composants** | Rôle, état et test de chaque composant réutilisable | | `Docs/COMPOSANTS.md` |
| **Conception** | Règles du jeu ou du produit, décidé ou proposé | | |
| **Tests et régression** | Features, critères, couverture | | `QA/MATRICE_REGRESSION.md` |
| **Décisions (ADR)** | Contexte, choix, conséquence | | |
| **Licences** | Source et droit d'usage de chaque asset | | |
| **Changelog et versions** | Ce qui change pour le joueur, en SemVer | | |
| **Build et CI** | Build reproductible, tests lancés à distance | | |

## 3. Les oublis fréquents

La QA vérifie aussi ces points et propose les plus utiles, trois au maximum par campagne :

- **Sauvegarde hors du PC** : dépôt distant privé et Git LFS. Un disque en panne ne doit pas emporter le jeu.
- **Définition de « prêt » et « fini »** (DoR, DoD) : dans `Docs/WORKFLOW.md`.
- **Traçabilité** : exigence → code → test → verdict. Une exigence sans test est un trou visible.
- **Budgets** : temps par image, mémoire, taille du jeu, temps de chargement, avant de les dépasser.
- **Identité du jeu** : nom de société et de produit définitifs. Dans Unity, ils décident du dossier des sauvegardes.
- **Compatibilité des sauvegardes** : version dans le fichier, migration testée avec des témoins.
- **Rapport de bug du joueur** : version, matériel et journal récupérables en un geste, sans donnée personnelle.
- **Retour arrière** : pouvoir redonner la version précédente en quelques minutes.
- **Feature flags** : livrer une feature éteinte au lieu de bloquer la démo.
- **Gel avant la démo** : corrections seulement pendant la dernière ligne droite.
- **Traduction** : textes hors du code avant que leur nombre explose.
- **Playtests** : un joueur neuf, sans aide, qu'on regarde jouer. Aucun test automatique ne mesure la peur ni l'ennui.
- **Boutique** : classification d'âge, avertissements de contenu, déclaration du contenu fait avec l'IA.
- **Dette technique** : une liste courte, chaque dette avec son coût et son déclencheur.
