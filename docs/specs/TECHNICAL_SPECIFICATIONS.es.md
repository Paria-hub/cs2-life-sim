[Français](../../TECHNICAL_SPECIFICATIONS.md) · [English](./TECHNICAL_SPECIFICATIONS.en.md) · **Español** · [Português](./TECHNICAL_SPECIFICATIONS.pt.md) · [Deutsch](./TECHNICAL_SPECIFICATIONS.de.md) · [Русский](./TECHNICAL_SPECIFICATIONS.ru.md)

# Especificaciones Técnicas y Funcionales — CS2 Life Sim (`v0.0.1`)

> **Autor / Propietario:** Paria (`Paria-hub`)  
> **Estado actual:** Pre-alfa jugable **`v0.0.1`** desplegada en `https://paria-hub.github.io/cs2-life-sim/` (`main`).  
> **Versionado:** [`VERSIONING.md`](../../VERSIONING.md) • **Registro de cambios:** [`CHANGELOG.md`](../../CHANGELOG.md).

---

## 1. Objetivo y Visión del Producto

**CS2 Life Sim** es un simulador web y PWA de carrera esports en **Counter-Strike (CS:GO → CS2, 2013–2027+)** rápido, realista y protegido contra exploits.

### Principios rectores
- **Accesible y rápido**: turnos cortos (`6 AP` mensuales), guardado local automático (`4` ranuras con respaldo atómico).
- **Counter-Strike auténtico**: rankings HLTV de diciembre año por año (`2013–2027+`), modelo HLTV de 3 pilares (`Achievements 500 + Form 200 + Recent LANs 300`), Elo oficial FACEIT (`K=50`), Knife Round (`!stay` / `!switch`), escala ESEA (`D- → Rank S`) y Academias reales.
- **Equilibrado (Anti-abuso)**: sin farm infinito AFK, sin import/export JSON, bloqueo de apodos pro y leetspeak.
- **Privacidad y Seguridad**: sin datos personales ni claves privadas en el cliente (Supabase RLS + RBAC admin).

---

## 2. Arquitectura Técnica, TypeScript y PWA

Basado en **Vite + React 18 + TypeScript estricto** (`99` tests Vitest, `0` errores de compilación) y **PWA completa** ([MDN — Progressive web apps](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps)):

- **TypeScript estricto**: `strict`, `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`, `noUncheckedIndexedAccess`, `noImplicitReturns`, `forceConsistentCasingInFileNames` — todos ✅ activos.
- **PWA instalable (Android / iOS / PC)**: `manifest.webmanifest`, iconos PNG `192×192` y `512×512`, Service Worker (`public/sw.js`) con modo sin conexión, botón `📲 Instalar` en pantalla de inicio, metaetiquetas Apple y diseño responsive móvil (`≤ 640px`, `safe-area-inset-*`).

---

## 3. Alcance Funcional y Calidad

1. **Creador y 4 Ranuras**: 8 eras (`2013–2027+`), 6 regiones, 6 roles (incl. `Coach` secreto), spins persistentes contra F5.
2. **Competitivo**: `Match Room 5v5` (Veto, Knife, 48 escenarios Rol × Mapa, sistema de integridad), `FACEIT`, `ESEA`, `LAN / Cups`, `Estructura` y `Academias`.
3. **Escena HLTV y Medios**: Top 32 por año + Archivo histórico de diciembre, `480/480` rosters reales, `Major Pick'Em`, `HLTV Awards`, `𝕏 Pulse`, `YT / Twitch`, `Cajas`, `Mercado Negro` y `Hall of Fame`.
4. **6 Idiomas y QA**: Soporte completo **`FR / EN / ES / PT / RU / DE`** verificado por QA Gate Vitest (`99/99` PASS) + despliegue automático en GitHub Pages.


---

## Sincronización v0.0.1+ (Lotes 1–3 y A–AF)
- **Carrera Pro y Endgame:** Agentes esports, Patrocinadores, Buyouts T1, Stickers Major, Roster Mania, Club propio, Gaming House y KPI Mensual del Coach.
- **Competición y Match Room:** RMR Open Qualifiers, Major Live Bracket (Swiss + Playoffs), FPL/Rank S, Bootcamp Anti-Strat, Stratbook, Super-Dúo, Calls IGL, Coach Live BO3 y Entrevistas.
- **Escena, Skins y Contenido:** Escenas Regionales, Newgens `2027+`, HLTV Fantasy, Skins 2.0 (Float, StatTrak™, Trade-Up, Cápsulas Stickers y Mercado Steam), Mentores 1-on-1, Desk Caster, Préstamo T2, Modo Insider en 𝕏 Pulse, Mapas Workshop por rol, 5 Desafíos Históricos y `Hardcore Ironman` bloqueado.
- **Técnica y PWA:** 6 idiomas (`FR / EN / ES / PT / RU / DE`), Cloud Save Supabase y E2E Playwright (`360px / 390px / 430px`).
- **Lotes AG–AV (v0.0.1+):** Modo `Realism+` (`1.35×`), Misiones Diarias, Bootcamp Int., Export CSV/JSON, Rol `Head Coach`, Sponsors Hardware, Podcast `HLTV Confirmed`, Comparador, Pick'Em BO3, Bounties, Audio Arena, Economía MatchRoom (Loss Bonus), Mercato IA, Checksum Cloud Save y Modales ARIA.
- **Lotes AW–BC (v0.0.1+):** Checksum Cloud Save en `saveManager.ts`, panel Head Coach en `ProTeamTab`, Overwatch Demo Review, Mejoras Gaming House, Vitrina de Trofeos y E2E Playwright de 6 pruebas.
- **Lotes BD–BK (v0.0.1+):** Venta de jugadores Org (`+$250`), Métricas avanzadas HLTV, Extensión de contrato `+12m (+15%)`, Drop Merch (`5k+ fans`), Club VIP (`10k+ fans`) y Filtro `W/L`.
- **Lotes BL–BO (v0.0.1+):** Code-splitting `MatchRoom`/`FaceitTab`/`RelationsTab`, Beca Academia (`+$200`) y Comparación vs Leyenda Top 1 de la Era.
- **Lotes BP–BS (v0.0.1+):** Portfolio Skins en vivo (`CasesTab`), Showmatch Caritativo anual (`1×/año`) y hardening completo.
- **Lotes BT–BW (v0.0.1+):** Perks Prestige permanentes (`HofTab`), Trust Factor Matchmaking (`FaceitTab`) y Récords Personales.
- **Lotes BX–CA (v0.0.1+):** Psicólogo Esports (`1×/mes`, `$120`, `-30 Tilt`), Ranking Elo Nacional por país (`HltvTab`) y pulido global.
- **Lotes CB–CE (v0.0.1+):** Análisis Replay Post-Match (`1×/día`), Pago Partner Twitch (`500+ subs`) y Resumen Config Pro en `ShopTab`.
- **Lotes CF–CI (v0.0.1+ QA Senior Hardening):** PRNG determinista Mulberry32 (`seedRngEngine.ts`), persistencia F5 completa de campos `v0.0.1+` en `saveManager.ts`, Fuzzing de 200 iteraciones y CI GitHub Actions con Playwright E2E.
- **Lotes CJ–CM (v0.0.1+ Arquitectura Senior y QA Nivel 2):** Inyección de dependencias PRNG con semilla (`runSeed` + `rngStep`) en `gameLogic.ts`, `majorBracketEngine.ts`, `coachLiveAndGearEngine.ts` y `MatchRoom.tsx`; FSM explícita `CareerLifecyclePhase` + `stateInvariantsGuard.ts` (fuzzing 1000 pasos); suite Playwright E2E Nivel 2 (`desktop-1280` + móviles, `full-career-qa.spec.ts`); code-splitting `i18n-pack` (bundle principal `400.73 kB` / `391.33 KiB`); panel QA Diagnostics en `AdminModal.tsx` y revisión `2026-12-25-r53`.
- **Lotes CN–CQ (v0.0.1+ Blindaje Final y MatchRoom Headless):** Extracción pura `matchRoomEngine.ts` + `MatchReplayTrace` F5; migraciones versionadas (`v0→v1→v2`) y compactación de cuota en `saveManager.ts`; soak test **240 meses (`2013→2033`)** + guardia anti-duplicados mercato en `worldSim.ts`; script CI budget `scripts/check-bundle-budget.mjs`, E2E teclado `Tab/Escape` + offline PWA, bloqueo temporal de `Hard/Realism+` y `Coach` en `StartScreen.tsx`, revisión `2026-12-25-r54`.
- **Lotes CR–CU (v0.0.1+ Contenido Pro: Grand Slam, Roster Lock, MatchRoom V2 y Scrims):** Circuito **CS Grand Slam ($1M / $200k por 4/10 títulos)**, regla **Valve Major Roster Lock** (2m pre-Major) y **Cláusula Franchise Player**; **Pistol Rounds R1/R13**, opción **Save AWP** y **Timeline visual** (`MatchRoom` & `FaceitTab`); **Fatiga de gira** + Skip C-Tier & **Team Scrim por Mapa**; **Medallas MVP HLTV nominativas** en Vitrina y Tarjeta PNG (`Hard`/`Coach`/`5 Desafíos` bloqueados), bundle `< 400 KiB` (`356.71 kB` / `348.35 KiB`), revisión `2026-12-25-r56`.
- **Lotes CV–CY (v0.0.1+ Stand-In T1, Derbis Históricos, Genuine Pins y Duelo por Rol):** Llamada **Stand-In T1** (`rollStandInOffer` / `resolveStandInTournament`); **Derbis por Era** (`NiP vs FNATIC`, `NAVI vs FaZe`, `Vitality vs Spirit`… momentum +4 & Fanbase ×2); **Valve Genuine Pins ($25)**, **Duelo por Rol HLTV** y **Top 3 Highlights** (`CasesTab`, `HltvTab`, `HofTab`, PNG); pulido S4 CR–CU, persistencia `v4`, bloqueos estrictos `Hard/Coach/5 Desafíos`, bundle `< 400 KiB` (`359.83 kB` / `351.40 KiB`), revisión `2026-12-25-r57`.
- **Lotes CZ–DG (v0.0.1+ Team Chemistry 2.0, Bench/Kick Estrella, Merch Signature, MatchRoom V3 y Top 20 HLTV):** **Team Chemistry 2.0** (sinergia de roles, antigüedad, bootcamp `-2 AP`), **Actitud & Diálogos Críticos** (Capitán `+6%` o Avertissement → Bench → Kick incluso con Rating `#1` + Redención), **Merch Signature & Cláusulas MVP/Anti-Poach**, **MatchRoom V3** (Clutches 1v3/1v4, Aces, Ninja Defuse, Eco Wins -> Highlights y clips), **Top 20 HLTV** acotado por era, **Autógrafos, Paquetes Souvenir & Moneda Major**, barra móvil y filtros `𝕏 Pulse`, migración `v5`, bundle `< 400 KiB` (`373.83 kB` / `365.07 KiB`), revisión `2026-12-26-r58`.

- **Lots DI–DO (v0.0.1+ Poder del Capitán, Major BO3 Veto, Tryouts, Watch Parties y Atajos MatchRoom):** **Poder del Capitán** (`1×/trimestre`, backlash estrella, Némésis, crisis GM), **Tryouts Pro 3 partidos** (`+15%` salario) y **Bono Fidelidad** (`12+` m), **Major Live Bracket V2** (`preferredMap`, timeout `+4%`, Ceremonia Trofeo/MVP), **Watch Parties** y **Collabs Pro**, **Tarjeta HLTV PNG V2** + resumen compartible, atajos **MatchRoom** `[1-4]`/`[Espacio]`, bloqueo fondos `ShopTab`, migración `v6`, bundle `< 400 KiB` (`374.71 kB` / `365.92 KiB`), revisión `2026-12-26-r59`.
- **Lots DP–DT (v0.0.1+ Rivalidades Némesis, Cooldown Tryout, Línea de Tiempo y Veto Inteligente):** **Rivalidades Némesis** (`+2 Rep / +400 Fans` y taunt `𝕏 Pulse`), **cooldown mensual Tryout** (`lastTryoutMonthKey`), **Watch Party de calendario**, **Línea de tiempo anual** (`HofTab`), **Veto Inteligente** (winrate por mapa), migración `v7`, bundle `< 400 KiB` (`376.68 kB` / `367.85 KiB`), revisión `2026-12-26-r60`.
- **Lots DU–DZ (v0.0.1+ Mercato FM / NBA 2K, Trades 2/3 Equipos, IA↔IA Autónoma, Pacto Dúo y `.md`):** Motor puro `mercatoEngine.ts` (buyouts por era, potencial/declive, necesidades IA, trades 2 y **3 equipos** con herencia de contrato, mercato autónomo IA↔IA y ofertas entrantes), **Pacto Dúo** (`+3%`), **Exportación `.md`**, tope `winProb <= 88%`, migración `v8`, bundle `< 400 KiB` (`377.34 kB` / `368.49 KiB`), revisión `2026-12-26-r61`.
- **Lots EA–EE (v0.0.1+ Sync WorldState, Deadline Day, Scout Histórico y Valor de Equipo):** Sync real `worldState.rosters`, **`🚨 DEADLINE DAY`** pre-Major, Scout (`$500 / 1 AP`) desde `public/hltv-prospects.json`, valoración del 5 (`StructureTab`), migración `v9`, bundle `< 400 KiB` (`381.20 kB` / `372.27 KiB`), revisión `2026-12-26-r62`.
- **Lots EF–EJ (v0.0.1+ Watchlist Scout, Renovaciones y Optimización Bundle):** Alertas `Scout Alert` en `𝕏 Pulse` (`< 6m`), **`extendTeammateContract`** (`✍️ +12m` en `StructureTab`), deduplicación inter-equipos `syncWorldRosterMove`, bundle principal `< 360 KiB` (`366.87 kB` / `358.27 KiB`), revisión `2026-12-26-r63`.
- **Lots EK–EO (v0.0.1+ Agentes Libres `$0`, Tipos de Acuerdo, Traspasos HLTV y Auditoría Móvil):** Pool **Agentes Libres** (`$0 buyout`, `signFreeAgent`), selector **`Tipo de acuerdo`** (`full`, `installment -15%`, `resale_clause -20%`), ficha **`HltvTab`** (`⚔️ Rivalidad` + traspasos recientes), auditoría `360px` E2E, bundle `367.13 kB` / `358.52 KiB`, revisión `2026-12-26-r64`.
- **Lots EP–ET (v0.0.1+ Préstamos 6m, Fillers Academia Únicos, E2E Capitán y Auditoría Económica):** **Préstamos 6m** (`+0.008 R/mes`, retorno auto), **fillers Academia únicos** + badge **`ACAD`**, E2E **`captain-mercato.spec.ts`** (`16/16`), ratios `2013–2027`, migración `v10`, bundle `367.49 kB` / `358.87 KiB`, revisión `2026-12-26-r65`.
- **Lots EU–EZ (v0.0.1+ Elo FACEIT 5000, Rescate de Préstamo, Filtros Mercato y Roster Lock):** Límite **5000 Elo** (`2800+` T2/T3, `3100+` T1), **`recallLoanEarly`** (`$15k`), subfiltros Mercato (`SocialFeedTab`), alerta **`🔒 ROSTER LOCK`**, bundle `367.93 kB` / `359.31 KiB`, revisión `2026-12-26-r66`.
- **Lots FA–FE (v0.0.1+ Opción de Compra 85%, Protección Roster Mania e i18n 6 Idiomas):** Opción de compra FM (`85%`), protección cedidos en `runRosterManiaIfBreak`/`runPostMajorMercatoTransfer`, i18n 6 idiomas en subfiltros y `🔒 ROSTER LOCK`, migración `v11`, revisión `2026-12-26-r67`.
- **Lots FF–FJ (v0.0.1+ Insignia, Contraoferta +10%, FFP y Préstamos HLTV):** Bucle `while` (`7→5`), insignia `Option X $`, `counterLoanBuyOption` (`+10%`), barra **FFP** (`Sano`/`Ajustado`/`Rojo`), `netMercatoBalance`, filtros en `StructureTab` y préstamos en `HltvTab`; revisión `2026-12-26-r68`.
- **Lots FK–FP (v0.0.1+ Salary Cap Dinámico, Trade Block / Salary Dump, Deuda y Drama Vestuario):** `getStructureSalaryCap` (Tier/Era/Trofeos), `evaluateSalaryCapCrunchMonthly` (Trade Block `-20%` / traspaso forzado o Salary Dump), alerta y purga `pendingInstallmentDebt`, RNG en contraoferta `+10%`, `resolveMercatoDrama` e i18n 6 idiomas; revisión `2026-12-26-r69`.
- **Lots FQ–FU (v0.0.1+ Salarios por Era 2013–2027+, `5/5` Trade Forzado, Renegociación y Premios Org):** `computeEraSalaryMultiplier` / `getEraScaledSalaryRange` (`0.35× → 1.15×`), `5/5` estricto en `force_trade`, Salary Cap proyectado en todo buyout sin salida, etiqueta `Cap : X%` (`HltvTab`), `renegotiatePlayerContract` (`+15%` / `+24m`), premios org en `orgBudget` y bono `🏆 Bonus Cap`; revisión `2026-12-26-r70`.
- **Lots FV–FZ (v0.0.1+ Tarifa Retorno Era, Bono Trofeos IA, Filtro `Cap Crunch` `-15%` y Noticias Inflación):** `getLoanRecallFee` por era, trofeos IA en `getTeamCapSnapshot`, filtro `💸 Cap Crunch` (`HltvTab`), descuento `-15%` buyout en crisis y breves `𝕏 Pulse` históricas (`2015–2025+`); `91/91` Vitest, bundle `370.89 kB` / `362.20 KiB`, revisión `2026-12-26-r71`.
- **Lots GA–GE (v0.0.1+ Inflación Persistente, Majors 2013–2019 Exactos, Cláusulas `sell-on` 15% y Balance HoF):** `eraInflationShownYears`, premios Major 2013–2019 exactos, cláusulas `sell-on` 15% en `resale_clause` (descuento auto en reventa/Salary Dump + limpieza al cambiar de club) y tarjeta económica en `HofTab`; `92/92` Vitest, bundle `374.00 kB` / `365.24 KiB`, revisión `2026-12-26-r72`.
- **Lots GF–GJ (v0.0.1+ Récord Salarial, Cláusulas `sell-on` Bidireccionales, Contexto Era y `Escape` HLTV):** `careerPeakSalary` / `biggestBuyoutPaid`, `incomingSellOnClauses` 15% en trades IA↔IA, detalle de cláusulas + multiplicador de era + `totalOrgPrizeMoney` (`StructureTab`), `ESL One Katowice` acotado a `2015` y tecla `Escape` en `HltvTab`; `93/93` Vitest, bundle `378.26 kB` / `369.40 KiB`, revisión `2026-12-26-r73`.
- **Lots GK–GO (v0.0.1+ Bundle `< 340 KiB`, Niveles `sell-on` `10/15/25%`, Tope `50M` y CSV Mercato):** chunk `patch-notes` (`vite.config.ts`) bajando el bundle a **`336.73 kB` / `328.84 KiB`**, niveles negociables `10/15/25%`, mensajes exactos y silencio `(+0 $)` en `50M`, prioridad `Escape` E2E y exportación **`buildMercatoCsv`** segura (`= + - @ \t \r` y espacios iniciales, `StructureTab`); `94/94` Vitest, revisión `2026-12-26-r74`.
- **Lots GP–GT (v0.0.1+ Agentes Esport Unificados, `sell-on` Ventas Préstamo, `DEADLINE DAY` e i18n 6 Idiomas):** `getAgentMercatoPerks` en `agentTier` (`0..3`), `resolveLoanBuyOption(..., 10|15|25)` (`100%/95%/88%`), banner `⏰ DEADLINE DAY` (`ContractsTab` + `SocialFeedTab`) y etiquetas mercato en 6 idiomas; `95/95` Vitest, bundle **`336.73 kB` / `328.84 KiB`**, revisión `2026-12-26-r75`.
- **Lots GU–GY (v0.0.1+ Pujas `DEADLINE DAY`, Meta Anual Agente, Récords HoF e i18n Completo):** `pendingBiddingWar` / `resolveBiddingWar` (`+8%/+15%`), `getAgentAnnualGoal` / `claimAgentAnnualGoal` (`-3%` comisión), `totalOrgPrizeMoney` / `sellOnEarnedTotal` / `deadlineDealsCount` (`HofTab`) y micro-etiquetas mercato en 6 idiomas; `96/96` Vitest, bundle **`338.88 kB` / `330.94 KiB`**, revisión `2026-12-26-r76`.
- **Lots GZ–HD (v0.0.1+ Rueda de Prensa Previa, Objetivo Mensual Capitán y Exportación JSON):** `buildPreMatchPressOutcome` (`MatchRoom` 6 idiomas, `1×/partido`), `activateCaptainRosterGoal` / `claimCaptainRosterGoal` (`+1` partido req., sanitización `saveManager`, tope `50M`), `buildCareerJsonExport` (`HofTab` **`📥 Exportar JSON`**), RU `Рейтинг ≥ 1.10` y test `overpay` `50M`; `97/97` Vitest, bundle **`340.84 kB` / `332.85 KiB`**, revisión `2026-12-26-r77`.
- **Lots HE–HI (v0.0.1+ Filtro `Prensa`, Racha de Liderazgo y Comparador JSON):** filtro `Prensa` 6 idiomas (`SocialFeedTab`), `captainGoalsCompleted` + **`🎖️ Líder Ejemplar (+10%)`** a los 3 (`ContractsTab`, `HofTab`), `parseCareerJsonExport` estricto (`≤ 64 KB`, anti-`__proto__`) + **`📤 Comparar JSON`** y fuzz `NaN`/`-1` `saveManager`; `98/98` Vitest, bundle **`346.99 kB` / `338.85 KiB`**, revisión `2026-12-26-r78`.
- **Lots HJ–HN (v0.0.1+ Tipos JSON Estrictos, Veredicto `vs`, Resumen Anual y `HofTab` Offline):** `invalid_types` + strip BiDi + `Math.floor`, marcador global y deltas (`HofTab`), tarjeta **`📅 Carrera · ${year}`** (Majors/S-Tier separados) (`HofTab`/`StructureTab`) y `HofTab` en bundle principal para PWA offline 100%; `99/99` Vitest, bundle **`350.15 kB` / `341.94 KiB`**, revisión `2026-12-26-r79`.
