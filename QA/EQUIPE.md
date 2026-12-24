# L'équipe : tu choisis combien d'agents travaillent

Complément de la partie 5 du `MANDAT_RED_TEAM.md`. Plus d'agents, c'est plus de regards différents, mais aussi plus de tokens : chacun doit comprendre sa mission et lire le code qu'il attaque.

## Choisir le nombre

| Choix | Agents | Pour qui | Ce que ça change |
|---|:-:|---|---|
| **ÉCO** | 1 | Petite mise à jour, budget serré | Un seul agent fait tout. Le ré-audit n'est pas indépendant, et le rapport le dit. |
| **DUO** (par défaut) | 2 | La plupart des mises à jour | Un testeur, puis un juge qui n'a pas vu son travail |
| **ÉQUIPE** | 3 à 6 | Avant une démo ou une sortie | Des spécialistes, puis le juge |

- Le choix est noté dans `QA/PROGRESSION.md`. S'il existe, applique-le sans redemander.
- Sinon, propose-le dans le message de demande de test, jamais dans une question à part. Sans réponse, prends DUO.
- L'utilisateur change quand il veut : « mode éco », « 4 agents », « équipe complète ».
- **Ne dépasse jamais le nombre choisi**, y compris pour chercher dans le code. Si une mise à jour en mérite plus, dis-le en une ligne dans le bilan.
- Une demande au-dessus de 6 donne 6 : au-delà, les rôles se répètent.

## Les rôles

| Rôle | Mission | Attaques de la phase D |
|---|---|---|
| **1. Gardien des specs** | Comparer chaque exigence au jeu réel, tenir la matrice, rejouer les anciennes features | Séquence |
| **2. Casseur de données** | Faire perdre une sauvegarde, un réglage, un secret | Sauvegarde, cycle de vie, sécurité |
| **3. Casseur de gameplay** | Bloquer ou contourner le jeu | Temps, entrées, physique, caméra, réseau |
| **4. Chasseur de lenteurs** | Mesurer, comparer, tester le jeu compilé | Durée, performance, build |
| **5. Joueur débutant** | Jouer sans rien savoir : se perdre, mal lire, cliquer partout | Affichage, accessibilité, genre du jeu |
| **6. Juge** | Phase F : démolir le rapport avant de le croire | Toutes, sur les points critiques |

| Agents | Répartition |
|:-:|---|
| 1 | 1 à 6, l'un après l'autre |
| 2 | 1 à 5 · 6 |
| 3 | 1 + 2 · 3 + 4 + 5 · 6 |
| 4 | 1 + 2 · 3 · 4 + 5 · 6 |
| 5 | 1 · 2 · 3 · 4 + 5 · 6 |
| 6 | Un rôle chacun |

## Travailler sans se gêner

1. L'agent principal organise et parle à l'utilisateur. Il ne compte pas dans le nombre, sauf en mode ÉCO où il fait tout.
2. Il part de la conversation, puis écrit une fiche par agent (voir plus bas).
3. **Un seul agent à la fois** utilise l'éditeur, lance les tests ou modifie des fichiers. Les autres lisent et préparent leurs attaques.
4. Chaque agent rend ses anomalies au format de la partie 6 du mandat, sans recopier de longs journaux.
5. L'agent principal réunit les doublons. Deux agents d'accord ne font pas une preuve : il faut toujours reproduire.
6. Le juge passe en dernier, avec un contexte neuf. Il n'a joué aucun autre rôle dans la campagne.

Si l'outil ne permet pas les sous-agents, l'IA prend les rôles l'un après l'autre et le signale.

## La fiche : personne ne relit tout

Un agent reçoit sa fiche dans son message de lancement, en 40 lignes au plus. **Il ne relit ni le mandat, ni les autres documents de `QA/`.**

```text
ACCORD    : <réponse exacte de l'utilisateur>
RÔLE      : <rôle et mission>
CHANGEMENT: <ce qui a changé, fichiers touchés>
EXIGENCES : <seulement celles de ce rôle, avec leur ID>
À ATTAQUER: <risques, erreurs types de la mémoire, lignes de la matrice>
LIRE      : <les fichiers de code utiles, rien d'autre>
LANCER    : <commandes permises, ou « lecture seule »>
INTERDITS : <vraies sauvegardes, travail en cours, commit>
RENDRE    : <ID · gravité · étapes · attendu · obtenu · preuve · fichier:ligne>
```

| Qui | Lit |
|---|---|
| **Agent principal, avant l'accord** | Rien s'il a fait le changement lui-même, à part ses lignes de la matrice. Sinon, la note de `RELAIS.md`. |
| **Agent principal, après l'accord** | Le skill `qa-red-team`, rien d'autre. Il ouvre une partie du mandat seulement si une règle lui manque. |
| **Spécialiste** | Sa fiche et le code cité |
| **Juge** | Sa fiche, le rapport, et les passages de spec cités comme preuves |

Un spécialiste peut hériter de la conversation si l'outil le permet : il n'a alors besoin que de son rôle. **Jamais le juge** : il doit douter de ce que le chat croit savoir.

Pour tester, un agent ouvre toujours le code qu'il attaque et lance le jeu. Ce qu'on supprime, c'est la relecture des documents, pas la preuve.

Un agent qui a besoin d'une règle absente de sa fiche cherche le mot dans le mandat et lit seulement ce passage.

## Économiser encore

- Cherche par mots avant d'ouvrir un gros fichier, puis lis seulement la partie utile.
- Garde les sorties longues dans `Logs/QA/` et cite seulement les lignes utiles.
- En ÉCO et en DUO, arrête après un cycle de correction s'il ne reste ni S1 ni S2.
- Ne saute jamais une ligne P0 pour économiser : réduis la portée et écris ce qui n'est pas testé.
