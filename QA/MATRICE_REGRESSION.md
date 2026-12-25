# Matrice de régression

La mémoire de la QA : chaque feature livrée y a une ligne, et la garde. L'IA la remplit au premier passage, à partir des specs, du code et des tests, puis la complète à chaque mise à jour.

**Priorités** : **P0** à chaque campagne · **P1** si la mise à jour la touche, puis par rotation · **P2** par rotation et avant une version publique.
**Couverture** : 🤖 test automatique · 🟡 en partie · ✋ à la main ou à automatiser.
**Verdict** : ⚪ jamais exécuté · ✅ PASS · ❌ FAIL · ⛔ BLOQUÉ, avec la date et le rapport.

| ID | Priorité | Feature | Critère d'acceptation | Couverture | Verdict |
|---|---|---|---|---|---|
| REG-001 | P0 | Compilation & Build | `tsc --noEmit` + `vite build` 0 erreur, chunk principal `< 400 KiB` (`356.71 kB` / `348.35 KiB`) | 🤖 `npm run build` + `check-bundle-budget.mjs` | ✅ PASS (2026-12-25) |
| REG-002 | P0 | Parcours principal E2E | Création IGL Normal (Hard/Coach verrouillés) -> Workshop -> MatchRoom Veto/Knife/Play -> F5 -> HLTV CSV + Offline | 🤖 `full-career-qa.spec.ts` | ✅ PASS (2026-12-25) |
| REG-003 | P0 | Données du joueur F5 | `MISSING_FIELDS_COUNT=0`, `runSeed`/`rngStep` et checksum FNV-1a préservés | 🤖 `game.test.ts` | ✅ PASS (2026-12-25) |
| REG-004 | P0 | Anciennes données | `normalizeLegacySave` migre les sauvegardes v0.0.1 sans perte | 🤖 `game.test.ts` | ✅ PASS (2026-12-25) |
| REG-005 | P0 | Version compilée PWA | Manifest, SW, `mobile-360/390/430` + `desktop-1280` sans overflow ni erreurs | 🤖 `pwa-mobile.spec.ts` | ✅ PASS (2026-12-25) |
| REG-006 | P0 | Exactitude Historique HLTV | 480 rosters `2013–2027+` sans anachronisme d'équipe, joueur ni format MR12/MR15 | 🤖 `game.test.ts` | ✅ PASS (2026-12-25) |
| REG-007 | P0 | Gate i18n 6 langues | `FR / EN / ES / PT / RU / DE` complets sans clé manquante | 🤖 `game.test.ts` | ✅ PASS (2026-12-25) |
| REG-008 | P1 | PRNG Seedé Déterministe | `runSeed` + `rngStep` reproductibles sur Major Bracket, Coach BO3 & MatchRoom | 🤖 `game.test.ts` | ✅ PASS (2026-12-25) |
| REG-009 | P1 | FSM & Invariants Carrière | `deriveCareerPhase` + `assertCareerInvariants` sur fuzzing 1000 transitions | 🤖 `game.test.ts` | ✅ PASS (2026-12-25) |
| REG-010 | P1 | Anti-Exploit Gear & Integrity | Non-cumul sponsors équipementiers, Overwatch & Ban définitif `ended=true` | 🤖 `game.test.ts` | ✅ PASS (2026-12-25) |
| REG-011 | P0 | Headless MatchRoom & Trace | Moteur pur `matchRoomEngine.ts` + persistance F5 `MatchReplayTrace` | 🤖 `game.test.ts` | ✅ PASS (2026-12-25) |
| REG-012 | P0 | Migrations & Quota Storage | Pipeline versionné `v0→v1→v2→v3`, compaction `logs`/`feed` & garde `ROSTER_COUNT === 32` | 🤖 `game.test.ts` | ✅ PASS (2026-12-25) |
| REG-013 | P0 | Soak Test 240 mois (20 ans) | Simulation continue `2013→2033` sans doublon roster, NaN ni désynchro HLTV | 🤖 `game.test.ts` | ✅ PASS (2026-12-25) |
| REG-014 | P0 | Verrou Hard/Coach/Défis & Offline A11y | `Coach`, `Hard/Realism+` & `#cs2-challenge` (5 Défis) `disabled` sur `StartScreen`, `Tab/Escape` & mode offline | 🤖 `full-career-qa.spec.ts` + `pwa-mobile.spec.ts` | ✅ PASS (2026-12-25) |
| REG-015 | P1 | Budget Build CI | Verification automatique chunk principal `< 400 KiB` et `i18n-pack` en CI | 🤖 `scripts/check-bundle-budget.mjs` | ✅ PASS (2026-12-25) |
| REG-016 | P0 | CS Grand Slam ($1M) | Suivi glissant 4/10 Big Events/Majors, prime joueur `$200k` & compteur Vitrine | 🤖 `game.test.ts` | ✅ PASS (2026-12-25) |
| REG-017 | P0 | Valve Roster Lock & Franchise | Fenêtre 2 mois pré-Major (`applyRosterLockOnTransfer`) & Clause Franchise (`+$2,500`, `+12%`) | 🤖 `game.test.ts` | ✅ PASS (2026-12-25) |
| REG-018 | P0 | MatchRoom V2 (Pistols/Save/Timeline) | Pistol R1/R13 (`Dualies Rush`/`USP Kevlar`), `Save AWP` (`+$2100`) & Timeline `FaceitTab` | 🤖 `game.test.ts` + `full-career-qa.spec.ts` | ✅ PASS (2026-12-25) |
| REG-019 | P1 | Fatigue Tournée & Team Scrim | Récupération `-25%` fatigue via Skip C-Tier (`skipMinorEventForRecovery`) & `runTeamMapScrim` | 🤖 `game.test.ts` | ✅ PASS (2026-12-25) |
| REG-020 | P1 | Médailles MVP Nominatives & Card PNG | Attribution dédupliquée (`namedMvpMedals`) dans Vitrine HoF & Carte HLTV PNG | 🤖 `game.test.ts` | ✅ PASS (2026-12-25) |

## Tenir la matrice

- Un ID ne change jamais et ne ressert jamais. Une feature retirée est marquée « Retirée » avec la date.
- Un bug S1 ou S2 corrigé ajoute son test à la ligne concernée.
