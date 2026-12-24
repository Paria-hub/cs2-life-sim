# Cahier des Charges — CS2 Life Sim (`v0.0.1` Pré-Alpha)

> **Auteur / Propriétaire :** Paria (`Paria-hub`)
> **Statut actuel :** Pré-alpha technique **`v0.0.1`** (local, **non publié** sur GitHub Pages tant que la parité & la QA ne sont pas validées).
> **Version en ligne actuelle (production) :** `V19.2` (HTML/CSS/JS legacy) sur `https://paria-hub.github.io/cs2-life-sim/`.
> **Convention de versionage :** [`VERSIONING.md`](./VERSIONING.md) • **Journal des versions :** [`CHANGELOG.md`](./CHANGELOG.md).

---

## 1. Objectif & Vision Produit

**CS2 Life Sim** est un jeu web de simulation de carrière esport **Counter-Strike (CS:GO → CS2, 2013–2026)** jouable directement dans le navigateur, rapide à prendre en main, réaliste dans sa progression et protégé contre les abus/exploits.

### Principes directeurs
- **Accessible & rapide** : parties courtes, boucles claires (planning mensuel `6 AP`), sauvegarde locale automatique.
- **Authentique Counter-Strike** : ères historiques HLTV (2013–2026), formule Elo FACEIT officielle (`K=50`), Knife Round (`!stay` / `!switch`), échelle ESEA officielle (`D- → Rank S`), vrais tournois Académies (`United21`, `EPL`, `CCT`, `WePlay Academy League`).
- **Équilibré (Anti-abus)** : pas de farm infini AFK, pas d'import/export JSON de sauvegardes, revenus modestes et réalistes, verrouillage Mercato par Elo & Rating.
- **Confidentialité & Sécurité** : aucune donnée personnelle ni clé privée dans le code client (uniquement l'URL Supabase publique et sa `publishable key` protégée par RLS).

---

## 2. Architecture Technique & Standards TypeScript

Conformément à la documentation officielle **TypeScript** (`typescriptlang.org`), la pré-alpha **`v0.0.1`** repose sur **Vite + React 18 + TypeScript strict**.

### Standards `tsconfig.json` adoptés / cibles
| Flag | Rôle | Statut actuel |
| :--- | :--- | :--- |
| `strict: true` | Active `noImplicitAny`, `strictNullChecks`, `strictFunctionTypes`, `useUnknownInCatchVariables`, etc. | ✅ Actif |
| `noUnusedLocals` / `noUnusedParameters` | Zéro variable ou paramètre mort | ✅ Actif |
| `noFallthroughCasesInSwitch` | Évite les bugs silencieux dans les `switch` | ✅ Actif |
| `noUncheckedIndexedAccess` | Sécurise les accès `arr[i]` / dictionnaires (`T \| undefined`) | 🎯 Cible `v0.0.2` |
| `noImplicitReturns` | Garantit un retour explicite sur chaque branche | 🎯 Cible `v0.0.2` |
| `forceConsistentCasingInFileNames` | Évite les erreurs d'imports entre Windows et Linux (GitHub Actions) | 🎯 Cible `v0.0.2` |

### Application web progressive (PWA)

Référence : [MDN, Progressive web apps](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps). Objectif : installer le jeu comme une application et pouvoir continuer sa carrière sans connexion.

| Exigence | Détail | Statut actuel |
| :--- | :--- | :--- |
| HTTPS | Fourni par GitHub Pages | ✅ Actif |
| Manifeste | `public/manifest.webmanifest` relié à `index.html` : `name`, `short_name`, `start_url`, `scope`, `display: standalone`, couleurs | ✅ Actif |
| Icônes | PNG `192×192` et `512×512`, plus une icône `maskable` séparée (aujourd'hui : un seul SVG) | 🎯 Cible `v0.1.0` |
| Identité | Champ `id` stable dans le manifeste | 🎯 Cible `v0.1.0` |
| Hors ligne | Service worker qui met en cache l'interface et les ressources du jeu | 🎯 Cible `v0.1.0` |
| Fonctions en ligne | Sans réseau, le classement et le compte affichent un message clair ; les réponses Supabase ne sont jamais mises en cache | 🎯 Cible `v0.1.0` |
| Mise à jour | Une nouvelle version remplace l'ancien cache, sans toucher aux sauvegardes locales | 🎯 Cible `v0.1.0` |

**Critères d'acceptation** : installation réussie sur Chrome ou Edge (ordinateur) et sur Android ; relance hors ligne avec chargement d'une carrière existante ; mise à jour vérifiée avec les 4 emplacements de sauvegarde intacts.

### Découpage modulaire (`src/`)
```text
src/
  types/game.ts            → Contrats de données stricts (Single Source of Truth)
  data/
    gameData.ts            → 32 équipes HLTV, 21 pros, 24 académies, sponsors, streameurs, ESEA
    extraData.ts           → Setup PC (+Mousepad), caisses, staff pro, marché noir
    creatorData.ts         → Origines familiales, 11 traits, rôles (+Coach HoF), prestige
    eventsData.ts          → 9 événements narratifs (dont 322 permaban)
    patchNotes.ts          → Source unique de vérité pour APP_VERSION & modale Patch Notes
  i18n/index.ts            → Détection auto langue Windows + ?lang=XX + mois localisés (FR/EN/ES/PT/RU)
  engine/
    utils.ts               → Elo FACEIT, Étoiles 1★–5★, Hype, Chimie, formatMoney, RPC Supabase
    saveManager.ts         → 4 slots locaux (sans import/export JSON) + migration V19 → V20
    gameLogic.ts           → Création de carrière, coéquipiers, sélection rival
    sound.ts               → Web Audio API toggle (🔊 / 🔇)
    supabaseStats.ts       → Lecture compteur global (joueurs / carrières)
  components/
    StartScreen.tsx        → Créateur complet, spins, 4 slots, Mode Nuit/Jour
    MatchRoom.tsx          → 5v5, Veto 9 maps, Knife Round, Serveur/IP, Timeout, timing mini-game, Interview
    EndScreen.tsx          → KPIs fin de carrière, 4 reconversions, highlights
    TeamLogo.tsx           → Logos SVG inline des 32 équipes
    ProPortrait.tsx        → Portraits studio SVG HLTV
    tabs/                  → 15 onglets dédiés (Faceit, Esea, Comps, Academy, Contracts, SeekTeam, ProTeam, Hltv, Youtube, Relations, Shop, Cases, DarkMarket, Hof)
    modals/                → DropsModal, PickemModal, AwardsModal, EventModal, FeedbackModal, AdminModal (?admin=1)
```

---

## 3. Périmètre Fonctionnel (Modules)

1. **Créateur & Multi-sauvegardes**
   - Pseudo, anniversaire complet (jour/mois/année), **7 ères** (`2013 → 2025`), difficulté (`Normal / Difficile`), 6 régions, 6 rôles (dont `Coach (HoF)` secret).
   - **Origine Familiale (10 spins)**, **Prestige** (`cs2_life_sim_prestige_pts`, `+1 Spin` pour 500 pts), **5 spins traits indépendants**, table des `% de drop`.
   - **4 emplacements de sauvegarde locaux** maximum (migration auto de `cs2_life_sim_v3_save` → Slot 1). **Pas d'import/export JSON** (anti-triche).
2. **Planning `6 AP` & Anti-abus**
   - 3 créneaux visuels (`🌅 Matinée`, `☀️ Après-midi`, `🌙 Soirée`) + barre de 6 pastilles.
   - Quotas : `KovaaK's 1×/j`, `Grind Aim 2×/j`, `Live Twitch 1×/j`, `Sieste 1×/j`, `Sport 3×/sem`, `Caféine 2/mois`.
   - Travail du matin obligatoire (`1/3` chance de journée de merde : `-6 Forme, -7 Mental`), sans softlock à `0 AP`.
   - Skip strict (`1/1` semaine, `1/1` mois rechargé par Level Up FACEIT, `1/1` an) avec **gel des revenus passifs/Twitch/Famille riche** et protection Elo (`-100` max).
3. **Compétitif (`FACEIT`, `ESEA`, `LAN / Cups`, `Match Room 5v5`)**
   - **Match Room 5v5** : 9 maps (`Vertigo` incluse), Veto Lobby King, Knife Round officiel (`CT !stay` / `T !switch`), serveur (`Paris / Frankfurt / Stockholm`) + `📋 IP`, `⏸ Timeout`, mini-jeu timing rétréci par le **Tilt**, scoreboard, interview.
   - **FACEIT** : `LVL 1–10` jusqu'à `4 100` Elo, Stack selector (`Solo / Duo / Trio / 5-Stack`).
   - **ESEA** : échelle officielle **14 rangs** (`D- → Rank S`), abonnements, poule de 8 équipes, ligue.
   - **LAN / Cups** : 6 compétitions (dont `Online Qualifier Closed EU` et **`MAJOR CS`**), voyage Éco/Confort, PRAC, coachs payants dès **2 000 Elo**.
4. **Académies Pro (`14–17 ans`)**
   - **24 académies** filtrées par époque (`minYear` / `maxYear`), score de **Hype (`0–100`)**, essai bootcamp (`3 maps`, `-1 AP`), indemnité modeste (`150–400 $/mois`).
   - **4 coéquipiers nommés** + **Chimie (`0–100%`)**, `Team building`, **Scrim mensuel vs équipe première**, vrais tournois (`United21`, `EPL`, `CCT Contenders/Series`, `WePlay Academy League LAN`), promotion équipe première.
5. **Contrats NBA 2K, Rivalités & Étoiles (`1★–5★`)**
   - Verrouillage Mercato (`T3: 1 650 Elo`, `T2: 2 250 Elo & 1.04 R`, `T1: 2 850 Elo & 1.12 R`).
   - Durée en années (`1–3 ans`), salaires modestes, barre de **Confiance GM (`0–100%`)**, **Trade Request** verrouillé An 1.
   - **Top 5 Mondial** : `2 Majors en 2 ans`, `Rating ≥ 1.16`, `Chimie ≥ 70%`.
   - **Remplacer un joueur `5★`** : objectif An 1 (`1 Major + 1 MVP`) → quête **GOAT de la Team**.
   - **DM énervé de rivalité** à la signature.
6. **Scène Médias & Économie**
   - **HLTV** : Top 32 trié par points, 21 pros (portraits studio SVG), modales Équipe/Joueur, paris rapides `100 $`, matchs pro simulés, mercato, **Pick'Em Major**, **HLTV Awards**.
   - **YT / Twitch** : 4 vidéos YT, Live Twitch, **5 Sponsors CS** (`SkinsMonkey`, `CSFloat`, `Hellcase`, `Tradeit`, `Petit YouTuber CS`) obligatoires avant les **6 Streameurs** (checklist ✅/❌).
   - **Setup PC** (+`Mousepad`, `4:3 / 16:9`, fibre, boissons), **Caisses** (8 officielles avec vrais skins, `High-Roller 200 $`, `Souvenir`, `Trade-Up`), **Marché Noir** (arc fictif, permaban `100%` suspicion), **HoF** (`Top 100` Supabase, locales, Mur de la Honte, `EndScreen`).
7. **Transverse**
   - **Mode Nuit / Jour (`🌙/☀️`)**, **Son (`🔊/🔇`)**, **Feedback**, **Admin Debug** (`?admin=1` uniquement), **i18n auto** (`FR / EN / ES / PT / RU`).

---

## 4. Exigences Qualité, Tests & Release

- **Tests unitaires** : `npm test` (**Vitest**) — Elo FACEIT, Étoiles, Valeur marchande, Hype, Chimie, `formatMoney`, migration V19 → V20 (`9/9 PASS`).
- **Typage & Build** : `npm run build` (`tsc --noEmit && vite build`) = **`0` erreur**.
- **QA Navigateur** : passage QA en direct sur `localhost` (`0` erreur console runtime) avant toute publication.
- **Déploiement** : GitHub Actions (`.github/workflows/deploy.yml`) vers GitHub Pages **uniquement après validation explicite**.

---

## 5. Backlog priorisé (`v0.0.2` → `v0.1.0`)

- **`v0.0.2`** :
  - Activer `noUncheckedIndexedAccess`, `noImplicitReturns`, `forceConsistentCasingInFileNames` dans `tsconfig.json`.
  - Corriger le warning React `borderLeft` / `borderColor` dans `EndScreen.tsx`.
  - Persister `ESEA pass/classement`, `activeCoachId`, `doneCollabs`, `affinities`, `hackusations` et `awardsHistory` dans `PlayerState`.
- **`v0.0.3`** :
  - `Seek Team` marketplace complet (12 candidats + filtres rôle + `Compat %`).
  - Grille `Map Pool` personnel (9 maps) dans `Contrats`.
  - Bouton `📋 Partager` + tri dans `HoF`.
  - Traduction complète de l'intérieur des onglets (`EN / ES / PT / RU`).
- **`v0.1.0` (Alpha publique)** :
  - PWA complète : icônes PNG, `id`, service worker, jeu hors ligne et mise à jour sans perte de sauvegarde (voir section 2).
  - Parité **100 %** + QA complète verte → bascule sur GitHub Pages (`main`).
