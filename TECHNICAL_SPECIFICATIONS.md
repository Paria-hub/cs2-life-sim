**Français** · [English](./docs/specs/TECHNICAL_SPECIFICATIONS.en.md) · [Español](./docs/specs/TECHNICAL_SPECIFICATIONS.es.md)
[Português](./docs/specs/TECHNICAL_SPECIFICATIONS.pt.md) · [Deutsch](./docs/specs/TECHNICAL_SPECIFICATIONS.de.md) · [Русский](./docs/specs/TECHNICAL_SPECIFICATIONS.ru.md)

# Cahier des Charges — CS2 Life Sim (`v0.0.1` Pré-Alpha)

> **Propriétaire :** Paria (`Paria-hub`) · **Site :** `https://paria-hub.github.io/cs2-life-sim/`
> **Qualité CI :** [![CI](https://github.com/Paria-hub/cs2-life-sim/actions/workflows/ci.yml/badge.svg?branch=dev)](https://github.com/Paria-hub/cs2-life-sim/actions/workflows/ci.yml)
> **Historique détaillé :** [`CHANGELOG.md`](./CHANGELOG.md) · **Architecture :** [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md)

---

## 1. Carrière & Boucle de Jeu

- **Création du joueur :** pseudo (blocage des pseudos pros et homoglyphes), date de naissance (14–30 ans), origine et 2 traits (rerolls persistés au `F5`).
- **Ères :** `8` ères de départ (`2013, 2015, 2017, 2019, 2021, 2023, 2025, 2027`) couvrant `15` années (`2013–2027+`).
- **Verrous pré-alpha :** **Difficile / Realism+**, **Head Coach** et les **5 Défis Carrière** restent verrouillés sur l'écran de départ.
- **Boucle mensuelle :** `6 AP` par mois pour les matchs, entraînements, scrims, stream, scouting et relations.
- **Vieillissement & santé :** plafonds de stats irréversibles (`30–33` progressif, `34+` marqué), risque de burnout/blessure (`-1 AP`), psychologue esport.
- **Métiers & vie privée :** jobs adaptés à l'âge (`< 18` ans / mi-temps / 35h), charges mensuelles, désactivés en contrat pro haut niveau.
- **Relations & attitude :** pros débloqués après rencontre réelle, affinité, Pacte Duo, `Team Chemistry 2.0`, dialogues critiques (capitaine, bench ou kick).
- **Retraite & Hall of Fame :** objectifs de carrière, trophées, frise chronologique, perks de prestige, Mur de la Honte permanent, export résumé `.md` / `.json`.

## 2. Matchs (`Match Room 5v5`)

- **Structure de match :** veto de maps avec winrate perso, choix serveur/IP, knife round (`!stay` / `!switch`), pistol rounds (`R1`/`R13`), timeout tactique.
- **Règles d'ère :** `MR15` (`≤ 2023`) et `MR12` (`2024+`), bascule `CT ↔ T` unique à la mi-temps, prolongations `MR3` (`$10,000` et swap toutes les 3 manches).
- **Scoreboard & tactiques :** scoreboard live `5v5` (`K/D/A`, `ADR`, `HS%`, duels d'ouverture, clutches, `MVP`), notes séparées `CT`/`T` et 5 appels tactiques par side (`LU !` / `CONTRÉ`).
- **Économie & raccourcis :** achats `Full / Force / Eco / Save AWP` (verrouillé pistol), bonus de défaite, raccourcis clavier `[1–4]` et `[Espace]`.
- **Immersion & intégrité :** 48 scénarios rôle × map, highlights automatiques, conférence de presse pré-match, interview 6 langues, toggle cheat et hackusations.
- **Timeline :** résumé round par round conservé pour le dernier match `FACEIT` (non écrasé par un match `ESEA`).

## 3. Mercato & Contrats

- **Parité `5/5` :** chaque équipe active garde `5` joueurs ; un effectif à `4/5` bloque les matchs jusqu'au recrutement d'un 5e joueur.
- **Buyouts & deals :** rachat sec (`full`), échelonné (`installment`, `-15%`) ou avec clause de revente (`resale_clause`, paliers `10% / 15% / 25%`).
- **Trades à 2 et 3 équipes :** échanges multi-écuries selon les besoins réels des équipes IA, avec héritage de contrat.
- **Prêts 6 mois :** prêt sortant avec progression mensuelle, fillers Academy uniques, rappel anticipé, option d'achat (`85%`) et contre-offre (`+10%`).
- **Agents libres & scouting :** pool `$0 buyout`, scouting jeunes prodiges `15–19 ans` (`public/hltv-prospects.json`), watchlist et alertes fin de contrat.
- **Pouvoir du capitaine :** kick, trade, changement de coach, objectif mensuel de roster (`Leader Exemplaire`) et prolongations coéquipiers.
- **Mercato autonome IA :** swaps IA↔IA mensuels, propositions entrantes, `DEADLINE DAY` pré-Major avec guerres d'enchères et fil `𝕏 Pulse`.

## 4. Économie

- **Salaires par ère :** multiplicateur historique (`0.35× → 1.15×` entre `2013` et `2027+`) appliqué aux salaires, offres, tryouts, primes et frais.
- **Salary Cap & FFP :** plafond par tier, ère et trophées ; alertes `Cap Crunch`, rabais buyout `-15%`, `Trade Block` et `Salary Dump`.
- **Structure & finances :** trésorerie, ledger filtrable, dotations S-Tier/Major, clauses `sell-on` bidirectionnelles, export CSV protégé contre les formules.
- **Revenus perso & médias :** agents esport (bonus négo et commission), sponsors équipementiers/marques, `YouTube / Twitch`, merch, fan club VIP, showmatch caritatif.
- **Skins & matos :** caisses filtrées par ère, float, `StatTrak™`, autographes, souvenirs, pins, `Trade-Up`, marché skins et config écran/gear (`60–540 Hz`).
- **Paris & anti-abus :** paris intégrés aux matchs `HLTV`, plafond selon bankroll, règle `ESIC / 322` si pari sur sa propre équipe.

## 5. Compétitions & Scène Mondiale

- **FACEIT :** Elo officiel (`K=50`, borné `100–5000`), `Solo Q / Duo / Trio / 5-Stack` (`+3 / -2` à `4/4` amis), série, alerte anti-tilt et détail `Δ Elo` réel.
- **ESEA :** 14 rangs (`D- → Rank S`), saison régulière 14 matchs (coûts `-16⚡ / -12⚡ / -6⚡` gardés), playoffs `Top 4` (demi-finale + finale en 1 map, trophée de division).
- **Académies & LANs :** académies historiques, bourses, prêts T2, tournois académies, coupes en ligne, vraies LANs locales, `All-Star` et stand-in T1.
- **Majors & Grand Slam :** qualifications adaptées à l'ère (`Classic 16`, `RMR 24`, `VRS 32` sans académies), `Pick'Em` Swiss/Playoffs, `Roster Lock`, `CS Grand Slam`.
- **HLTV & archives :** Top 32 mensuel (`0–1 000` pts), `15` années × `32` équipes, trophées et bans historiques sans spoiler, `HLTV Awards` annuel, Top 20 et calendrier `2013–2027+`.

## 6. Sauvegardes, PWA & Technique

- **Stack :** Vite 6, React 18, TypeScript strict (`strict`, `noUncheckedIndexedAccess`, `noImplicitReturns`, `forceConsistentCasingInFileNames`).
- **Sauvegardes locales :** `4` slots `localStorage`, backup atomique par slot, migrations versionnées, PRNG seedé (`Mulberry32`) et contrôle d'invariants.
- **Cloud & comptes (optionnels) :** Supabase Auth, sync `cloud_saves` (`≤ 150 Ko`, objet JSON vérifié), `profiles` protégés par RLS, `hof_scores` en lecture publique (`legacy`).
- **Export fiche carrière :** `.json` et `.md` en lecture seule + comparateur face-à-face (`≤ 64 Ko`) ; aucun import de sauvegarde jouable.
- **PWA & mobile :** manifeste, icônes `192/512`, Service Worker hors-ligne (`public/sw.js` excluant Supabase et `version.json`), responsive `360–1280px`.
- **Langues :** `6` langues (`FR`, `EN`, `ES`, `PT`, `RU`, `DE`), mode nuit/jour, audio Web Audio synthétisé, en-têtes CSP et `Referrer-Policy`.
- **CI / CD :** GitHub Actions (`Node 22`), Vitest, `tsc --noEmit`, budget bundle (`scripts/check-bundle-budget.mjs`), Playwright E2E et déploiement GitHub Pages.
