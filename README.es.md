[English](./README.md) · [Français](./README.fr.md) · **Español** · [Português](./README.pt.md) · [Deutsch](./README.de.md) · [Русский](./README.ru.md)

# CS2 Life Sim — Road to Tier 1

Un simulador web de carrera esports de Counter-Strike (`CS:GO → CS2`, 2013–2027+) para jugadores y fans de la escena profesional.

<p>
  <a href="https://paria-hub.github.io/cs2-life-sim/">
    <img src="https://img.shields.io/badge/%E2%96%B6_JUGAR_AHORA-paria--hub.github.io%2Fcs2--life--sim-f97316?style=for-the-badge" alt="Jugar a CS2 Life Sim online" />
  </a>
  <a href="https://github.com/Paria-hub/cs2-life-sim/actions/workflows/ci.yml">
    <img src="https://github.com/Paria-hub/cs2-life-sim/actions/workflows/ci.yml/badge.svg?branch=dev" alt="Estado CI" />
  </a>
</p>

**[Jugar ahora →](https://paria-hub.github.io/cs2-life-sim/)**

## Capturas

| Creador de jugador | Match Room 5v5 en directo | Rankings HLTV y calendario |
| :---: | :---: | :---: |
| ![Pantalla de creación de jugador](./docs/images/creator.png) | ![Match Room 5v5 en directo](./docs/images/match-room.png) | ![Rankings HLTV y calendario](./docs/images/hltv.png) |

## Características clave

- **15 años de Counter-Strike (2013–2027+):** 8 eras de inicio con rosters, mapas, reglas (`MR15`/`MR12`) y torneos históricos.
- **Match Room 5v5 jugable:** veto, knife round, rondas de pistolas, llamadas tácticas (`CT`/`T`), prórroga (`MR3`), marcador en vivo y entrevista.
- **Mercato y contratos:** buyouts, cesiones, opciones de compra, trades de 2 y 3 equipos, agentes libres, salary cap y traspasos autónomos de la IA.
- **Circuito competitivo:** `FACEIT` (Elo hasta `5000`), `ESEA` (14 rangos + playoffs Top 4), academias, copas, LANs y Majors.
- **Offline y multilingüe:** 4 slots locales con backup atómico, nube Supabase opcional, PWA instalable y 6 idiomas (`FR`, `EN`, `ES`, `PT`, `RU`, `DE`).

## Cómo se juega

- **Objetivo:** crea un jugador (14–30 años), sube desde colas locales hasta equipos Tier 1 y Majors, y retírate al Hall of Fame.
- **Un mes:** cada turno es un mes. Trabaja o entrena por la mañana si estás libre, gasta tus puntos de acción y pulsa **Siguiente mes** (salarios, edad, rankings y mercado).
- **Los 6 AP:** empiezas cada mes con `6` puntos de acción (`AP`) para partidos, entrenamientos, scrims, streams, scouting y relaciones. Las lesiones o el burnout pueden reducirlos temporalmente.

## Instalación local

Requiere **Node.js 22** (igual que `.github/workflows/ci.yml` y `.github/workflows/deploy.yml`).

```bash
git clone https://github.com/Paria-hub/cs2-life-sim.git
cd cs2-life-sim
npm install
npm run dev
```

Abre `http://localhost:5173/cs2-life-sim/`.

## Comandos

| Comando | Descripción |
| :--- | :--- |
| `npm run dev` | Inicia el servidor local de Vite con recarga en caliente |
| `npm run typecheck` | Comprueba el tipado estricto (`tsc --noEmit`) |
| `npm run build` | Verifica tipos y compila la versión de producción en `dist/` |
| `npm test` | Ejecuta las pruebas unitarias y de regresión con Vitest |
| `npm run test:e2e` | Ejecuta Playwright (`360px`, `390px`, `430px`, `1280px`) |
| `npm run preview` | Sirve la build de producción en local |

## Estructura

```text
src/
  types/game.ts       # Contratos TypeScript del estado del juego
  data/               # Equipos, rosters por era, eventos, mapas, sponsors, notas
  engine/             # Lógica pura, guardados, auth, telemetría y tests
  i18n/               # Diccionarios y utilidades para los 6 idiomas
  components/         # Pantallas, pestañas, modales y UI reutilizable
public/               # Iconos, fondos, logos pixel art y Service Worker
supabase/             # Esquemas SQL, políticas RLS y funciones RPC
tests/e2e/            # Pruebas end-to-end Playwright
docs/                 # Guía de arquitectura y especificaciones traducidas
```

Consulta [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) (en inglés) para entender la estructura interna.

## Estado del proyecto

**Pre-alfa (`v0.0.1`).** Jugable en navegador y desplegado desde `main`.

Límites conocidos: **Difícil / Realism+**, **Head Coach** y los **5 Desafíos de Carrera** siguen bloqueados en la pantalla inicial. La lógica solo corre en el cliente; Supabase protege cuentas, nube y acceso servidor. `HofTab` lee la tabla `hof_scores` (`legacy`), mientras el retiro archiva localmente.

## Contribuir, Seguridad, Licencia y Créditos

- [`CONTRIBUTING.md`](./CONTRIBUTING.md) · [`SECURITY.md`](./SECURITY.md) · [`LICENSE`](./LICENSE) (**GNU AGPL-3.0**, solo código) · [`CREDITS.md`](./CREDITS.md) · [`CONTRIBUTORS.md`](./CONTRIBUTORS.md) · [`CHANGELOG.md`](./CHANGELOG.md) · [`TECHNICAL_SPECIFICATIONS.md`](./TECHNICAL_SPECIFICATIONS.md) ([ES](./docs/specs/TECHNICAL_SPECIFICATIONS.es.md))

## Aviso

Proyecto de fan no oficial, sin afiliación con Valve Corporation, HLTV, FACEIT, ESEA ni los equipos o jugadores citados.
