# PROMPTCADE.md — CS2 Life Sim

## Identité du projet
- **Nom** : CS2 Life Sim (`cs2-life-sim-v20`)
- **Moteur & Stack** : Web — React + TypeScript + Vite + Vitest + Playwright + Supabase (Auth / Cloud Saves / Stats)
- **Style** : Interface sombre esports or/noir (`bg-arena.jpg`, `hero-arena.jpg`), thème clair pris en charge, 100 % SVG/Canvas inline + Web Audio API (0 kB d'asset externe ajouté)
- **Langues** : 6 langues obligatoires (`fr`, `en`, `es`, `pt`, `ru`, `de`) via `pickLang` et `formatMoney(..., lang)`
- **Gratuits & Licences** : 100 % outils/assets gratuits vérifiés, licences tracées dans `CREDITS.md`

## Règles de production & garde-fous
- **Symbiose Promptcade × QA Red Team** : cadrage mots-clés + niveau avant implémentation, puis audit adversarial par un juge indépendant (contexte neuf), tests automatisés et captures réelles avant `GO`.
- **Budget technique** : `index-*.js < 400 KB` (cible `<= 340 KB`), zéro chunk circulaire Rollup, `HltvTab.tsx < 1 600` l., `mercatoEngine.ts < 2 000` l., zéro `.reverse()` dans `AppUpdateOverlays.tsx`.
- **Accessibilité** : `prefers-reduced-motion` respecté sur les animations et `MatchReplay2D`, focus clavier et `aria-pressed` / `aria-label` propres.
- **Sécurité & GitHub** : jamais de rapport de faille ou détail sensible dans les commits, PR ou issues publiques. Messages de commit neutres.

## Décisions verrouillées (ne pas modifier sans demande explicite)
- **Verrous pré-alpha** : difficulté `hard`, rôle `Coach`, et les 5 `#cs2-challenge` restent désactivés.
- **Différé** : test de retraite connectée `submit_hof_score` en ligne.
- **Assets conservés** : fonds `public/bg-*.jpg`, `hero-arena.jpg`, audio synthétique Web Audio API.
