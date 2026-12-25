# Matrice de régression

La mémoire de la QA : chaque feature livrée y a une ligne, et la garde. L'IA la remplit au premier passage, à partir des specs, du code et des tests, puis la complète à chaque mise à jour.

**Priorités** : **P0** à chaque campagne · **P1** si la mise à jour la touche, puis par rotation · **P2** par rotation et avant une version publique.
**Couverture** : 🤖 test automatique · 🟡 en partie · ✋ à la main ou à automatiser.
**Verdict** : ⚪ jamais exécuté · ✅ PASS · ❌ FAIL · ⛔ BLOQUÉ, avec la date et le rapport.

| ID | Priorité | Feature | Critère d'acceptation | Couverture | Verdict |
|---|---|---|---|---|---|
| REG-001 | P0 | Compilation & Build | `tsc --noEmit` + `vite build` 0 erreur, chunk principal `< 400 kB` (`398.88 kB`) | 🤖 `npm run build` | ✅ PASS (2026-12-25) |
| REG-002 | P0 | Parcours principal E2E | Création Coach Realism+ -> Workshop -> MatchRoom Veto/Knife/Play -> F5 -> HLTV CSV | 🤖 `full-career-qa.spec.ts` | ✅ PASS (2026-12-25) |
| REG-003 | P0 | Données du joueur F5 | `MISSING_FIELDS_COUNT=0`, `runSeed`/`rngStep` et checksum FNV-1a préservés | 🤖 `game.test.ts` | ✅ PASS (2026-12-25) |
| REG-004 | P0 | Anciennes données | `normalizeLegacySave` migre les sauvegardes v0.0.1 sans perte | 🤖 `game.test.ts` | ✅ PASS (2026-12-25) |
| REG-005 | P0 | Version compilée PWA | Manifest, SW, `mobile-360/390/430` + `desktop-1280` sans overflow ni erreurs | 🤖 `pwa-mobile.spec.ts` | ✅ PASS (2026-12-25) |
| REG-006 | P0 | Exactitude Historique HLTV | 480 rosters `2013–2027+` sans anachronisme d'équipe, joueur ni format MR12/MR15 | 🤖 `game.test.ts` | ✅ PASS (2026-12-25) |
| REG-007 | P0 | Gate i18n 6 langues | `FR / EN / ES / PT / RU / DE` complets sans clé manquante | 🤖 `game.test.ts` | ✅ PASS (2026-12-25) |
| REG-008 | P1 | PRNG Seedé Déterministe | `runSeed` + `rngStep` reproductibles sur Major Bracket, Coach BO3 & MatchRoom | 🤖 `game.test.ts` | ✅ PASS (2026-12-25) |
| REG-009 | P1 | FSM & Invariants Carrière | `deriveCareerPhase` + `assertCareerInvariants` sur fuzzing 1000 transitions | 🤖 `game.test.ts` | ✅ PASS (2026-12-25) |
| REG-010 | P1 | Anti-Exploit Gear & Integrity | Non-cumul sponsors équipementiers, Overwatch & Ban définitif `ended=true` | 🤖 `game.test.ts` | ✅ PASS (2026-12-25) |

## Tenir la matrice

- Un ID ne change jamais et ne ressert jamais. Une feature retirée est marquée « Retirée » avec la date.
- Un bug S1 ou S2 corrigé ajoute son test à la ligne concernée.
