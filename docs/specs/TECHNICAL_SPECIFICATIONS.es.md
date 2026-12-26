[Français](../../TECHNICAL_SPECIFICATIONS.md) · [English](./TECHNICAL_SPECIFICATIONS.en.md) · **Español**
[Português](./TECHNICAL_SPECIFICATIONS.pt.md) · [Deutsch](./TECHNICAL_SPECIFICATIONS.de.md) · [Русский](./TECHNICAL_SPECIFICATIONS.ru.md)

# Especificaciones Técnicas y Funcionales — CS2 Life Sim (`v0.0.1` Pre-Alfa)

> **Propietario:** Paria (`Paria-hub`) · **Web:** `https://paria-hub.github.io/cs2-life-sim/`
> **Estado CI:** [![CI](https://github.com/Paria-hub/cs2-life-sim/actions/workflows/ci.yml/badge.svg?branch=dev)](https://github.com/Paria-hub/cs2-life-sim/actions/workflows/ci.yml)
> **Historial completo:** [`CHANGELOG.md`](../../CHANGELOG.md) · **Arquitectura:** [`docs/ARCHITECTURE.md`](../ARCHITECTURE.md)

---

## 1. Carrera y Bucle Principal

- **Creador de jugador:** apodo (filtro de pros y homóglifos), fecha de nacimiento (14–30 años), origen y 2 rasgos (rerolls guardados ante `F5`).
- **Eras:** `8` eras de inicio (`2013, 2015, 2017, 2019, 2021, 2023, 2025, 2027`) que cubren `15` años (`2013–2027+`).
- **Bloqueos pre-alfa:** **Difícil / Realism+**, **Head Coach** y los **5 Desafíos de Carrera** siguen bloqueados en la pantalla inicial.
- **Bucle mensual:** `6 AP` al mes para partidos, entrenamientos, scrims, stream, scouting y relaciones.
- **Edad y salud:** topes de stats irreversibles (`30–33` gradual, `34+` fuerte), riesgo de lesión/burnout (`-1 AP`) y psicólogo deportivo.
- **Trabajos y gastos:** empleos según la edad (`< 18`, media jornada, jornada completa), gastos mensuales, desactivados en contratos altos.
- **Relaciones y actitud:** pros desbloqueados tras encuentro real, afinidad, Pacto Dúo, `Team Chemistry 2.0`, diálogos críticos (capitanía, banquillo o expulsión).
- **Retiro y Hall of Fame:** objetivos, trofeos, línea temporal, ventajas de prestigio, Muro de la Vergüenza y resúmenes `.md`/`.json`.

## 2. Partidos (`Match Room 5v5`)

- **Preparación:** veto de mapas con winrate personal, servidor/IP, knife round (`!stay` / `!switch`), rondas de pistolas (`R1`/`R13`) y timeout.
- **Reglas por era:** `MR15` (`≤ 2023`) y `MR12` (`2024+`), cambio único `CT ↔ T` al descanso y prórroga `MR3` (`$10,000`, cambio cada 3 rondas).
- **Marcador y tácticas:** marcador en vivo `5v5` (`K/D/A`, `ADR`, `HS%`, duelos iniciales, clutches, `MVP`), notas `CT`/`T` y 5 llamadas por bando.
- **Economía y atajos:** compras `Full / Force / Eco / Save AWP` (bloqueado en pistolas), bonus de derrota y atajos `[1–4]` y `[Espacio]`.
- **Inmersión e integridad:** 48 escenarios rol × mapa, highlights automáticos, rueda de prensa previa, entrevista en 6 idiomas y toggle cheat con hackusations.
- **Timeline:** historial ronda por ronda guardado para el último partido `FACEIT` (no se borra con `ESEA`).

## 3. Mercato y Contratos

- **Paridad `5/5`:** cada equipo activo mantiene `5` jugadores; con `4/5` los partidos quedan bloqueados hasta completar plantilla.
- **Cláusulas de compra:** pago completo (`full`), plazos (`installment`, `-15%`) o reventa (`resale_clause`, niveles `10% / 15% / 25%`).
- **Trades de 2 y 3 equipos:** intercambios según necesidades reales de los equipos IA, heredando contratos.
- **Cesiones de 6 meses:** mejora mensual, suplentes Academy únicos, regreso anticipado, opción de compra (`85%`) y contraoferta (`+10%`).
- **Agentes libres y scouting:** jugadores a `$0 buyout`, jóvenes promesas `15–19` años (`public/hltv-prospects.json`), watchlist y alertas.
- **Poder del capitán:** expulsar, tradear, cambiar coach, objetivo mensual de plantilla (`Líder Ejemplar`) y renovaciones.
- **Mercado autónomo IA:** traspasos IA↔IA mensuales, ofertas entrantes, `DEADLINE DAY` pre-Major con pujas y noticias `𝕏 Pulse`.

## 4. Economía

- **Salarios por era:** multiplicador histórico (`0.35× → 1.15×` entre `2013` y `2027+`) aplicado a sueldos, ofertas, tryouts, premios y tasas.
- **Salary Cap y FFP:** límites por tier, era y trofeos; alertas `Cap Crunch`, descuento `-15%`, `Trade Block` y `Salary Dump`.
- **Finanzas del club:** presupuesto, libro filtrable, premios S-Tier/Major, cláusulas `sell-on` bidireccionales y CSV protegido contra fórmulas.
- **Ingresos y medios:** agentes esport, patrocinadores de marcas y periféricos, `YouTube / Twitch`, merch, club VIP y partido benéfico.
- **Skins y equipo:** cajas por era, float, `StatTrak™`, autógrafos, souvenirs, pins, `Trade-Up`, mercado de skins y monitor/gear (`60–540 Hz`).
- **Apuestas e integridad:** apuestas en partidos `HLTV`, tope según bankroll y regla `ESIC / 322` si apuestas a tu propio equipo.

## 5. Competiciones y Escena Mundial

- **FACEIT:** Elo oficial (`K=50`, `100–5000`), `Solo Q / Duo / Trio / 5-Stack` (`+3 / -2` con `4/4` amigos), rachas, alerta tilt y detalle `Δ Elo` real.
- **ESEA:** 14 rangos (`D- → Rank S`), liga de 14 partidos (`-16⚡ / -12⚡ / -6⚡`), playoffs `Top 4` (semis y final a 1 mapa, trofeo de división).
- **Academias y LANs:** academias históricas, becas, cesiones T2, torneos de academia, copas online, LANs locales, `All-Star` y stand-in T1.
- **Majors y Grand Slam:** clasificación por era (`Classic 16`, `RMR 24`, `VRS 32` sin academias), `Pick'Em` Swiss/Playoffs, `Roster Lock` y `CS Grand Slam`.
- **HLTV y archivos:** Top 32 mensual (`0–1.000` pts), `15` años × `32` equipos, trofeos y bans históricos sin spoilers, `HLTV Awards`, Top 20 y calendario.

## 6. Guardado, PWA y Stack Técnico

- **Stack:** Vite 6, React 18, TypeScript estricto (`strict`, `noUncheckedIndexedAccess`, `noImplicitReturns`, `forceConsistentCasingInFileNames`).
- **Guardado local:** `4` slots en `localStorage`, copia atómica por slot, migraciones versionadas, PRNG con seed (`Mulberry32`) y guardas de invariantes.
- **Cloud y cuentas (opcional):** Supabase Auth, `cloud_saves` (`≤ 150 KB`, objeto JSON), `profiles` con RLS y `hof_scores` de solo lectura (`legacy`).
- **Exportaciones de resumen:** `.json` y `.md` de solo lectura + comparador (`≤ 64 KB`); sin importación de partidas jugables.
- **PWA y móvil:** manifiesto, iconos `192/512`, Service Worker offline (`public/sw.js` excluyendo Supabase y `version.json`), diseño `360–1280px`.
- **Idiomas y seguridad:** `6` idiomas (`FR`, `EN`, `ES`, `PT`, `RU`, `DE`), tema oscuro/claro, Web Audio, cabeceras CSP y `Referrer-Policy`.
- **CI / CD:** GitHub Actions (`Node 22`), Vitest, `tsc --noEmit`, límite de bundle (`scripts/check-bundle-budget.mjs`), Playwright E2E y GitHub Pages.
