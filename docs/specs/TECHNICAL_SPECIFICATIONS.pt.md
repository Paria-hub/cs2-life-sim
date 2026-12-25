[Français](../../TECHNICAL_SPECIFICATIONS.md) · [English](./TECHNICAL_SPECIFICATIONS.en.md) · [Español](./TECHNICAL_SPECIFICATIONS.es.md) · **Português** · [Deutsch](./TECHNICAL_SPECIFICATIONS.de.md) · [Русский](./TECHNICAL_SPECIFICATIONS.ru.md)

# Especificações Técnicas e Funcionais — CS2 Life Sim (`v0.0.1`)

> **Autor / Proprietário:** Paria (`Paria-hub`)  
> **Estado atual:** Pré-alfa jogável **`v0.0.1`** publicada em `https://paria-hub.github.io/cs2-life-sim/` (`main`).  
> **Versionamento:** [`VERSIONING.md`](../../VERSIONING.md) • **Histórico:** [`CHANGELOG.md`](../../CHANGELOG.md).

---

## 1. Objetivo e Visão do Produto

**CS2 Life Sim** é um simulador web e PWA de carreira esports em **Counter-Strike (CS:GO → CS2, 2013–2027+)** rápido, realista e protegido contra exploits.

### Princípios
- **Acessível e rápido**: turnos mensais claros (`6 AP`), gravação local automática (`4` slots com backup atómico).
- **Counter-Strike autêntico**: rankings HLTV de dezembro ano a ano (`2013–2027+`), 3 pilares HLTV (`Achievements 500 + Form 200 + Recent LANs 300`), Elo oficial FACEIT (`K=50`), Knife Round (`!stay` / `!switch`), liga ESEA (`D- → Rank S`) e Academias reais.
- **Equilibrado e Seguro**: sem farm AFK infinito, bloqueio de nicks pro/leetspeak, Supabase protegido por RLS + RBAC admin.

---

## 2. Arquitetura Técnica, TypeScript e PWA

Desenvolvido em **Vite + React 18 + TypeScript estrito** (`99` testes Vitest, `0` erros) com **PWA completa** ([MDN — Progressive web apps](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps)):

- **TypeScript estrito**: `strict`, `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`, `noUncheckedIndexedAccess`, `noImplicitReturns`, `forceConsistentCasingInFileNames` — todos ✅ ativos.
- **PWA instalável (Android / iOS / PC)**: `manifest.webmanifest`, ícones PNG `192×192` e `512×512`, Service Worker (`public/sw.js`) com modo offline, botão `📲 Instalar` e layout responsivo móvel (`≤ 640px`, `safe-area-inset-*`).

---

## 3. Âmbito Funcional e Qualidade

1. **Criador e 4 Slots**: 8 eras (`2013–2027+`), 6 regiões, 6 funções (incl. `Coach` secreto), spins persistidos contra F5.
2. **Competitivo**: `Match Room 5v5` (Veto, Knife, 48 cenários Função × Mapa, sistema de integridade), `FACEIT`, `ESEA`, `LAN / Cups`, `Estrutura` e `Academias`.
3. **Cenário HLTV e Mídia**: Top 32 anual + Arquivo histórico de dezembro, `480/480` rosters reais, `Major Pick'Em`, `HLTV Awards`, `𝕏 Pulse`, `YT / Twitch`, `Caixas`, `Mercado Negro` e `Hall of Fame`.
4. **6 Idiomas e QA**: Suporte integral **`FR / EN / ES / PT / RU / DE`** verificado por QA Gate Vitest (`99/99` PASS) + CI/CD GitHub Pages.


---

## Sincronização v0.0.1+ (Lotes 1–3 e A–AF)
- **Carreira Pro e Endgame:** Agentes esports, Patrocinadores, Buyouts T1, Stickers Major, Roster Mania, Org própria, Gaming House e KPI Mensal do Coach.
- **Competição e Match Room:** RMR Open Qualifiers, Major Live Bracket (Swiss + Playoffs), FPL/Rank S, Bootcamp Anti-Strat, Stratbook, Super-Duo, Calls IGL, Coach Live BO3 e Entrevistas.
- **Cenário, Skins e Conteúdo:** Cenários Regionais, Newgens `2027+`, HLTV Fantasy, Skins 2.0 (Float, StatTrak™, Trade-Up, Cápsulas Stickers e Mercado Steam), Mentores 1-on-1, Desk Caster, Empréstimo T2, Modo Insider no 𝕏 Pulse, Mapas Workshop por função, 5 Desafios Históricos e `Hardcore Ironman` bloqueado.
- **Técnica e PWA:** 6 idiomas (`FR / EN / ES / PT / RU / DE`), Cloud Save Supabase e E2E Playwright (`360px / 390px / 430px`).
- **Lotes AG–AV (v0.0.1+):** Modo `Realism+` (`1.35×`), Missões Diárias, Bootcamp Int., Export CSV/JSON, Função `Head Coach`, Patrocinadores Hardware, Podcast `HLTV Confirmed`, Comparador, Pick'Em BO3, Bounties, Áudio Arena, Economia MatchRoom (Loss Bonus), Mercato IA, Checksum Cloud Save e Modais ARIA.
- **Lotes AW–BC (v0.0.1+):** Checksum Cloud Save em `saveManager.ts`, painel Head Coach em `ProTeamTab`, Overwatch Demo Review, Melhorias Gaming House, Vitrina de Troféus e E2E Playwright de 6 testes.
- **Lotes BD–BK (v0.0.1+):** Venda de jogadores Org (`+$250`), Métricas avançadas HLTV, Extensão de contrato `+12m (+15%)`, Drop Merch (`5k+ fans`), Clube VIP (`10k+ fans`) e Filtro `W/L`.
- **Lotes BL–BO (v0.0.1+):** Code-splitting `MatchRoom`/`FaceitTab`/`RelationsTab`, Bolsa Academia (`+$200`) e Comparação vs Lenda Top 1 da Era.
- **Lotes BP–BS (v0.0.1+):** Portfolio Skins ao vivo (`CasesTab`), Showmatch Caritativo anual (`1×/ano`) e hardening completo.
- **Lotes BT–BW (v0.0.1+):** Perks Prestige permanentes (`HofTab`), Trust Factor Matchmaking (`FaceitTab`) e Recordes Pessoais.
- **Lotes BX–CA (v0.0.1+):** Psicólogo Esports (`1×/mês`, `$120`, `-30 Tilt`), Ranking Elo Nacional por país (`HltvTab`) e polimento global.
- **Lotes CB–CE (v0.0.1+):** Análise Replay Pós-Match (`1×/dia`), Pagamento Parceiro Twitch (`500+ subs`) e Resumo Config Pro no `ShopTab`.
- **Lotes CF–CI (v0.0.1+ QA Senior Hardening):** PRNG determinístico Mulberry32 (`seedRngEngine.ts`), persistência F5 completa de campos `v0.0.1+` em `saveManager.ts`, Fuzzing de 200 iterações e CI GitHub Actions com Playwright E2E.
- **Lotes CJ–CM (v0.0.1+ Arquitetura Sênior & QA Nível 2):** Injeção de dependências PRNG determinístico (`runSeed` + `rngStep`) em `gameLogic.ts`, `majorBracketEngine.ts`, `coachLiveAndGearEngine.ts` e `MatchRoom.tsx`; FSM explícita `CareerLifecyclePhase` + `stateInvariantsGuard.ts` (fuzzing 1000 passos); suíte Playwright E2E Nível 2 (`desktop-1280` + mobile, `full-career-qa.spec.ts`); code-splitting `i18n-pack` (bundle principal `400.73 kB` / `391.33 KiB`); painel QA Diagnostics em `AdminModal.tsx` e revisão `2026-12-25-r53`.
- **Lotes CN–CQ (v0.0.1+ Blindagem Final & MatchRoom Headless):** Extração pura `matchRoomEngine.ts` + `MatchReplayTrace` F5; migrações versionadas (`v0→v1→v2`) e compactação de cota em `saveManager.ts`; soak test **240 meses (`2013→2033`)** + guarda anti-duplicação mercato em `worldSim.ts`; script CI budget `scripts/check-bundle-budget.mjs`, E2E teclado `Tab/Escape` + offline PWA, bloqueio temporário de `Hard/Realism+` e `Coach` em `StartScreen.tsx`, revisão `2026-12-25-r54`.
- **Lotes CR–CU (v0.0.1+ Conteúdo Pro: Grand Slam, Roster Lock, MatchRoom V2 & Scrims):** Circuito **CS Grand Slam ($1M / $200k em 4/10 títulos)**, regra **Valve Major Roster Lock** (2m pré-Major) e **Cláusula Franchise Player**; **Pistol Rounds R1/R13**, opção **Save AWP** e **Timeline visual** (`MatchRoom` & `FaceitTab`); **Fadiga de turnê** + Skip C-Tier & **Team Scrim por Mapa**; **Medalhas MVP HLTV nominais** na Vitrina e Cartão PNG (`Hard`/`Coach`/`5 Desafios` bloqueados), bundle `< 400 KiB` (`356.71 kB` / `348.35 KiB`), revisão `2026-12-25-r56`.
- **Lotes CV–CY (v0.0.1+ Stand-In T1, Clássicos Históricos, Genuine Pins & Duelo por Função):** Convocação **Stand-In T1** (`rollStandInOffer` / `resolveStandInTournament`); **Clássicos por Era** (`NiP vs FNATIC`, `NAVI vs FaZe`, `Vitality vs Spirit`… momentum +4 & Fanbase ×2); **Valve Genuine Pins ($25)**, **Duelo por Função HLTV** e **Top 3 Highlights** (`CasesTab`, `HltvTab`, `HofTab`, PNG); ajustes S4 CR–CU, persistência `v4`, bloqueios `Hard/Coach/5 Desafios`, bundle `< 400 KiB` (`359.83 kB` / `351.40 KiB`), revisão `2026-12-25-r57`.
- **Lotes CZ–DG (v0.0.1+ Team Chemistry 2.0, Bench/Kick de Estrela, Merch Signature, MatchRoom V3 & Top 20 HLTV):** **Team Chemistry 2.0** (sinergia de funções, tempo de elenco, bootcamp `-2 AP`), **Atitude & Diálogos Críticos** (Capitão `+6%` ou Aviso → Bench → Kick mesmo com Rating `#1` + Redenção), **Merch Signature & Cláusulas MVP/Anti-Poach**, **MatchRoom V3** (Clutches 1v3/1v4, Aces, Ninja Defuse, Eco Wins -> Highlights & clipes), **Top 20 HLTV** da era, **Autógrafos, Pacotes Souvenir & Coin Major**, barra mobile & filtros `𝕏 Pulse`, migração `v5`, bundle `< 400 KiB` (`373.83 kB` / `365.07 KiB`), revisão `2026-12-26-r58`.

- **Lots DI–DO (v0.0.1+ Poder do Capitão, Major BO3 Veto, Tryouts, Watch Parties e Atalhos MatchRoom):** **Poder do Capitão** (`1×/trimestre`, backlash estrela, Nêmesis, crise GM), **Tryouts Pro 3 jogos** (`+15%` salário) e **Bônus Fidelidade** (`12+` m), **Major Live Bracket V2** (`preferredMap`, timeout `+4%`, Cerimônia Troféu/MVP), **Watch Parties** e **Collabs Pro**, **Card HLTV PNG V2** + resumo compartilhável, atalhos **MatchRoom** `[1-4]`/`[Espaço]`, guarda fundos `ShopTab`, migração `v6`, bundle `< 400 KiB` (`374.71 kB` / `365.92 KiB`), revisão `2026-12-26-r59`.
- **Lots DP–DT (v0.0.1+ Rivalidades Nêmesis, Cooldown Tryout, Linha do Tempo e Veto Inteligente):** **Rivalidades Nêmesis** (`+2 Rep / +400 Fans` e taunt `𝕏 Pulse`), **cooldown mensal Tryout** (`lastTryoutMonthKey`), **Watch Party de calendário**, **Linha do tempo anual** (`HofTab`), **Veto Inteligente** (winrate por mapa), migração `v7`, bundle `< 400 KiB` (`376.68 kB` / `367.85 KiB`), revisão `2026-12-26-r60`.
- **Lots DU–DZ (v0.0.1+ Mercato FM / NBA 2K, Trades 2/3 Equipes, IA↔IA Autônoma, Pacto Duo e `.md`):** Motor puro `mercatoEngine.ts` (buyouts por era, potencial/declínio, necessidades IA, trades 2 e **3 equipes** com herança de contrato, mercato autônomo IA↔IA e ofertas entrantes), **Pacto Duo** (`+3%`), **Exportação `.md`**, teto `winProb <= 88%`, migração `v8`, bundle `< 400 KiB` (`377.34 kB` / `368.49 KiB`), revisão `2026-12-26-r61`.
- **Lots EA–EE (v0.0.1+ Sync WorldState, Deadline Day, Scout Histórico e Valor de Equipe):** Sync real `worldState.rosters`, **`🚨 DEADLINE DAY`** pré-Major, Scout (`$500 / 1 AP`) via `public/hltv-prospects.json`, valorização do 5 (`StructureTab`), migração `v9`, bundle `< 400 KiB` (`381.20 kB` / `372.27 KiB`), revisão `2026-12-26-r62`.
- **Lots EF–EJ (v0.0.1+ Watchlist Scout, Renovações e Otimização Bundle):** Alertas `Scout Alert` no `𝕏 Pulse` (`< 6m`), **`extendTeammateContract`** (`✍️ +12m` no `StructureTab`), deduplicação inter-equipes `syncWorldRosterMove`, bundle principal `< 360 KiB` (`366.87 kB` / `358.27 KiB`), revisão `2026-12-26-r63`.
- **Lots EK–EO (v0.0.1+ Agentes Livres `$0`, Tipos de Acordo, Transferências HLTV e Auditoria Mobile):** Pool **Agentes Livres** (`$0 buyout`, `signFreeAgent`), seletor **`Tipo de acordo`** (`full`, `installment -15%`, `resale_clause -20%`), ficha **`HltvTab`** (`⚔️ Rivalidade` + transferências recentes), auditoria `360px` E2E, bundle `367.13 kB` / `358.52 KiB`, revisão `2026-12-26-r64`.
- **Lots EP–ET (v0.0.1+ Empréstimos 6m, Fillers Academia Únicos, E2E Capitão e Auditoria Econômica):** **Empréstimos 6m** (`+0.008 R/mês`, retorno auto), **fillers Academia únicos** + selo **`ACAD`**, E2E **`captain-mercato.spec.ts`** (`16/16`), rácios `2013–2027`, migração `v10`, bundle `367.49 kB` / `358.87 KiB`, revisão `2026-12-26-r65`.
- **Lots EU–EZ (v0.0.1+ Elo FACEIT 5000, Retorno de Empréstimo, Filtros Mercato e Roster Lock):** Teto **5000 Elo** (`2800+` T2/T3, `3100+` T1), **`recallLoanEarly`** (`$15k`), subfiltros Mercato (`SocialFeedTab`), alerta **`🔒 ROSTER LOCK`**, bundle `367.93 kB` / `359.31 KiB`, revisão `2026-12-26-r66`.
- **Lots FA–FE (v0.0.1+ Opção de Compra 85%, Proteção Roster Mania e i18n 6 Idiomas):** Opção de compra FM (`85%`), proteção emprestados em `runRosterManiaIfBreak`/`runPostMajorMercatoTransfer`, i18n 6 idiomas em subfiltros e `🔒 ROSTER LOCK`, migração `v11`, revisão `2026-12-26-r67`.
- **Lots FF–FJ (v0.0.1+ Selo, Contraproposta +10%, FFP e Empréstimos HLTV):** Loop `while` (`7→5`), selo `Option X $`, `counterLoanBuyOption` (`+10%`), barra **FFP** (`Saudável`/`Apertado`/`Vermelho`), `netMercatoBalance`, filtros em `StructureTab` e empréstimos em `HltvTab`; revisão `2026-12-26-r68`.
- **Lots FK–FP (v0.0.1+ Salary Cap Dinâmico, Trade Block / Salary Dump, Dívida e Drama Vestiário):** `getStructureSalaryCap` (Tier/Era/Troféus), `evaluateSalaryCapCrunchMonthly` (Trade Block `-20%` / troca forçada ou Salary Dump), alerta e baixa `pendingInstallmentDebt`, RNG na contraproposta `+10%`, `resolveMercatoDrama` e i18n 6 idiomas; revisão `2026-12-26-r69`.
- **Lots FQ–FU (v0.0.1+ Salários por Era 2013–2027+, `5/5` Troca Forçada, Renegociação e Prêmios Org):** `computeEraSalaryMultiplier` / `getEraScaledSalaryRange` (`0.35× → 1.15×`), `5/5` estrito em `force_trade`, Salary Cap projetado em todo buyout sem saída, selo `Cap : X%` (`HltvTab`), `renegotiatePlayerContract` (`+15%` / `+24m`), prêmios org no `orgBudget` e `🏆 Bonus Cap`; revisão `2026-12-26-r70`.
- **Lots FV–FZ (v0.0.1+ Taxa Retorno Era, Bônus Troféus IA, Filtro `Cap Crunch` `-15%` e Notas Inflação):** `getLoanRecallFee` por era, troféus IA em `getTeamCapSnapshot`, filtro `💸 Cap Crunch` (`HltvTab`), desconto `-15%` buyout em crise e notas `𝕏 Pulse` históricas (`2015–2025+`); `91/91` Vitest, bundle `370.89 kB` / `362.20 KiB`, revisão `2026-12-26-r71`.
- **Lots GA–GE (v0.0.1+ Inflação Persistente, Majors 2013–2019 Exatos, Cláusulas `sell-on` 15% e Resumo HoF):** `eraInflationShownYears`, prêmios Major 2013–2019 exatos, cláusulas `sell-on` 15% em `resale_clause` (desconto auto na revenda/Salary Dump + limpeza ao trocar de clube) e card econômico no `HofTab`; `92/92` Vitest, bundle `374.00 kB` / `365.24 KiB`, revisão `2026-12-26-r72`.
- **Lots GF–GJ (v0.0.1+ Recorde Salarial, Cláusulas `sell-on` Bidirecionais, Contexto Era e `Escape` HLTV):** `careerPeakSalary` / `biggestBuyoutPaid`, `incomingSellOnClauses` 15% em trocas IA↔IA, lista de cláusulas + multiplicador de era + `totalOrgPrizeMoney` (`StructureTab`), `ESL One Katowice` limitado a `2015` e tecla `Escape` no `HltvTab`; `93/93` Vitest, bundle `378.26 kB` / `369.40 KiB`, revisão `2026-12-26-r73`.
- **Lots GK–GO (v0.0.1+ Bundle `< 340 KiB`, Níveis `sell-on` `10/15/25%`, Teto `50M` e CSV Mercato):** chunk `patch-notes` (`vite.config.ts`) reduzindo o bundle a **`336.73 kB` / `328.84 KiB`**, níveis negociáveis `10/15/25%`, mensagens exatas e silêncio `(+0 $)` no teto `50M`, prioridade `Escape` E2E e exportação **`buildMercatoCsv`** segura (`= + - @ \t \r` e espaços iniciais, `StructureTab`); `94/94` Vitest, revisão `2026-12-26-r74`.
- **Lots GP–GT (v0.0.1+ Agentes Esport Unificados, `sell-on` Venda Empréstimo, `DEADLINE DAY` e i18n 6 Idiomas):** `getAgentMercatoPerks` em `agentTier` (`0..3`), `resolveLoanBuyOption(..., 10|15|25)` (`100%/95%/88%`), banner `⏰ DEADLINE DAY` (`ContractsTab` + `SocialFeedTab`) e textos mercato em 6 idiomas; `95/95` Vitest, bundle **`336.73 kB` / `328.84 KiB`**, revisão `2026-12-26-r75`.
- **Lots GU–GY (v0.0.1+ Leilões `DEADLINE DAY`, Meta Anual Agente, Recordes HoF e i18n Completo):** `pendingBiddingWar` / `resolveBiddingWar` (`+8%/+15%`), `getAgentAnnualGoal` / `claimAgentAnnualGoal` (`-3%` comissão), `totalOrgPrizeMoney` / `sellOnEarnedTotal` / `deadlineDealsCount` (`HofTab`) e micro-textos mercato em 6 idiomas; `96/96` Vitest, bundle **`338.88 kB` / `330.94 KiB`**, revisão `2026-12-26-r76`.
- **Lots GZ–HD (v0.0.1+ Coletiva Pré-Jogo, Objetivo Mensal Capitão e Exportação JSON):** `buildPreMatchPressOutcome` (`MatchRoom` 6 idiomas, `1×/jogo`), `activateCaptainRosterGoal` / `claimCaptainRosterGoal` (`+1` jogo req., sanitização `saveManager`, teto `50M`), `buildCareerJsonExport` (`HofTab` **`📥 Exportar JSON`**), RU `Рейтинг ≥ 1.10` e teste `overpay` `50M`; `97/97` Vitest, bundle **`340.84 kB` / `332.85 KiB`**, revisão `2026-12-26-r77`.
- **Lots HE–HI (v0.0.1+ Filtro `Imprensa`, Série de Liderança e Comparador JSON):** filtro `Imprensa` 6 idiomas (`SocialFeedTab`), `captainGoalsCompleted` + **`🎖️ Líder Exemplar (+10%)`** aos 3 (`ContractsTab`, `HofTab`), `parseCareerJsonExport` estrito (`≤ 64 KB`, anti-`__proto__`) + **`📤 Comparar JSON`** e fuzz `NaN`/`-1` `saveManager`; `98/98` Vitest, bundle **`346.99 kB` / `338.85 KiB`**, revisão `2026-12-26-r78`.
- **Lots HJ–HN (v0.0.1+ Tipos JSON Estritos, Placar `vs`, Resumo Anual e `HofTab` Offline):** `invalid_types` + strip BiDi + `Math.floor`, placar geral e deltas (`HofTab`), cartão **`📅 Carreira · ${year}`** (Majors/S-Tier separados) (`HofTab`/`StructureTab`) e `HofTab` no bundle principal para PWA offline 100%; `99/99` Vitest, bundle **`350.15 kB` / `341.94 KiB`**, revisão `2026-12-26-r79`.
