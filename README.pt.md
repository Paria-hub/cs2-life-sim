[English](./README.md) · [Français](./README.fr.md) · [Español](./README.es.md) · **Português** · [Deutsch](./README.de.md) · [Русский](./README.ru.md)

# CS2 Life Sim — Road to Tier 1

Um simulador web de carreira esports de Counter-Strike (`CS:GO → CS2`, 2013–2027+) para jogadores e fãs do cenário competitivo.

<p>
  <a href="https://paria-hub.github.io/cs2-life-sim/">
    <img src="https://img.shields.io/badge/%E2%96%B6_JOGAR_AGORA-paria--hub.github.io%2Fcs2--life--sim-f97316?style=for-the-badge" alt="Jogar CS2 Life Sim online" />
  </a>
  <a href="https://github.com/Paria-hub/cs2-life-sim/actions/workflows/ci.yml">
    <img src="https://github.com/Paria-hub/cs2-life-sim/actions/workflows/ci.yml/badge.svg?branch=dev" alt="Status CI" />
  </a>
</p>

**[Jogar agora →](https://paria-hub.github.io/cs2-life-sim/)**

## Capturas

| Criação do jogador | Match Room 5v5 ao vivo | Rankings HLTV e calendário |
| :---: | :---: | :---: |
| ![Tela de criação do jogador](./docs/images/creator.png) | ![Match Room 5v5 ao vivo](./docs/images/match-room.png) | ![Rankings HLTV e calendário](./docs/images/hltv.png) |

## Recursos principais

- **15 anos de Counter-Strike (2013–2027+):** 8 eras iniciais ligadas a elencos, mapas, regras (`MR15`/`MR12`) e torneios históricos.
- **Match Room 5v5 jogável:** veto, knife round, pistol rounds, chamadas táticas (`CT`/`T`), prorrogação (`MR3`), placar ao vivo e entrevista.
- **Mercado e contratos:** buyouts, empréstimos, opções de compra, trocas de 2 e 3 times, agentes livres, salary cap e IA autônoma.
- **Cenário competitivo:** `FACEIT` (Elo até `5000`), `ESEA` (14 patentes + playoffs Top 4), academias, copas, LANs e Majors.
- **Offline e multilíngue:** 4 slots locais com backup atômico, nuvem Supabase opcional, PWA instalável e 6 idiomas (`FR`, `EN`, `ES`, `PT`, `RU`, `DE`).

## Como jogar

- **Objetivo:** crie um jogador (14–30 anos), suba das filas locais até times Tier 1 e Majors, e entre no Hall of Fame ao se aposentar.
- **Um mês:** cada turno é um mês. Trabalhe ou treine de manhã quando livre, gaste seus pontos de ação e clique em **Próximo mês** (salários, idade, rankings e mercado).
- **Os 6 AP:** você começa cada mês com `6` pontos de ação (`AP`) para partidas, treinos, scrims, streams, scouting e relações. Burnout ou lesões podem reduzir o total temporariamente.

## Instalação local

Requer **Node.js 22** (mesma versão em `.github/workflows/ci.yml` e `.github/workflows/deploy.yml`).

```bash
git clone https://github.com/Paria-hub/cs2-life-sim.git
cd cs2-life-sim
npm install
npm run dev
```

Abra `http://localhost:5173/cs2-life-sim/`.

## Comandos

| Comando | Descrição |
| :--- | :--- |
| `npm run dev` | Inicia o servidor local Vite com hot reload |
| `npm run typecheck` | Executa a checagem estrita (`tsc --noEmit`) |
| `npm run build` | Verifica tipos e gera o build de produção em `dist/` |
| `npm test` | Roda os testes unitários e de regressão com Vitest |
| `npm run test:e2e` | Roda os testes Playwright (`360px`, `390px`, `430px`, `1280px`) |
| `npm run preview` | Serve o build de produção localmente |

## Estrutura

```text
src/
  types/game.ts       # Contratos TypeScript do estado do jogo
  data/               # Times, elencos por era, eventos, mapas, patrocinadores
  engine/             # Regras puras, saves, auth, telemetria e testes
  i18n/               # Dicionários e utilitários dos 6 idiomas
  components/         # Telas, abas, modais e componentes reutilizáveis
public/               # Ícones, fundos, logos pixel art e Service Worker
supabase/             # Esquemas SQL, políticas RLS e RPCs
tests/e2e/            # Testes end-to-end Playwright
docs/                 # Guia de arquitetura e especificações traduzidas
```

Veja [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) (em inglês) para entender a organização interna.

## Status do projeto

**Pré-alfa (`v0.0.1`).** Jogável no navegador e publicado a partir de `main`.

Limites conhecidos: **Difícil / Realism+**, **Head Coach** e os **5 Desafios de Carreira** seguem bloqueados na tela inicial. A lógica solo roda no cliente; o Supabase protege contas, nuvem e regras servidor. `HofTab` lê `hof_scores` (`legacy`), enquanto a aposentadoria arquiva localmente.

## Contribuir, Segurança, Licença e Créditos

- [`CONTRIBUTING.md`](./CONTRIBUTING.md) · [`SECURITY.md`](./SECURITY.md) · [`LICENSE`](./LICENSE) (**GNU AGPL-3.0**, somente código) · [`CREDITS.md`](./CREDITS.md) · [`CONTRIBUTORS.md`](./CONTRIBUTORS.md) · [`CHANGELOG.md`](./CHANGELOG.md) · [`TECHNICAL_SPECIFICATIONS.md`](./TECHNICAL_SPECIFICATIONS.md) ([PT](./docs/specs/TECHNICAL_SPECIFICATIONS.pt.md))

## Aviso

Projeto de fã não oficial, sem vínculo com Valve Corporation, HLTV, FACEIT, ESEA ou quaisquer times e jogadores citados.
