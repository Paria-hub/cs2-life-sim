# Team Pixel-Art Logos (`public/teams/`)

Drop crisp **32×32** or **48×48** PNG/WebP pixel-art team logos in this folder using lowercase kebab-case filenames matching the team name:

Examples:
- `team-vitality.png`
- `team-spirit.png`
- `g2-esports.png`
- `navi.png`
- `faze-clan.png`
- `mouz.png`
- `falcons.png`
- `astralis.png`
- `team-liquid.png`
- `furia.png`
- `virtus-pro.png`
- `fnatic.png`
- `ninjas-in-pyjamas.png`
- `titan.png`
- `verygames.png`
- `envyus.png`
- `sk-gaming.png`

Register each added file in `TEAM_LOGO_FILES` inside `src/components/TeamLogo.tsx` so zero missing-file `404` requests are emitted. All images are rendered with `image-rendering: pixelated` (Nearest-Neighbor scaling).
