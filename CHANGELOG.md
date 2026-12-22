# Changelog — CS2 Life Sim

La convention de versionage est décrite dans [VERSIONING.md](./VERSIONING.md).
La source unique de vérité utilisée par le jeu est [`src/data/patchNotes.ts`](./src/data/patchNotes.ts).

## [0.0.1] — 2026-12-23 (`PRE-ALPHA TS`)
Base pré-alpha propre en **Vite + React + TypeScript strict** (anciennes versions JS archivées ci-dessous).
- **NEW** : Architecture modulaire React + TypeScript strict (zéro wrapper legacy `_orig*`).
- **NEW** : Créateur complet (10 spins famille, 5 spins traits indépendants, Prestige, rôle `Coach (HoF)`, anniversaire jour/mois/année, modale `% Drop`).
- **NEW** : Match Room 5v5 (9 maps dont `Vertigo`, Veto Lobby King, Knife Round `!stay/!switch`, Serveur/IP, Timeout, mini-jeu timing, Interview).
- **NEW** : 32 équipes HLTV triées par points, 21 pros (portraits studio SVG), 24 académies par époque, 6 compétitions dont `MAJOR CS`.
- **NEW** : 8 caisses officielles avec vrais noms de skins, `High-Roller 200 $`, `Souvenir` (`Dragon Lore 0.05%`) et `Trade-Up`.
- **NEW** : 9 événements narratifs (dont `322 permaban`) et `EndScreen` avec 4 choix de reconversion.
- **UI** : Design matte FACEIT/HLTV, **Mode Nuit / Jour (`🌙/☀️`)**, bouton **Son (`🔊/🔇`)**, `tabular-nums`.
- **FIX** : Clé Prestige alignée (`cs2_life_sim_prestige_pts`), fix `Live Twitch` (`dailyQ.stream - 1`), versement `Famille riche` (`+300 $/mois`), sauvegarde HoF locale à la retraite.
- **BALANCE** : Verrouillage Mercato des contrats `T1 / T2 / T3` selon Elo & Rating.

## [19.2.0] — 2026-12-22 (`I18N`)
- **NEW** : Détection automatique de la langue Windows/navigateur (`FR / EN / ES / PT / RU`) + `?lang=XX`.
- **FIX** : Traductions complétées pour `Académies`, `Team Pro` et `Patch Notes`.

## [19.1.0] — 2026-12-22 (`5★ & GOAT`)
- **NEW** : Remplacer un joueur `5★` (`m0NESY`, `ZywOo`, `donk`) déclenche l'objectif An 1 (`1 Major + 1 MVP`) puis la quête **GOAT de la Team**.

## [19.0.0] — 2026-12-22 (`ACADÉMIE & TOP 5`)
- **NEW** : Tournois officiels Académie (`United21`, `EPL`, `CCT Contenders/Series`, `WePlay AL LAN`), chimie des 4 coéquipiers, scrim mensuel vs équipe première.
- **BALANCE** : Objectif Top 5 Mondial (`2 Majors en 2 ans`, Rating ≥ `1.16`, Chimie ≥ `70%`).

## [18.0.0] — 2026-12-22 (`ACADÉMIES`)
- **NEW** : 24 académies pro par époque (`14–17 ans`), score de Hype (`0–100`), essai bootcamp 3 maps, indemnité modeste (`150–400 $/mois`), promotion équipe première.
- **FIX** : Supprimer une sauvegarde décrémente le compteur global de carrières Supabase.

## [17.0.0] — 2026-12-22 (`ANTI-ABUS`)
- **BALANCE** : AP de skip stricts (`1/1`), travail obligatoire du matin, suppression Import/Export JSON.
- **NEW** : Échelle officielle ESEA 14 rangs (`D- → Rank S`), 5 sponsors CS prérequis des streameurs, étoiles `1★–5★` et DMs de rivalité.

## [16.0.0] — 2026-12-22 (`PLANNING & SAVES`)
- **NEW** : Planning 6 AP (`Matinée / Après-midi / Soirée`), 4 slots locaux et algorithme de Tilt.

## [15.0.0] — 2026-12-22 (`AUDITS & FACEIT`)
- **NEW** : Knife Round officiel (`!stay/!switch`), impact Santé/Forme en match, portraits HLTV studio.
- **BALANCE** : Anti-exploit argent sur `Skip → Offre Pro` et arrondi monétaire propre.
