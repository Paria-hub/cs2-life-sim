# Registre de dette technique — CS2 Life Sim

| Dette | Où | Ce que ça coûte | À corriger quand |
| --- | --- | --- | --- |
| Fichier racine très volumineux (~2 500 l.) | `src/App.tsx` | Navigation lente, conflits faciles | Extraire progressivement `HomeTab.tsx` et handlers |
| Composant MatchRoom volumineux (~1 840 l.) | `src/components/MatchRoom.tsx` | Risque de régression UI/clavier | Extraction progressive (barre timing/calls en premier) |
| Moteur mercato volumineux (~1 795 l.) | `src/engine/mercatoEngine.ts` | Difficile à parcourir et tester | Découper par sous-domaine si nouvelles règles |
| Save manager volumineux (~1 722 l.) | `src/engine/saveManager.ts` | Maintenance des migrations délicate | Extraire la validation de schéma si refonte save |
| 72 fichiers plats dans `src/engine/` | `src/engine/` | Visibilité réduite pour un nouveau dev | Regrouper en sous-dossiers par sujet (`career/`, `match/`, `mercato/`) après stabilisation `0.0.2` |
| Onglets volumineux (1 360–1 604 l.) | `ContractsTab.tsx`, `HltvTab.tsx`, `HofTab.tsx`, `StructureTab.tsx` | Temps de lecture et re-render | Extraire des sous-cartes à la prochaine refonte UI |
| Doublons inter-équipes ères 2014–2018 | `src/data/rostersByEra.ts`, `rostersByEraExtra.ts` | 1 clé couvre 2 années civiles (`2013–2014`, `2015–2016`, `2017–2018`) | Split en snapshots année par année (2013, 2014, 2015, 2016, 2017, 2018) |
| `SeasonObjectives` / `AnnualFinanceCard` sur compteurs lifetime | `src/engine/r110InsightsEngine.ts` | Chiffres annuels estimés/re-réclamables chaque année | Ajouter des accumulateurs YTD réinitialisés au 1er janvier |
| `FaceitTab` `MOCK_FRIENDS` figés | `src/components/tabs/FaceitTab.tsx` | N'utilise pas encore `state.friendPool` | Brancher `state.friendPool` dans la prochaine passe Faceit |
| Pas de linter ESLint/Prettier configuré | racine du dépôt | Formatage reposant uniquement sur `.editorconfig` | Ajouter ESLint/Prettier dans un commit dédié hors gameplay |
