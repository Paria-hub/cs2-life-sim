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

## Batch conversion (1 command)

Put your authorized local images (`.png`, `.jpg`, `.jpeg`, `.bmp`) into a folder (e.g. `team-logos-raw/`) named after each team (`team-vitality.jpg`, `team-spirit.png`, etc.), then run:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/pixelate-teams.ps1 -InputDir team-logos-raw
```

The script outputs crisp `32×32` quantized pixel-art PNGs into `public/teams/` and prints the ready-to-paste `TEAM_LOGO_FILES` mapping.
