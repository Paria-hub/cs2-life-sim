[Français](../../TECHNICAL_SPECIFICATIONS.md) · [English](./TECHNICAL_SPECIFICATIONS.en.md) · [Español](./TECHNICAL_SPECIFICATIONS.es.md)
**Português** · [Deutsch](./TECHNICAL_SPECIFICATIONS.de.md) · [Русский](./TECHNICAL_SPECIFICATIONS.ru.md)

# Especificações Técnicas e Funcionais — CS2 Life Sim (`v0.0.1` Pré-Alfa)

> **Proprietário:** Paria (`Paria-hub`) · **Online:** `https://paria-hub.github.io/cs2-life-sim/`
> **Status CI:** [![CI](https://github.com/Paria-hub/cs2-life-sim/actions/workflows/ci.yml/badge.svg?branch=dev)](https://github.com/Paria-hub/cs2-life-sim/actions/workflows/ci.yml)
> **Histórico completo:** [`CHANGELOG.md`](../../CHANGELOG.md) · **Arquitetura:** [`docs/ARCHITECTURE.md`](../ARCHITECTURE.md)

---

## 1. Carreira e Ciclo Principal

- **Criação de jogador:** apelido (proteção contra pros e homóglifos), nascimento (14–30 anos), origem e 2 traços (rerolls salvos após `F5`).
- **Eras:** `8` eras iniciais (`2013, 2015, 2017, 2019, 2021, 2023, 2025, 2027`) cobrindo `15` anos (`2013–2027+`).
- **Bloqueios pré-alfa:** **Difícil / Realism+**, **Head Coach** e os **5 Desafios de Carreira** permanecem bloqueados na tela inicial.
- **Ciclo mensal:** `6 AP` por mês para partidas, treinos, scrims, streams, scouting e relações.
- **Idade e saúde:** limites irreversíveis (`30–33` gradual, `34+` acentuado), risco de lesão/burnout (`-1 AP`) e psicólogo esportivo.
- **Empregos e custos:** trabalhos conforme a idade (`< 18`, meio período, integral), despesas mensais, desativados em contratos pro altos.
- **Relações e atitude:** pros liberados após encontro real, afinidade, Pacto Duo, `Team Chemistry 2.0`, diálogos críticos (capitão, banco ou kick).
- **Aposentadoria e Hall of Fame:** metas, troféus, linha do tempo, perks de prestígio, Mural da Vergonha e resumos `.md`/`.json`.

## 2. Partidas (`Match Room 5v5`)

- **Preparação:** veto de mapas com winrate pessoal, servidor/IP, knife round (`!stay` / `!switch`), pistol rounds (`R1`/`R13`) e timeout.
- **Regras da era:** `MR15` (`≤ 2023`) e `MR12` (`2024+`), troca única `CT ↔ T` no intervalo e prorrogação `MR3` (`$10,000`, troca a cada 3 rounds).
- **Placar e táticas:** placar ao vivo `5v5` (`K/D/A`, `ADR`, `HS%`, duelos iniciais, clutches, `MVP`), notas `CT`/`T` e 5 chamadas por lado.
- **Economia e atalhos:** compras `Full / Force / Eco / Save AWP` (travado em pistol), bônus de derrota e atalhos `[1–4]` e `[Espaço]`.
- **Imersão e integridade:** 48 cenários função × mapa, highlights automáticos, coletiva pré-jogo, entrevista em 6 idiomas e toggle cheat/hackusations.
- **Timeline:** resumo round a round mantido para o último jogo `FACEIT` (não sobrescrito por `ESEA`).

## 3. Mercado e Contratos

- **Paridade `5/5`:** cada time ativo mantém `5` jogadores; com `4/5`, jogos ficam bloqueados até fechar o elenco.
- **Buyouts e acordos:** à vista (`full`), parcelado (`installment`, `-15%`) ou revenda (`resale_clause`, faixas `10% / 15% / 25%`).
- **Trocas de 2 e 3 times:** negócios guiados por necessidades reais da IA, mantendo contratos herdados.
- **Empréstimos de 6 meses:** evolução mensal, fillers Academy únicos, retorno antecipado, opção de compra (`85%`) e contraproposta (`+10%`).
- **Agentes livres e scouting:** pool `$0 buyout`, promessas `15–19` anos (`public/hltv-prospects.json`), watchlist e alertas.
- **Poder do capitão:** kick, troca, mudança de coach, meta mensal do elenco (`Líder Exemplar`) e renovações.
- **Mercado autônomo IA:** trocas IA↔IA mensais, propostas recebidas, `DEADLINE DAY` pré-Major com disputas e feed `𝕏 Pulse`.

## 4. Economia

- **Salários por era:** multiplicador histórico (`0.35× → 1.15×` entre `2013` e `2027+`) em salários, ofertas, tryouts, prêmios e taxas.
- **Salary Cap e FFP:** tetos por tier, era e troféus; alertas `Cap Crunch`, desconto `-15%`, `Trade Block` e `Salary Dump`.
- **Finanças do clube:** orçamento, extrato filtrável, premiações S-Tier/Major, cláusulas `sell-on` nos dois sentidos e CSV seguro contra fórmulas.
- **Renda pessoal e mídia:** agentes esportivos, patrocinadores de marcas e gear, `YouTube / Twitch`, merch, fã-clube VIP e jogo beneficente.
- **Skins e equipamentos:** caixas por era, float, `StatTrak™`, autógrafos, souvenirs, pins, `Trade-Up`, mercado e monitor/gear (`60–540 Hz`).
- **Apostas e integridade:** apostas em jogos `HLTV`, limite por saldo e regra `ESIC / 322` ao apostar no próprio time.

## 5. Competições e Cenário Mundial

- **FACEIT:** Elo oficial (`K=50`, `100–5000`), `Solo Q / Duo / Trio / 5-Stack` (`+3 / -2` com `4/4` amigos), séries, alerta tilt e `Δ Elo` real.
- **ESEA:** 14 patentes (`D- → Rank S`), liga com 14 jogos (`-16⚡ / -12⚡ / -6⚡`), playoffs `Top 4` (semi e final em 1 mapa, troféu de divisão).
- **Academias e LANs:** academias históricas, bolsas, empréstimos T2, torneios, copas online, LANs locais, `All-Star` e stand-in T1.
- **Majors e Grand Slam:** vagas por era (`Classic 16`, `RMR 24`, `VRS 32` sem academias), `Pick'Em` Swiss/Playoffs, `Roster Lock` e `CS Grand Slam`.
- **HLTV e arquivos:** Top 32 mensal (`0–1.000` pts), `15` anos × `32` times, troféus e bans sem spoiler, `HLTV Awards`, Top 20 e calendário.

## 6. Gravação, PWA e Stack Técnica

- **Stack:** Vite 6, React 18, TypeScript estrito (`strict`, `noUncheckedIndexedAccess`, `noImplicitReturns`, `forceConsistentCasingInFileNames`).
- **Saves locais:** `4` slots `localStorage`, backup atômico por slot, migrações versionadas, PRNG com seed (`Mulberry32`) e guardas de invariantes.
- **Nuvem e contas (opcional):** Supabase Auth, `cloud_saves` (`≤ 150 KB`, objeto JSON), `profiles` com RLS e `hof_scores` somente leitura (`legacy`).
- **Exportações de resumo:** `.json` e `.md` somente leitura + comparador (`≤ 64 KB`); sem importação de saves jogáveis.
- **PWA e mobile:** manifesto, ícones `192/512`, Service Worker offline (`public/sw.js` ignorando Supabase e `version.json`), layout `360–1280px`.
- **Idiomas e proteção:** `6` idiomas (`FR`, `EN`, `ES`, `PT`, `RU`, `DE`), tema claro/escuro, Web Audio, cabeçalhos CSP e `Referrer-Policy`.
- **CI / CD:** GitHub Actions (`Node 22`), Vitest, `tsc --noEmit`, orçamento de bundle (`scripts/check-bundle-budget.mjs`), Playwright E2E e GitHub Pages.
