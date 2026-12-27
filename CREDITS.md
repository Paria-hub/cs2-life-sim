# Credits & Asset Origins — CS2 Life Sim

The source code is licensed under **GNU AGPL-3.0** ([`LICENSE`](./LICENSE)). That license covers the **code only** — not third-party names, trademarks, or media listed below.

| Asset / Folder | Count | Origin & Rights Status |
| :--- | :--- | :--- |
| `public/teams/*.png` | 108 files | Pixelated 32×32 PNG logos generated via `scripts/pixelate-teams.ps1` (`633f65b`, `0691b4f`) from local esports emblem files. Source file URLs/licenses: **origine inconnue / à confirmer**. Organization names and logos remain trademarks of their respective owners. |
| `public/players/` | 0 photos | Contains `README.md` only. No third-party player photos are bundled. Player portraits are rendered as original 16×16 SVG pixel art in `src/components/ProPortrait.tsx`. |
| `public/bg-*.jpg` & `public/hero-arena.jpg` | 7 files | Background and hero arena illustrations (`bg-arena.jpg`, `bg-banned.jpg`, `bg-career.jpg`, `bg-compete.jpg`, `bg-media.jpg`, `bg-scene.jpg`, `hero-arena.jpg`; commits `8dd2016`, `b3b983d`, `c0c1d69`, `6bf16cb`, `074b41e`). Exact generator/source license: **origine inconnue / à confirmer**. |
| `public/icon.svg` | 1 file | Hand-authored 16×16 pixel-art SVG trophy icon (commits `1af3b4a`, `29bee86`). Covered by the repository code license (`GNU AGPL-3.0`). |
| `public/icon-192.png`, `public/icon-512.png` | 2 files | Rasterized PNG app icons (commit `480024a`). Exact export/generator tool: **à confirmer** (not recorded in repo). |
| `src/data/teamPixelLogos.ts` & `src/components/TrophySprite.tsx` | code | Hand-authored pixel matrices in TypeScript. Team emblems depicted remain trademarks of their respective owners. |
| Audio (`src/engine/sound.ts`) | code | Synthesized client-side with the Web Audio API (no external audio files). |
| `lucide-react` (`node_modules/lucide-react`) | npm package | Vector UI icons (`Award`, `Building2`, `Calendar`, `ChevronDown`, `ChevronUp`, `Crosshair`, `Download`, `Filter`, `Handshake`, `Shield`, `Swords`). Licensed under **ISC** ([lucide.dev](https://lucide.dev/license)); license notice preserved. |
| Pro player, team, map & event names (`src/data/`) | data | Historical Counter-Strike references used for an unofficial fan simulation. No affiliation with Valve, HLTV, FACEIT, ESEA, or listed teams. |

If you own any asset included here and want it credited or removed, please open a private report or issue.

## Candidate free replacements (verified via Promptcade, not downloaded yet)

To keep the visual style consistent and avoid unverified third-party licenses, these free packs are documented as optional drop-in replacements for assets marked `origine inconnue` above (nothing is bundled unless explicitly approved):

| Candidate | Replaces / Enhances | License | Credit Required |
| :--- | :--- | :--- | :--- |
| [Kenney UI Pack](https://kenney.nl/assets/ui-pack) | Optional flat UI buttons/panels | CC0 | No |
| [Kenney Interface Sounds](https://kenney.nl/assets/interface-sounds) / [Digital Audio](https://kenney.nl/assets/digital-audio) | Optional SFX (currently synthesized via Web Audio API) | CC0 | No |
| [ZzFX](https://github.com/KilledByAPixel/ZzFX) | Lightweight procedural web SFX | MIT | Keep license notice |
| [Poly Haven](https://polyhaven.com/license) | Neutral studio/ambient backgrounds (replace `bg-*.jpg` if needed) | CC0 | No |
