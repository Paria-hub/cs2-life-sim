[Français](../../TECHNICAL_SPECIFICATIONS.md) · [English](./TECHNICAL_SPECIFICATIONS.en.md) · [Español](./TECHNICAL_SPECIFICATIONS.es.md) · [Português](./TECHNICAL_SPECIFICATIONS.pt.md) · [Deutsch](./TECHNICAL_SPECIFICATIONS.de.md) · **Русский**

# Техническое задание — CS2 Life Sim (`v0.0.1`)

> **Автор / Владелец:** Paria (`Paria-hub`)  
> **Текущий статус:** Играбельная пре-альфа **`v0.0.1`** на `https://paria-hub.github.io/cs2-life-sim/` (`main`).  
> **Версионирование:** [`VERSIONING.md`](../../VERSIONING.md) • **История изменений:** [`CHANGELOG.md`](../../CHANGELOG.md).

---

## 1. Цель и концепция продукта

**CS2 Life Sim** — браузерный и PWA-симулятор киберспортивной карьеры **Counter-Strike (CS:GO → CS2, 2013–2027+)** с быстрым стартом, реалистичной прогрессией и защитой от эксплойтов.

### Ключевые принципы
- **Быстро и удобно**: понятный месячный цикл (`6 AP`), автосохранение в 4 локальных слота с атомарным бэкапом.
- **Аутентичный CS**: декабрьский рейтинг HLTV по годам (`2013–2027+`), 3 столпа HLTV (`Achievements 500 + Form 200 + Recent LANs 300`), официальный Elo FACEIT (`K=50`), Knife Round (`!stay` / `!switch`), лестница ESEA (`D- → Rank S`) и реальные академии.
- **Честный баланс и безопасность**: защита от AFK-фарма, запрет ников про-игроков и leetspeak, Supabase под защитой RLS и admin RBAC.

---

## 2. Техническая архитектура, TypeScript и PWA

Стек: **Vite + React 18 + строгий TypeScript** (`101` тест Vitest, `0` ошибок сборки) и **полноценная PWA** ([MDN — Progressive web apps](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps)):

- **Строгий TypeScript**: `strict`, `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`, `noUncheckedIndexedAccess`, `noImplicitReturns`, `forceConsistentCasingInFileNames` — все ✅ включены.
- **Установка PWA (Android / iOS / ПК)**: `manifest.webmanifest`, иконки PNG `192×192` и `512×512`, Service Worker (`public/sw.js`) для оффлайн-игры, кнопка `📲 Установить` и адаптивная мобильная вёрстка (`≤ 640px`, `safe-area-inset-*`).

---

## 3. Функционал и контроль качества

1. **Создатель и 4 слота**: 8 эпох (`2013–2027+`), 6 регионов, 6 ролей (включая секретного `Coach`), защита рероллов от F5.
2. **Соревнования**: `Match Room 5v5` (Veto, Knife, 48 сценариев Роль × Карта, система честности), `FACEIT`, `ESEA`, `LAN / Cups`, `Структура` и `Академии`.
3. **Сцена HLTV и Медиа**: Топ-32 по годам + декабрьский архив HLTV, `480/480` реальных составов, `Major Pick'Em`, `HLTV Awards`, `𝕏 Pulse`, `YT / Twitch`, `Кейсы`, `Чёрный рынок` и `Зал славы`.
4. **6 языков и QA**: Полная поддержка **`FR / EN / ES / PT / RU / DE`** проверена Vitest QA Gate (`101/101` PASS) + автодеплой на GitHub Pages.


---

## Синхронизация v0.0.1+ (Лоты 1–3 и A–AF)
- **Про-карьера и Endgame:** Киберспортивные агенты, Спонсоры, Выкуп T1, Стикеры Мейджора, Roster Mania, Своя организация, Игровой дом и KPI тренера на месяц.
- **Турниры и Match Room:** RMR квалификации, Сетка Мейджора (Swiss + Playoffs), FPL/Rank S, Буткемп, Стратбук, Супер-Дуо, Команды IGL, Live Coach BO3 и Интервью.
- **Сцена, Скины и Контент:** Регионы, Ньюгены `2027+`, HLTV Fantasy, Скины 2.0 (Float, StatTrak™, Trade-Up, Капсулы стикеров и Рынок Steam), Наставники 1-on-1, Студия аналитики, Аренда в T2, Режим Инсайдера в 𝕏 Pulse, Карты Workshop по ролям, 5 Исторических вызовов и временная блокировка `Hardcore Ironman`.
- **Техника и PWA:** 6 языков (`FR / EN / ES / PT / RU / DE`), Облако Supabase и E2E Playwright (`360px / 390px / 430px`).
- **Лоты AG–AV (v0.0.1+):** Режим `Realism+` (`1.35×`), Ежедневные задания, Буткемп, Экспорт CSV/JSON, Роль `Head Coach`, Спонсоры девайсов, Подкаст `HLTV Confirmed`, Сравнение карьер, Pick'Em BO3, Задания сообщества, Аудио Арены, Экономика MatchRoom (Loss Bonus), ИИ-Меркато, Checksum Cloud Save и Модалки ARIA.
- **Лоты AW–BC (v0.0.1+):** Checksum Cloud Save в `saveManager.ts`, панель Head Coach в `ProTeamTab`, Патруль Overwatch, Улучшения Gaming House, Витрина трофеев и 6 E2E тестов Playwright.
- **Лоты BD–BK (v0.0.1+):** Продажа игроков клуба (`+$250`), Расширенные метрики HLTV, Продление контракта `+12m (+15%)`, Мерч-дроп (`5k+ фанатов`), VIP-клуб (`10k+ фанатов`) и Фильтр `W/L`.
- **Лоты BL–BO (v0.0.1+):** Code-splitting `MatchRoom`/`FaceitTab`/`RelationsTab`, Стипендия академии (`+$200`) и Сравнение с Топ-1 легендой эпохи.
- **Лоты BP–BS (v0.0.1+):** Оценка портфолио скинов (`CasesTab`), Ежегодный благотворительный шоу-матч (`1×/год`) и полный харденинг.
- **Лоты BT–BW (v0.0.1+):** Постоянные Перки Престижа (`HofTab`), Trust Factor (`FaceitTab`) и Личные рекорды.
- **Лоты BX–CA (v0.0.1+):** Киберспортивный психолог (`1×/мес`, `$120`, `-30 Tilt`), Национальный рейтинг Elo (`HltvTab`) и полировка.
- **Лоты CB–CE (v0.0.1+):** Разбор реплея после матча (`1×/день`), Выплата Партнёра Twitch (`500+ subs`) и Сводка Про-конфига в `ShopTab`.
- **Лоты CF–CI (v0.0.1+ QA Senior Hardening):** Детерминированный ГСЧ Mulberry32 (`seedRngEngine.ts`), полное сохранение F5 всех полей `v0.0.1+` в `saveManager.ts`, Фаззинг-тест (200 итераций) и CI GitHub Actions с Playwright E2E.
- **Лоты CJ–CM (v0.0.1+ Senior Architect & QA Уровень 2):** Внедрение зависимостей детерминированного ГСЧ (`runSeed` + `rngStep`) в `gameLogic.ts`, `majorBracketEngine.ts`, `coachLiveAndGearEngine.ts` и `MatchRoom.tsx`; явная FSM `CareerLifecyclePhase` + `stateInvariantsGuard.ts` (фаззинг 1000 шагов); Playwright E2E Уровень 2 (`desktop-1280` + моб., `full-career-qa.spec.ts`); code-splitting `i18n-pack` (`400.73 kB` / `391.33 KiB`); панель QA Diagnostics в `AdminModal.tsx` и ревизия `2026-12-25-r53`.
- **Лоты CN–CQ (v0.0.1+ Финальное усиление и Headless MatchRoom):** Чистый движок `matchRoomEngine.ts` + `MatchReplayTrace` F5; версионированные миграции (`v0→v1→v2`) и сжатие квоты в `saveManager.ts`; soak-тест **240 мес. (`2013→2033`)** + защита от дублей в меркато `worldSim.ts`; CI-бюджет `scripts/check-bundle-budget.mjs`, E2E клавиатура `Tab/Escape` + офлайн PWA, временная блокировка `Hard/Realism+` и `Coach` в `StartScreen.tsx`, ревизия `2026-12-25-r54`.
- **Лоты CR–CU (v0.0.1+ Про-контент: Grand Slam, Roster Lock, MatchRoom V2 и Скримы):** Трекер **CS Grand Slam ($1M / $200k за 4/10 титулов)**, правило **Valve Major Roster Lock** (за 2 мес. до Мейджора) и **Franchise Player**; **Пистолетные раунды R1/R13**, **Save AWP** и **Таймлайн раундов** (`MatchRoom` & `FaceitTab`); **Усталость от турниров** + Skip C-Tier и **Скрим по карте**; **Именные медали MVP HLTV** в Витрине и PNG-карте (`Hard`/`Coach`/`5 челленджей` закрыты), бандл `< 400 KiB` (`356.71 kB` / `348.35 KiB`), ревизия `2026-12-25-r56`.
- **Лоты CV–CY (v0.0.1+ Stand-In T1, Дерби эпох, Genuine Pins и Дуэль по роли):** Экстренный **Stand-In в T1** (`rollStandInOffer` / `resolveStandInTournament`); **Дерби эпох** (`NiP vs FNATIC`, `NAVI vs FaZe`, `Vitality vs Spirit`… +4 моментум и 2x фанаты); **Valve Genuine Pins ($25)**, **Дуэль по роли HLTV** и **Топ-3 хайлайта** (`CasesTab`, `HltvTab`, `HofTab`, PNG); фиксы S4 CR–CU, сохранение `v4`, блокировки `Hard/Coach/5 челленджей`, бандл `< 400 KiB` (`359.83 kB` / `351.40 KiB`), ревизия `2026-12-25-r57`.
- **Лоты CZ–DG (v0.0.1+ Team Chemistry 2.0, Бенч/Кик звезды, Именной мерч, MatchRoom V3 и Top 20 HLTV):** **Team Chemistry 2.0** (синергия ролей, стаж, буткемп `-2 AP`), **Поведение и критические диалоги** (Капитан `+6%` или Предупреждение → Бенч → Кик даже при Rating `#1` + Искупление), **Именной мерч и контракты MVP/Anti-Poach**, **MatchRoom V3** (клатчи 1v3/1v4, эйсы, ниндзя-дефьюзы, эко -> хайлайты и виральные посты), **Top 20 HLTV** по эпохам, **Автографы, сувенирные наборы и Монета Мейджора**, мобильная панель и фильтры `𝕏 Pulse`, миграция `v5`, бандл `< 400 KiB` (`373.83 kB` / `365.07 KiB`), ревизия `2026-12-26-r58`.

- **Lots DI–DO (v0.0.1+ Власть Капитана, Major BO3 Вето, Трай-ауты, Watch Party и Клавиши MatchRoom):** **Власть Капитана** (`1×/квартал`, гнев раздевалки, Немезида, кризис GM), **Трай-ауты 3 матча** (`+15%` ЗП) и **Бонус лояльности** (`12+` мес), **Major Live Bracket V2** (`preferredMap`, таймаут `+4%`, церемония трофея/MVP), **Watch Party** и **Коллабы Про**, **Карточка HLTV PNG V2** + сводка, клавиши **MatchRoom** `[1-4]`/`[Пробел]`, проверка баланса `ShopTab`, миграция `v6`, бандл `< 400 KiB` (`374.71 kB` / `365.92 KiB`), ревизия `2026-12-26-r59`.
- **Lots DP–DT (v0.0.1+ Соперничества Немезиды, Кулдаун Трай-аутов, Хронология и Умное Вето):** **Соперничества Немезиды** (`+2 Реп / +400 Фанатов` и пост `𝕏 Pulse`), **месячный кулдаун Tryout** (`lastTryoutMonthKey`), **Watch Party по календарю**, **Годовая хронология** (`HofTab`), **Умное вето** (винрейт карт), миграция `v7`, бандл `< 400 KiB` (`376.68 kB` / `367.85 KiB`), ревизия `2026-12-26-r60`.
- **Lots DU–DZ (v0.0.1+ Меркато FM / NBA 2K, Трейды 2/3 Команд, ИИ↔ИИ, Пакт Дуо и `.md`):** Модуль `mercatoEngine.ts` (выкуп по эпохам, потенциал/спад, потребности ИИ, трейды на 2 и **3 команды** с наследованием контракта, фоновый рынок ИИ↔ИИ и входящие офферы), **Пакт Дуо** (`+3%`), **Экспорт `.md`**, лимит `winProb <= 88%`, миграция `v8`, бандл `< 400 KiB` (`377.34 kB` / `368.49 KiB`), ревизия `2026-12-26-r61`.
- **Lots EA–EE (v0.0.1+ Синхр. WorldState, Deadline Day, Исторический Скаут и Оценка Состава):** Реальная синхронизация `worldState.rosters`, **`🚨 DEADLINE DAY`**, скаут (`$500 / 1 AP`) из `public/hltv-prospects.json`, оценка состава (`StructureTab`), миграция `v9`, бандл `< 400 KiB` (`381.20 kB` / `372.27 KiB`), ревизия `2026-12-26-r62`.
- **Lots EF–EJ (v0.0.1+ Watchlist Скаута, Продления и Оптимизация Бандла):** Авто-алерты `Scout Alert` (`< 6м`), **`extendTeammateContract`** (`✍️ +12м` в `StructureTab`), дедупликация `syncWorldRosterMove`, бандл `< 360 KiB` (`366.87 kB` / `358.27 KiB`), ревизия `2026-12-26-r63`.
- **Lots EK–EO (v0.0.1+ Свободные агенты `$0`, Типы сделок, Трансферы HLTV и Мобильный аудит):** Пул **Свободных агентов** (`$0 buyout`, `signFreeAgent`), селектор сделок (`full`, `installment -15%`, `resale_clause -20%`), карточка **`HltvTab`** (`⚔️ Соперничество` + трансферы), аудит `360px` E2E, бандл `367.13 kB` / `358.52 KiB`, ревизия `2026-12-26-r64`.
- **Lots EP–ET (v0.0.1+ Аренда 6м, Уникальные игроки Академии, E2E Капитана и Аудит Экономики):** **Аренда 6м** (`+0.008 R/мес`, авто-возврат), бейдж **`ACAD`**, E2E **`captain-mercato.spec.ts`** (`16/16`), проверка экономики `2013–2027`, миграция `v10`, бандл `367.49 kB` / `358.87 KiB`, ревизия `2026-12-26-r65`.
- **Lots EU–EZ (v0.0.1+ Elo FACEIT 5000, Отзыв аренды, Фильтры Меркато и Roster Lock):** Лимит **5000 Elo** (`2800+` T2/T3, `3100+` T1), **`recallLoanEarly`** (`$15k`), подфильтры (`SocialFeedTab`), баннер **`🔒 ROSTER LOCK`**, бандл `367.93 kB` / `359.31 KiB`, ревизия `2026-12-26-r66`.
- **Lots FA–FE (v0.0.1+ Опция выкупа аренды 85%, Защита Roster Mania и i18n 6 языков):** Опция выкупа (`85%`), защита арендованных в `runRosterManiaIfBreak`/`runPostMajorMercatoTransfer`, i18n 6 языков на подфильтрах и `🔒 ROSTER LOCK`, миграция `v11`, ревизия `2026-12-26-r67`.
- **Lots FF–FJ (v0.0.1+ Бейдж, Контрпредложение +10%, FFP и Аренды HLTV):** Цикл `while` (`7→5`), бейдж `Option X $`, `counterLoanBuyOption` (`+10%`), шкала **FFP** (`Норма`/`Напряжённо`/`Красный`), `netMercatoBalance`, фильтры в `StructureTab` и аренды в `HltvTab`; ревизия `2026-12-26-r68`.
- **Lots FK–FP (v0.0.1+ Динамический Salary Cap, Trade Block / Salary Dump, Долг и Драма):** `getStructureSalaryCap` (Tier/Эра/Трофеи), `evaluateSalaryCapCrunchMonthly` (Trade Block `-20%` / принуд. трейд или Salary Dump), алерт и сброс `pendingInstallmentDebt`, RNG на `+10%`, `resolveMercatoDrama` и i18n 6 языков; ревизия `2026-12-26-r69`.
- **Lots FQ–FU (v0.0.1+ Зарплаты по Эрам 2013–2027+, `5/5` Принуд. Трейд, Переговоры и Призовые):** `computeEraSalaryMultiplier` / `getEraScaledSalaryRange` (`0.35× → 1.15×`), строгие `5/5` в `force_trade`, проекция Salary Cap на все buyout без обмена, бейдж `Cap : X%` (`HltvTab`), `renegotiatePlayerContract` (`+15%` / `+24м`), призовые в `orgBudget` и `🏆 Bonus Cap`; ревизия `2026-12-26-r70`.
- **Lots FV–FZ (v0.0.1+ Комиссия отзыва по Эре, Бонус трофеев ИИ, Фильтр `Cap Crunch` `-15%` и Хроника инфляции):** `getLoanRecallFee` по эре, трофеи ИИ в `getTeamCapSnapshot`, фильтр `💸 Cap Crunch` (`HltvTab`), скидка `-15%` на buyout в кризисе и посты `𝕏 Pulse` (`2015–2025+`); `91/91` Vitest, бандл `370.89 kB` / `362.20 KiB`, ревизия `2026-12-26-r71`.
- **Lots GA–GE (v0.0.1+ Постоянный флаг инфляции, Мейджоры 2013–2019, `sell-on` 15% и Экономика в HoF):** `eraInflationShownYears`, точные призовые мейджоров 2013–2019, активные клаузулы `sell-on` 15% на `resale_clause` (автосписание при продаже/Salary Dump + очистка при смене клуба) и карточка в `HofTab`; `92/92` Vitest, бандл `374.00 kB` / `365.24 KiB`, ревизия `2026-12-26-r72`.
- **Lots GF–GJ (v0.0.1+ Пик ЗП, Двусторонние `sell-on` 15%, Контекст эры и `Escape` HLTV):** `careerPeakSalary` / `biggestBuyoutPaid`, `incomingSellOnClauses` 15% при сделках ИИ↔ИИ, список клаузул + множитель эры + `totalOrgPrizeMoney` (`StructureTab`), `ESL One Katowice` ограничен `2015` и `Escape` в `HltvTab`; `93/93` Vitest, бандл `378.26 kB` / `369.40 KiB`, ревизия `2026-12-26-r73`.
- **Lots GK–GO (v0.0.1+ Бандл `< 340 KiB`, Уровни `sell-on` `10/15/25%`, Кап `50M` и CSV):** чанк `patch-notes` (`vite.config.ts`) снижает бандл до **`336.73 kB` / `328.84 KiB`**, уровни клаузулы `10/15/25%`, точные суммы и тишина `(+0 $)` на капе `50M`, приоритет `Escape` E2E и безопасный экспорт **`buildMercatoCsv`** (`= + - @ \t \r` и пробелы, `StructureTab`); `94/94` Vitest, ревизия `2026-12-26-r74`.
- **Lots GP–GT (v0.0.1+ Единые агенты, `sell-on` при продаже, `DEADLINE DAY` и i18n 6 языков):** `getAgentMercatoPerks` в `agentTier` (`0..3`), `resolveLoanBuyOption(..., 10|15|25)` (`100%/95%/88%`), баннер `⏰ DEADLINE DAY` (`ContractsTab` + `SocialFeedTab`) и метки меркато на 6 языках; `95/95` Vitest, бандл **`336.73 kB` / `328.84 KiB`**, ревизия `2026-12-26-r75`.
- **Lots GU–GY (v0.0.1+ Торги `DEADLINE DAY`, Годовая цель агента, Рекорды HoF и полный i18n):** `pendingBiddingWar` / `resolveBiddingWar` (`+8%/+15%`), `getAgentAnnualGoal` / `claimAgentAnnualGoal` (`-3%` ком.), `totalOrgPrizeMoney` / `sellOnEarnedTotal` / `deadlineDealsCount` (`HofTab`) и последние метки меркато на 6 языках; `96/96` Vitest, бандл **`338.88 kB` / `330.94 KiB`**, ревизия `2026-12-26-r76`.
- **Lots GZ–HD (v0.0.1+ Пресс-конференция перед матчем, Цель капитана на месяц и Экспорт JSON):** `buildPreMatchPressOutcome` (`MatchRoom` 6 языков, `1×/матч`), `activateCaptainRosterGoal` / `claimCaptainRosterGoal` (защита `+1` матч, строгая проверка `saveManager`, лимит `50M`), `buildCareerJsonExport` (`HofTab` **`📥 Экспорт JSON`**), перевод `Рейтинг ≥ 1.10` и тест `overpay` `50M`; `97/97` Vitest, бандл **`340.84 kB` / `332.85 KiB`**, ревизия `2026-12-26-r77`.
- **Lots HE–HI (v0.0.1+ Фильтр `Пресса`, Серия лидерства и Сравнение JSON):** фильтр `Пресса` 6 языков (`SocialFeedTab`), `captainGoalsCompleted` + **`🎖️ Лидер (+10%)`** на 3 целях (`ContractsTab`, `HofTab`), строгий `parseCareerJsonExport` (`≤ 64 КБ`, anti-`__proto__`) + **`📤 Сравнить JSON`** и fuzz `NaN`/`-1` `saveManager`; `98/98` Vitest, бандл **`346.99 kB` / `338.85 KiB`**, ревизия `2026-12-26-r78`.
- **Lots HJ–HN (v0.0.1+ Строгие типы JSON, Счёт `vs`, Итоги года и `HofTab` Offline):** `invalid_types` + strip BiDi + `Math.floor`, общий счёт и дельты (`HofTab`), карточка **`📅 Карьера · ${year}`** (Majors и S-Tier раздельно) (`HofTab`/`StructureTab`) и `HofTab` в основном бандле для 100% офлайн-PWA; `99/99` Vitest, бандл **`350.15 kB` / `341.94 KiB`**, ревизия `2026-12-26-r79`.
- **Lots HO–HT (v0.0.1+ Рубеж `100/100`: Ножевой раунд 50/50, Смена `CT↔T`, Копирование и SW `v2`):** `resolveKnifeRoundEntry`, автосмена `CT ↔ T` MR12/MR15 (сброс `$800` + `MAP_SIDE_BIAS_EXT`), **`📋 Копировать`** (`HofTab`), кэш `cs2-life-sim-pwa-v2` и подсказка `Moves`; **`100/100`** Vitest, бандл **`351.62 kB` / `343.38 KiB`**, ревизия `2026-12-26-r80`.
- **Lots HU–HY (v0.0.1+ MatchRoom `ESEA`, История `HT` и `OT MR3`):** `applyEseaLeagueResult` (активный пропуск, лимит `14/14`, `500M`, `clearPendingMatch` + `cancelSubmitRef`, `EseaTab` → `MatchRoom`), `startSide`/`halftimeScore`/`overtimePlayed` (`FaceitTab`/`saveManager` + очистка `eseaState`), настоящий `OT MR3` (`$10,000`, смена каждые 3 раунда, без pistol в OT, монотонный `Sim to End`) и подсказка `Save AWP` на 6 языках; `101/101` Vitest, бандл **`354.07 kB` / `345.77 KiB`**, ревизия `2026-12-26-r81`.
