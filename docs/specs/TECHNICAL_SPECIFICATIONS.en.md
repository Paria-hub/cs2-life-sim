[Français](../../TECHNICAL_SPECIFICATIONS.md) · **English** · [Español](./TECHNICAL_SPECIFICATIONS.es.md) · [Português](./TECHNICAL_SPECIFICATIONS.pt.md) · [Deutsch](./TECHNICAL_SPECIFICATIONS.de.md) · [Русский](./TECHNICAL_SPECIFICATIONS.ru.md)

# Functional & Technical Specifications — CS2 Life Sim (`v0.0.1`)

> **Author / Owner:** Paria (`Paria-hub`)  
> **Current Status:** Playable pre-alpha **`v0.0.1`** continuously deployed at `https://paria-hub.github.io/cs2-life-sim/` (`main`).  
> **Versioning:** [`VERSIONING.md`](../../VERSIONING.md) • **Changelog:** [`CHANGELOG.md`](../../CHANGELOG.md).

---

## 1. Product Vision & Goals

**CS2 Life Sim** is a browser & PWA esports career simulator for **Counter-Strike (CS:GO → CS2, 2013–2027+)** designed to be fast to pick up, authentic in progression, and hardened against exploits.

### Core Principles
- **Fast & Accessible**: short turns, clear monthly loop (`6 AP`), automatic local persistence (`4` slots with atomic backup).
- **Authentic Counter-Strike**: year-by-year December HLTV rankings (`2013–2027+`), 3-pillar HLTV model (`Achievements 500 + Form 200 + Recent LANs 300`), official FACEIT Elo (`K=50`), Knife Round (`!stay` / `!switch`), 14-rank ESEA ladder (`D- → Rank S`), and authentic Academies (`United21`, `EPL`, `CCT`, `WePlay Academy League`).
- **Balanced (Anti-Exploit)**: no infinite AFK farming, no raw JSON save import/export, realistic salaries, pro & leetspeak nickname protection, Elo/Rating-gated Transfers.
- **Privacy & Security**: zero personal data or private keys in client code (public Supabase URL + `anon` key protected by RLS + admin RBAC).

---

## 2. Technical Architecture & TypeScript Standards

Built on **Vite + React 18 + strict TypeScript** (`63` Vitest tests, `0` build errors).

### `tsconfig.json` Strictness
| Flag | Purpose | Status |
| :--- | :--- | :--- |
| `strict: true` | Enables `noImplicitAny`, `strictNullChecks`, `strictFunctionTypes`, `useUnknownInCatchVariables`, etc. | ✅ Active |
| `noUnusedLocals` / `noUnusedParameters` | Zero dead variables or parameters | ✅ Active |
| `noFallthroughCasesInSwitch` | Prevents silent `switch` fallthrough bugs | ✅ Active |
| `noUncheckedIndexedAccess` | Guards `arr[i]` and dictionary lookups (`T \| undefined`) | ✅ Active |
| `noImplicitReturns` | Enforces explicit returns on every branch | ✅ Active |
| `forceConsistentCasingInFileNames` | Prevents Windows vs Linux import casing issues | ✅ Active |

### Progressive Web App (PWA) & Mobile Responsive
Reference: [MDN — Progressive web apps](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps).

| Requirement | Detail | Status |
| :--- | :--- | :--- |
| HTTPS | Provided by GitHub Pages | ✅ Active |
| Web Manifest | `public/manifest.webmanifest` linked in `index.html` (`display: standalone`, theme colors) | ✅ Active |
| Icons | PNG `192×192` (`icon-192.png`), `512×512` (`icon-512.png`, `any maskable`) + `icon.svg` + `apple-touch-icon` | ✅ Active |
| Offline Support | Service Worker (`public/sw.js`): Network-first HTML, Stale-while-revalidate assets, bypasses Supabase & `version.json` | ✅ Active |
| Android / iOS / PC Install | `📲 Install` button (`beforeinstallprompt` + 5-language iOS Safari guide) & Apple Web App meta tags | ✅ Active |
| Mobile Responsive | `≤ 900px` / `≤ 640px` breakpoints, `safe-area-inset-*`, zero iOS input auto-zoom | ✅ Active |

---

## 3. Functional Scope

1. **Creator & Multi-Saves**: Nickname (pro-name guard), full birthday (minor `< 18` vs adult `≥ 18`), **8 eras** (`2013 → 2027+`), 6 regions (with nationality hint), 6 roles (incl. secret `Coach (HoF)`), F5-persisted Origin/Trait spins, 4 local slots.
2. **Monthly `6 AP` Loop & Jobs**: `Morning / Afternoon / Evening`, age-gated jobs (`Part-Time` / `Full-Time 35h`), irreversible age decline (`30–33` / `34+`), live update banner without F5 (`Supabase live_revision` + `version.json`).
3. **Competitive**: `5v5 Match Room` (Veto, Knife Round, 48 Role × Map scenarios, Cheat Toggle & Hackusations), `FACEIT`, `ESEA` (14 ranks), `LAN / Cups`, `Structure` & `Academies`.
4. **HLTV Scene & Media**: Year-by-year Top 32 (`2013–2027+`) + December HLTV Archives, `480/480` authentic rosters (`15` years × `32` teams), `Major Pick'Em`, `HLTV Awards`, `𝕏 Pulse Esports`, `YT / Twitch`, `Cases`, `Black Market`, `Hall of Fame` & permanent `Wall of Shame`.
5. **Localization & Accessibility**: Full 5-language support (**`FR` / `EN` / `ES` / `PT` / `RU`**) verified by Vitest QA Gate, Dark/Light mode, Web Audio toggle.

---

## 4. Quality, Testing & Release

- **Unit Tests**: `npm test` (**Vitest**, `63/63` passing — rosters, 5-language i18n, 3-pillar HLTV, PWA).
- **Typecheck & Build**: `npm run build` (`tsc --noEmit && vite build`) = **`0` errors**.
- **CI / CD**: GitHub Actions (`.github/workflows/deploy.yml`) deploying `main` to GitHub Pages.
