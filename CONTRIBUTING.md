# Contributing to CS2 Life Sim

Thanks for helping improve CS2 Life Sim! Follow these steps for your first contribution.

## First Contribution Walkthrough

1. **Fork and clone** the repository, then install dependencies using **Node.js 22**:
   ```bash
   git clone https://github.com/Paria-hub/cs2-life-sim.git
   cd cs2-life-sim
   npm install
   ```
2. **Start from an up-to-date `dev` branch** and create a short-lived feature branch:
   ```bash
   git checkout dev
   git pull origin dev
   git checkout -b feat/short-name
   ```
3. **Keep changes focused:** one coherent task per branch. Read [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) before editing core files.
4. **Follow project invariants:** keep 5 active players per roster, seed randomness where deterministic, translate UI strings into all 6 languages (`FR`, `EN`, `ES`, `PT`, `RU`, `DE`), and keep pre-alpha locks intact on `StartScreen.tsx`.
5. **Verify locally before opening a PR:**
   ```bash
   npm run typecheck
   npm test
   npm run build
   node scripts/check-bundle-budget.mjs
   npm run test:e2e
   ```
6. **Open a Pull Request into `dev`** using `.github/pull_request_template.md`, explaining what changed and how you tested it.

## Branch Strategy

- **`main`** — production branch deployed to GitHub Pages. No direct pushes.
- **`dev`** — integration branch. Pull Requests merge here via **Squash and merge**.
- **Feature branches** — branch from `dev`:
  - `feat/<short-name>` — new gameplay feature
  - `fix/<short-name>` — bug fix
  - `refactor/<short-name>` — code cleanup without behavior change
  - `chore/<short-name>` — tooling, tests, or maintenance
  - `docs/<short-name>` — documentation only
  - `hotfix/<short-name>` — urgent production fix from `main`, merged back into `dev`

## Commit Messages

Use short Conventional Commits: `feat: ...`, `fix: ...`, `refactor: ...`, `chore: ...`, `docs: ...`.

## Releases

Only validated builds merge from `dev` to `main` via merge commit (see [`VERSIONING.md`](./VERSIONING.md)).
