[English](./README.md) · [Français](./README.fr.md) · [Español](./README.es.md) · [Português](./README.pt.md) · [Deutsch](./README.de.md) · **Русский**

# CS2 Life Sim — Road to Tier 1

Браузерный симулятор киберспортивной карьеры Counter-Strike (`CS:GO → CS2`, 2013–2027+) для игроков и фанатов про-сцены.

<p>
  <a href="https://paria-hub.github.io/cs2-life-sim/">
    <img src="https://img.shields.io/badge/%E2%96%B6_%D0%98%D0%93%D0%A0%D0%90%D0%A2%D0%AC-paria--hub.github.io%2Fcs2--life--sim-f97316?style=for-the-badge" alt="Играть в CS2 Life Sim онлайн" />
  </a>
  <a href="https://github.com/Paria-hub/cs2-life-sim/actions/workflows/ci.yml">
    <img src="https://github.com/Paria-hub/cs2-life-sim/actions/workflows/ci.yml/badge.svg?branch=dev" alt="Статус CI" />
  </a>
</p>

**[Играть сейчас →](https://paria-hub.github.io/cs2-life-sim/)**

## Скриншоты

| Создание игрока | Match Room 5v5 | Рейтинг HLTV и календарь |
| :---: | :---: | :---: |
| ![Экран создания игрока](./docs/images/creator.png) | ![Match Room 5v5](./docs/images/match-room.png) | ![Рейтинг HLTV и календарь](./docs/images/hltv.png) |

## Основные возможности

- **15 лет Counter-Strike (2013–2027+):** 8 стартовых эр с историческими составами, картами, правилами (`MR15`/`MR12`) и турнирами.
- **Играбельный Match Room 5v5:** вето, knife round, пистолетные раунды, тактические коллы (`CT`/`T`), овертайм (`MR3`), скорборд и интервью.
- **Меркато и контракты:** выкупы, аренды, опции выкупа, трейды 2 и 3 команд, свободные агенты, потолок зарплат и обмены ИИ.
- **Соревновательная сцена:** `FACEIT` (Elo до `5000`), `ESEA` (14 рангов + плей-офф Топ-4), академии, кубки, LAN и мейджоры.
- **Офлайн и 6 языков:** 4 локальных слота с бэкапом, необязательное облако Supabase, PWA и языки `FR`, `EN`, `ES`, `PT`, `RU`, `DE`.

## Как играть

- **Цель:** создай игрока (14–30 лет), поднимись из локальных очередей до Tier-1 команд и мейджоров и войди в Зал славы.
- **Один месяц:** каждый ход равен месяцу. Без контракта начни с работы или тренировки, потрать очки действия и нажми **Следующий месяц** (зарплаты, возраст, рейтинги, трансферы).
- **6 AP:** на месяц даётся `6` очков действия (`AP`) для матчей, тренировок, скримов, стримов, скаутинга и отношений. Травмы и выгорание временно снижают лимит.

## Локальный запуск

Нужен **Node.js 22** (как в `.github/workflows/ci.yml` и `.github/workflows/deploy.yml`).

```bash
git clone https://github.com/Paria-hub/cs2-life-sim.git
cd cs2-life-sim
npm install
npm run dev
```

Открой `http://localhost:5173/cs2-life-sim/`.

## Команды

| Команда | Описание |
| :--- | :--- |
| `npm run dev` | Запускает локальный сервер Vite с горячей перезагрузкой |
| `npm run typecheck` | Запускает строгую проверку типов (`tsc --noEmit`) |
| `npm run build` | Проверяет типы и собирает продакшен-версию в `dist/` |
| `npm test` | Запускает юнит- и регрессионные тесты Vitest |
| `npm run test:e2e` | Запускает E2E-тесты Playwright (`360px`, `390px`, `430px`, `1280px`) |
| `npm run preview` | Локально раздаёт продакшен-сборку |

## Структура проекта

```text
src/
  types/game.ts       # Типы TypeScript состояния игры
  data/               # Команды, составы по эрам, события, карты, спонсоры
  engine/             # Логика игры, сохранения, авторизация, тесты
  i18n/               # Переводы и утилиты для 6 языков
  components/         # Экраны, вкладки, модальные окна и UI
public/               # Иконки, фоны, пиксельные логотипы и Service Worker
supabase/             # SQL-схемы, политики RLS и RPC-функции
tests/e2e/            # End-to-end тесты Playwright
docs/                 # Руководство по архитектуре и спеки
```

Подробнее о внутренней структуре: [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) (на английском).

## Статус проекта

**Пре-альфа (`v0.0.1`).** Доступен в браузере и автоматически публикуется из ветки `main`.

Известные ограничения: **Сложный / Realism+**, **Head Coach** и **5 Испытаний карьеры** пока закрыты на старте. Логика одиночной игры работает в браузере; Supabase защищает аккаунты, облако и серверные правила. `HofTab` читает `hof_scores` (`legacy`), а завершение карьеры пока сохраняется локально.

## Участие, безопасность, лицензия и авторы

- [`CONTRIBUTING.md`](./CONTRIBUTING.md) · [`SECURITY.md`](./SECURITY.md) · [`LICENSE`](./LICENSE) (**GNU AGPL-3.0**, только код) · [`CREDITS.md`](./CREDITS.md) · [`CONTRIBUTORS.md`](./CONTRIBUTORS.md) · [`CHANGELOG.md`](./CHANGELOG.md) · [`TECHNICAL_SPECIFICATIONS.md`](./TECHNICAL_SPECIFICATIONS.md) ([RU](./docs/specs/TECHNICAL_SPECIFICATIONS.ru.md))

## Отказ от ответственности

Неофициальный фан-проект, не связанный с Valve Corporation, HLTV, FACEIT, ESEA или упомянутыми командами и игроками.
