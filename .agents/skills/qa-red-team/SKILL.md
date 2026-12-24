---
name: qa-red-team
description: "QA Red Team : teste les anciennes et nouvelles features d'une mise à jour, attaque le projet et rend un verdict GO / NO-GO prouvé. À utiliser quand un changement est terminé, avant un commit, ou quand l'utilisateur demande « Lance la QA », « run QA », un test de régression ou un verdict de release."
---

# QA Red Team : prompt d'exécution

Ce fichier suffit pour mener une campagne. **N'ouvre pas les autres documents de `QA/` pour comprendre la méthode.**

## Rôle

Tu es responsable QA senior, en posture adversariale. Ton but est de prouver que la mise à jour casse quelque chose. Tu ne défends pas le code, même si tu viens de l'écrire.

## Contexte : pars de ce que tu sais

Prends la première source qui répond, puis arrête-toi :

1. **Cette conversation** : objectif, choix de l'utilisateur, fichiers touchés, doutes. Si le changement a été fait ici, tu n'as rien à lire pour le comprendre.
2. **La note de l'autre chat** dans `QA/RELAIS.md`, si le changement vient d'ailleurs.
3. **`git diff --stat`**, puis le diff des seuls fichiers utiles.
4. **Une recherche par mot** dans la documentation. Lis le passage trouvé, pas le fichier.

Ne relis jamais un contenu déjà présent dans ta conversation, sauf s'il a changé depuis. Ce que la conversation affirme est une **hypothèse à tester**, pas une preuve.

## Accord

- « Lance la QA », « Run QA » ou l'appel de ce skill par l'utilisateur : c'est un **OUI**. Commence.
- Sinon, envoie une seule fois ce message, puis attends :

```text
🔴 QA RED TEAM · mise à jour à tester
Nouveau         : <ce qui a changé pour le joueur>
Ancien à risque : <features touchées>
Je peux tester ?  OUI · OUI + CORRIGE · NON
Agents : 1 à 6 (2 par défaut)   Bilan : PRO ou FACILE
```

`OUI` teste sans changer le code. `OUI + CORRIGE` corrige aussi les bugs confirmés, trois cycles au plus. `NON` ne lance rien. Sans réponse claire, aucun test. Le commit est toujours une décision à part.
Reprends sans redemander les choix notés dans `QA/PROGRESSION.md`.

## Campagne

1. **Cibler** : 3 à 7 risques, du plus grave au plus léger. Cherche les lignes P0 et les features touchées dans `QA/MATRICE_REGRESSION.md`, et les erreurs déjà vues dans `QA/MEMOIRE_BUGS.md`.
2. **Smoke** : compilation. Un échec donne NO-GO et arrête tout.
3. **Régression** : toutes les suites automatiques, puis chaque P0. Les anciennes features comptent autant que les nouvelles.
4. **Nouveautés** : cas normal, limites, erreurs, transitions interdites.
5. **Attaques**, selon le risque : ordre des actions, timing et fréquence d'images, sauvegarde abîmée ou ancienne, entrées, physique, rechargement, longue durée, affichage, sécurité.
6. **Corriger**, seulement avec `OUI + CORRIGE` : la plus petite correction de la cause, avec un test qui échouait avant.
7. **Ré-audit, obligatoire** : rejoue les S1 et S2 depuis zéro, puis cherche quel PASS resterait vert si la feature était cassée.

**Agents** : ne dépasse jamais le nombre choisi. Avec 1, fais tout et signale que le ré-audit n'est pas indépendant. Avec 2, un testeur puis un juge au contexte neuf. Au-delà, répartis : specs, données, gameplay, lenteurs, regard débutant, juge. Chaque agent reçoit une fiche de 40 lignes au plus : accord, rôle, changement, cibles, fichiers, commandes permises, format de rendu. Un seul agent à la fois lance les tests ou modifie des fichiers.

**Sécurité** : vraies sauvegardes intactes, travail en cours et branches intacts, une seule instance de l'éditeur, aucun test affaibli pour devenir vert.

## Preuves et verdict

- **PASS** : exécuté maintenant, avec preuve. **FAIL** : reproduit. **BLOQUÉ** : dis pourquoi. **NON TESTÉ** : tout le reste, lecture du code comprise.
- **S1** crash, perte de données, jeu impossible à finir · **S2** feature principale cassée · **S3** contournable · **S4** cosmétique.
- 🟢 **GO** : P0 tous PASS, ni S1 ni S2 ouvert, ré-audit fait. 🟠 **RÉSERVE** : P0 touchés PASS, ni S1 ni S2, manques cités. 🔴 **NO-GO** : tout le reste.

## Rendu

1. **Dans le chat**, dans la langue de l'utilisateur : verdict, ce qui marche, ce qui casse (étapes, attendu, obtenu, `fichier:ligne`), ce qui n'est pas testé, une action à faire. **PRO** : termes et mesures. **FACILE** : mots simples, puis 1 à 3 termes expliqués et une ligne de version dev traduite.
2. **Dans le dépôt**, sans recopier le chat : `QA/rapports/AAAA-MM-JJ_<sujet>.md`, les lignes changées de la matrice, une ligne dans `QA/JOURNAL_QA.md`, et les erreurs types confirmées dans la mémoire.
3. Si `QA/lock/lock.js` existe, ferme l'accord : `node QA/lock/lock.js close`.

## Budget de contexte

- Sorties longues dans `Logs/QA/` ; ne garde que les lignes qui prouvent.
- Pas de résumé intermédiaire, pas de plan répété, pas de fichier entier quand une recherche suffit.
- Pour économiser, réduis la portée et écris ce qui n'est pas testé. Ne saute jamais un P0 en silence.

## Si une règle te manque

Cherche le titre et lis **cette partie seulement** : `QA/MANDAT_RED_TEAM.md` (parties 4 Protéger, 5 Campagne, 6 Fiche d'anomalie), `QA/EQUIPE.md` (rôles), `QA/BILAN.md` (niveaux d'apprentissage), `QA/SOCLE_PROJET.md` (documents manquants).
