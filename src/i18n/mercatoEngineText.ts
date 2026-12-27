import { pickLang } from "./uiText";
import { formatMoney } from "../engine/utils";
import type { LangCode } from "../types/game";

/**
 * Externalized 6-language message helpers for `mercatoEngine.ts`
 * (keeps `mercatoEngine.ts` compact and strictly under 2,000 lines).
 */
export function mTxt(
  lang: LangCode,
  pack: { fr: string; en: string; es: string; pt: string; ru: string; de: string }
): string {
  return pickLang(lang, pack);
}

export function mRosterLock(lang: LangCode, upcomingMajorName?: string): string {
  const mj = upcomingMajorName ?? mTxt(lang, { fr: "pré-Major", en: "pre-Major", es: "pre-Major", pt: "pré-Major", ru: "до Major", de: "Vor-Major" });
  return mTxt(lang, {
    fr: `Valve Roster Lock actif (${mj}).`,
    en: `Valve Roster Lock active (${mj}).`,
    es: `Valve Roster Lock activo (${mj}).`,
    pt: `Valve Roster Lock ativo (${mj}).`,
    ru: `Действует Valve Roster Lock (${mj}).`,
    de: `Valve Roster Lock aktiv (${mj}).`
  });
}

export function mSellOnNote(lang: LangCode, pct: number, club: string, cutTxt: string): string {
  return mTxt(lang, {
    fr: ` [clause ${pct}% à ${club} : -${cutTxt}]`,
    en: ` [${pct}% clause to ${club}: -${cutTxt}]`,
    es: ` [cláusula ${pct}% a ${club}: -${cutTxt}]`,
    pt: ` [cláusula ${pct}% à ${club}: -${cutTxt}]`,
    ru: ` [отчисление ${pct}% в ${club}: -${cutTxt}]`,
    de: ` [${pct}% Klausel an ${club}: -${cutTxt}]`
  });
}

export function mIncomingSellOnNote(lang: LangCode, pct: number, playerName: string, bonusTxt: string): string {
  return mTxt(lang, {
    fr: `💰 Clause sell-on ${pct}% encaissée sur ${playerName} (+${bonusTxt}) !`,
    en: `💰 ${pct}% sell-on clause collected on ${playerName} (+${bonusTxt})!`,
    es: `💰 ¡Cláusula sell-on ${pct}% cobrada por ${playerName} (+${bonusTxt})!`,
    pt: `💰 Cláusula sell-on ${pct}% recebida por ${playerName} (+${bonusTxt})!`,
    ru: `💰 Получены ${pct}% с перепродажи ${playerName} (+${bonusTxt})!`,
    de: `💰 ${pct}% Weiterverkaufsklausel für ${playerName} kassiert (+${bonusTxt})!`
  });
}

export function mAgentGoalMsg(
  lang: LangCode,
  code: "ended" | "inactive" | "claimed" | "unmet" | "ok",
  extra?: { label?: string; bonusTxt?: string; year?: number }
): string {
  switch (code) {
    case "ended":
      return mTxt(lang, { fr: "Carrière terminée ou suspendue.", en: "Career ended or banned.", es: "Carrera terminada o baneada.", pt: "Carreira encerrada ou banida.", ru: "Карьера завершена или бан.", de: "Karriere beendet oder gesperrt." });
    case "inactive":
      return mTxt(lang, { fr: "Recrute un agent pour débloquer l'objectif annuel.", en: "Hire an agent to unlock the annual goal.", es: "Contrata un agente para desbloquear el objetivo.", pt: "Contrate um agente para liberar a meta anual.", ru: "Найми агента, чтобы открыть годовую цель.", de: "Heuere einen Agenten für das Jahresziel an." });
    case "claimed":
      return mTxt(lang, { fr: "Bonus d'objectif agent déjà réclamé cette année.", en: "Agent goal bonus already claimed this year.", es: "Bono de objetivo ya cobrado este año.", pt: "Bônus da meta já resgatado neste ano.", ru: "Бонус цели агента уже получен в этом году.", de: "Agenten-Zielbonus dieses Jahr bereits abgeholt." });
    case "unmet":
      return mTxt(lang, { fr: `Objectif non atteint : ${extra?.label}.`, en: `Goal not met: ${extra?.label}.`, es: `Objetivo no cumplido: ${extra?.label}.`, pt: `Meta não atingida: ${extra?.label}.`, ru: `Цель не выполнена: ${extra?.label}.`, de: `Ziel nicht erreicht: ${extra?.label}.` });
    case "ok":
      return mTxt(lang, {
        fr: `🎁 Objectif agent validé : +${extra?.bonusTxt} & -3% commission sur tes prolongations (${extra?.year}) !`,
        en: `🎁 Agent goal completed: +${extra?.bonusTxt} & -3% fee on extensions (${extra?.year})!`,
        es: `🎁 Objetivo cumplido: +${extra?.bonusTxt} y -3% comisión (${extra?.year})!`,
        pt: `🎁 Meta concluída: +${extra?.bonusTxt} e -3% taxa nas renovações (${extra?.year})!`,
        ru: `🎁 Цель выполнена: +${extra?.bonusTxt} и -3% комиссия (${extra?.year})!`,
        de: `🎁 Agentenziel erfüllt: +${extra?.bonusTxt} & -3% Gebühr (${extra?.year})!`
      });
  }
}

export function mScoutMsg(
  lang: LangCode,
  code: "role" | "ap" | "budget" | "dup" | "missing" | "ok",
  v?: { costTxt?: string; target?: string; year?: number; name?: string; age?: number; team?: string; pot?: string; peak?: number; dec?: number; buyTxt?: string }
): string {
  switch (code) {
    case "role":
      return mTxt(lang, { fr: "Contrat Pro, Coach ou Structure requis pour envoyer un Scout.", en: "Pro contract, Coach, or Org required to send a Scout.", es: "Contrato Pro, Coach o Club requerido para ojeador.", pt: "Contrato Pro, Coach ou Org necessário para olheiro.", ru: "Нужен про-контракт, тренер или клуб для скаута.", de: "Profivertrag, Coach oder Org für Scout nötig." });
    case "ap":
      return mTxt(lang, { fr: "1 AP requis pour envoyer un Scout.", en: "1 AP required to send a Scout.", es: "1 AP requerido para enviar ojeador.", pt: "1 AP necessário para enviar olheiro.", ru: "Нужен 1 AP для отправки скаута.", de: "1 AP für Scout nötig." });
    case "budget":
      return mTxt(lang, { fr: `Budget org insuffisant (${v?.costTxt} requis).`, en: `Insufficient org budget (${v?.costTxt} required).`, es: `Presupuesto insuficiente (${v?.costTxt}).`, pt: `Orçamento insuficiente (${v?.costTxt}).`, ru: `Недостаточно бюджета (${v?.costTxt}).`, de: `Org-Budget zu niedrig (${v?.costTxt}).` });
    case "dup":
      return mTxt(lang, { fr: `${v?.target} a déjà été scouté.`, en: `${v?.target} was already scouted.`, es: `${v?.target} ya fue ojeado.`, pt: `${v?.target} já foi avaliado.`, ru: `${v?.target} уже проскаутирован.`, de: `${v?.target} wurde bereits gescoutet.` });
    case "missing":
      return mTxt(lang, { fr: `Joueur "${v?.target}" introuvable pour cette ère (${v?.year}).`, en: `Player "${v?.target}" not found for ${v?.year}.`, es: `Jugador "${v?.target}" no encontrado en ${v?.year}.`, pt: `Jogador "${v?.target}" não encontrado em ${v?.year}.`, ru: `Игрок "${v?.target}" не найден в ${v?.year}.`, de: `Spieler "${v?.target}" für ${v?.year} nicht gefunden.` });
    case "ok":
      return mTxt(lang, {
        fr: `🔎 Scout ${v?.name} (${v?.age}a, ${v?.team}) : Potentiel ${v?.pot} • Pic ${v?.peak}a • Déclin ${v?.dec}a • Buyout ${v?.buyTxt}`,
        en: `🔎 Scout ${v?.name} (${v?.age}yo, ${v?.team}): Potential ${v?.pot} • Peak ${v?.peak} • Decline ${v?.dec} • Buyout ${v?.buyTxt}`,
        es: `🔎 Scout ${v?.name} (${v?.age}a, ${v?.team}): Potencial ${v?.pot} • Pico ${v?.peak} • Declive ${v?.dec} • Buyout ${v?.buyTxt}`,
        pt: `🔎 Scout ${v?.name} (${v?.age}a, ${v?.team}): Potencial ${v?.pot} • Auge ${v?.peak} • Queda ${v?.dec} • Buyout ${v?.buyTxt}`,
        ru: `🔎 Скаут ${v?.name} (${v?.age} л., ${v?.team}): Потенц. ${v?.pot} • Пик ${v?.peak} • Спад ${v?.dec} • Выкуп ${v?.buyTxt}`,
        de: `🔎 Scout ${v?.name} (${v?.age} J., ${v?.team}): Potenzial ${v?.pot} • Peak ${v?.peak} • Decline ${v?.dec} • Buyout ${v?.buyTxt}`
      });
  }
}

export function mExtendMateMsg(
  lang: LangCode,
  code: "cap" | "missing" | "max" | "budget" | "ok" | "hist",
  v?: { name?: string; feeTxt?: string; months?: number; buyTxt?: string }
): string {
  switch (code) {
    case "cap":
      return mTxt(lang, { fr: "Le rôle de Capitaine est requis pour prolonger un coéquipier.", en: "Captain role is required to extend a teammate.", es: "Se requiere ser Capitán para ampliar a un compañero.", pt: "É necessário ser Capitão para renovar um companheiro.", ru: "Для продления тиммейта нужна роль капитана.", de: "Kapitänsrolle für Teamkollegen-Verlängerung nötig." });
    case "missing":
      return mTxt(lang, { fr: "Coéquipier introuvable dans le roster.", en: "Teammate not found on roster.", es: "Compañero no encontrado.", pt: "Companheiro não encontrado.", ru: "Тиммейт не найден.", de: "Teamkollege nicht im Roster." });
    case "max":
      return mTxt(lang, { fr: `${v?.name} est déjà prolongé au maximum (36 mois).`, en: `${v?.name} is already maxed out (36 months).`, es: `${v?.name} ya tiene el máximo (36 meses).`, pt: `${v?.name} já está no máximo (36 meses).`, ru: `${v?.name} уже на макс. сроке (36 мес.).`, de: `${v?.name} hat bereits Maximum (36 Mon.).` });
    case "budget":
      return mTxt(lang, { fr: `Budget org insuffisant (${v?.feeTxt} requis).`, en: `Insufficient org budget (${v?.feeTxt} required).`, es: `Presupuesto insuficiente (${v?.feeTxt}).`, pt: `Orçamento insuficiente (${v?.feeTxt}).`, ru: `Недостаточно бюджета (${v?.feeTxt}).`, de: `Org-Budget zu niedrig (${v?.feeTxt}).` });
    case "hist":
      return mTxt(lang, { fr: `Prolongation : ${v?.name} étendu à ${v?.months} mois (buyout ${v?.buyTxt})`, en: `Extension: ${v?.name} to ${v?.months} mo (buyout ${v?.buyTxt})`, es: `Ampliación: ${v?.name} a ${v?.months} meses (buyout ${v?.buyTxt})`, pt: `Renovação: ${v?.name} até ${v?.months} meses (buyout ${v?.buyTxt})`, ru: `Продление: ${v?.name} до ${v?.months} мес. (выкуп ${v?.buyTxt})`, de: `Verlängerung: ${v?.name} auf ${v?.months} Mon. (Buyout ${v?.buyTxt})` });
    case "ok":
      return mTxt(lang, { fr: `✍️ ${v?.name} prolongé à ${v?.months} mois (buyout ${v?.buyTxt}, prime ${v?.feeTxt}) !`, en: `✍️ ${v?.name} extended to ${v?.months} mo (buyout ${v?.buyTxt}, bonus ${v?.feeTxt})!`, es: `✍️ ${v?.name} ampliado a ${v?.months}m (buyout ${v?.buyTxt}, prima ${v?.feeTxt})!`, pt: `✍️ ${v?.name} renovado por ${v?.months}m (buyout ${v?.buyTxt}, luvas ${v?.feeTxt})!`, ru: `✍️ ${v?.name} продлён до ${v?.months} мес. (выкуп ${v?.buyTxt}, бонус ${v?.feeTxt})!`, de: `✍️ ${v?.name} auf ${v?.months}M verlängert (Buyout ${v?.buyTxt}, Bonus ${v?.feeTxt})!` });
  }
}

export function mRenegMsg(
  lang: LangCode,
  code: "blocked" | "cooldown" | "cond" | "capMax" | "raiseOk" | "monthsLeft" | "budget" | "extOk",
  v?: { rating?: string; cap?: number; trust?: number; oldTxt?: string; newTxt?: string; months?: number; bonusTxt?: string; netTxt?: string; pct?: number; commTxt?: string }
): string {
  switch (code) {
    case "blocked":
      return mTxt(lang, { fr: "Renégociation impossible (sans contrat, banc ou sur le Trade Block).", en: "Cannot renegotiate (no contract, benched, or on Trade Block).", es: "Imposible renegociar (sin contrato, banquillo o Trade Block).", pt: "Impossível renegociar (sem contrato, banco ou Trade Block).", ru: "Нельзя переговаривать (нет контракта, бенч или Trade Block).", de: "Neuverhandlung blockiert (kein Vertrag, Bank oder Trade Block)." });
    case "cooldown":
      return mTxt(lang, { fr: "Augmentation déjà négociée ce semestre (1×/6 mois).", en: "Raise already negotiated this half-year (1×/6 mo).", es: "Subida ya negociada este semestre (1×/6m).", pt: "Aumento já negociado neste semestre (1×/6m).", ru: "Повышение уже обсуждалось в этом полугодии (1×/6 мес.).", de: "Gehaltserhöhung dieses Halbjahr schon verhandelt (1×/6M)." });
    case "cond":
      return mTxt(lang, { fr: `Conditions requises : Rating ≥ 1.15 (${v?.rating}), Cap < 90% (${v?.cap}%), Trust ≥ 60 (${v?.trust}).`, en: `Required: Rating ≥ 1.15 (${v?.rating}), Cap < 90% (${v?.cap}%), Trust ≥ 60 (${v?.trust}).`, es: `Requerido: Rating ≥ 1.15 (${v?.rating}), Cap < 90% (${v?.cap}%), Confianza ≥ 60 (${v?.trust}).`, pt: `Requerido: Rating ≥ 1.15 (${v?.rating}), Cap < 90% (${v?.cap}%), Confiança ≥ 60 (${v?.trust}).`, ru: `Нужно: Rating ≥ 1.15 (${v?.rating}), Cap < 90% (${v?.cap}%), Доверие ≥ 60 (${v?.trust}).`, de: `Nötig: Rating ≥ 1.15 (${v?.rating}), Cap < 90% (${v?.cap}%), Vertrauen ≥ 60 (${v?.trust}).` });
    case "capMax":
      return mTxt(lang, { fr: "Plafond individuel du Salary Cap déjà atteint (35%).", en: "Individual Salary Cap ceiling already reached (35%).", es: "Tope individual de salario ya alcanzado (35%).", pt: "Teto salarial individual já atingido (35%).", ru: "Индивидуальный потолок зарплат достигнут (35%).", de: "Individuelle Cap-Obergrenze erreicht (35%)." });
    case "raiseOk":
      return mTxt(lang, { fr: `💰 Augmentation signée : ${v?.oldTxt} → ${v?.newTxt}/mois !`, en: `💰 Raise signed: ${v?.oldTxt} → ${v?.newTxt}/mo!`, es: `💰 ¡Aumento firmado: ${v?.oldTxt} → ${v?.newTxt}/mes!`, pt: `💰 Aumento assinado: ${v?.oldTxt} → ${v?.newTxt}/mês!`, ru: `💰 Повышение подписано: ${v?.oldTxt} → ${v?.newTxt}/мес.!`, de: `💰 Erhöhung unterzeichnet: ${v?.oldTxt} → ${v?.newTxt}/Mon.!` });
    case "monthsLeft":
      return mTxt(lang, { fr: `Prolongation disponible uniquement si ≤ 12 mois restants (${v?.months}m).`, en: `Extension only available with ≤ 12 months left (${v?.months}m).`, es: `Ampliación disponible solo con ≤ 12 meses (${v?.months}m).`, pt: `Renovação disponível só com ≤ 12 meses (${v?.months}m).`, ru: `Продление доступно только при ≤ 12 мес. (${v?.months}m).`, de: `Verlängerung nur bei ≤ 12 Mon. Restlaufzeit (${v?.months}M).` });
    case "budget":
      return mTxt(lang, { fr: `Budget org insuffisant pour la prime (${v?.bonusTxt} requis).`, en: `Insufficient org budget for bonus (${v?.bonusTxt} required).`, es: `Presupuesto insuficiente para prima (${v?.bonusTxt}).`, pt: `Orçamento insuficiente para luvas (${v?.bonusTxt}).`, ru: `Недостаточно бюджета для бонуса (${v?.bonusTxt}).`, de: `Org-Budget zu niedrig für Bonus (${v?.bonusTxt}).` });
    case "extOk": {
      const feePart = v?.commTxt ? ` (${v.pct}%: -${v.commTxt})` : "";
      return mTxt(lang, { fr: `✍️ Contrat prolongé (+24m) ! Prime nette : +${v?.netTxt}${feePart}.`, en: `✍️ Contract extended (+24m)! Net bonus: +${v?.netTxt}${feePart}.`, es: `✍️ ¡Contrato ampliado (+24m)! Neto: +${v?.netTxt}${feePart}.`, pt: `✍️ Contrato renovado (+24m)! Líquido: +${v?.netTxt}${feePart}.`, ru: `✍️ Контракт продлён (+24м)! Чистый бонус: +${v?.netTxt}${feePart}.`, de: `✍️ Vertrag verlängert (+24M)! Netto-Bonus: +${v?.netTxt}${feePart}.` });
    }
  }
}

export function mSignFreeMsg(
  lang: LangCode,
  code: "cap" | "notFree" | "budget" | "full" | "sumReplace" | "sumJoin",
  v?: { name?: string; bonusTxt?: string; dep?: string; team?: string }
): string {
  switch (code) {
    case "cap":
      return mTxt(lang, { fr: "Le rôle de Capitaine est requis pour signer un Agent Libre.", en: "Captain role is required to sign a Free Agent.", es: "Se requiere ser Capitán para fichar un Agente Libre.", pt: "É necessário ser Capitão para contratar um Agente Livre.", ru: "Для подписания свободного агента нужна роль капитана.", de: "Kapitänsrolle für Free-Agent-Signing nötig." });
    case "notFree":
      return mTxt(lang, { fr: `${v?.name} n'est pas disponible en Agent Libre (${formatMoney(0, lang)} buyout).`, en: `${v?.name} is not available as a Free Agent (${formatMoney(0, lang)} buyout).`, es: `${v?.name} no está libre (${formatMoney(0, lang)} buyout).`, pt: `${v?.name} não está disponível livre (${formatMoney(0, lang)} buyout).`, ru: `${v?.name} недоступен как свободный агент (${formatMoney(0, lang)} выкуп).`, de: `${v?.name} ist nicht als Free Agent (${formatMoney(0, lang)} Buyout) verfügbar.` });
    case "budget":
      return mTxt(lang, { fr: `Budget org insuffisant pour la prime de signature (${v?.bonusTxt}).`, en: `Insufficient org budget for signing bonus (${v?.bonusTxt}).`, es: `Presupuesto insuficiente para prima (${v?.bonusTxt}).`, pt: `Orçamento insuficiente para luvas (${v?.bonusTxt}).`, ru: `Недостаточно бюджета для бонуса (${v?.bonusTxt}).`, de: `Org-Budget zu niedrig für Bonus (${v?.bonusTxt}).` });
    case "full":
      return mTxt(lang, { fr: "Effectif 5/5 plein : choisis le coéquipier à libérer.", en: "Roster 5/5 full: pick the teammate to release.", es: "Plantilla 5/5 llena: elige a quién liberar.", pt: "Elenco 5/5 cheio: escolha quem dispensar.", ru: "Состав 5/5 полон: выбери игрока для замены.", de: "Kader 5/5 voll: wähle den zu entlassenden Spieler." });
    case "sumReplace":
      return mTxt(lang, { fr: `Agent Libre signé (${formatMoney(0, lang)} buyout) : ${v?.name} remplace ${v?.dep} (prime ${v?.bonusTxt}, contrat 24m)`, en: `Free Agent signed (${formatMoney(0, lang)} buyout): ${v?.name} replaces ${v?.dep} (bonus ${v?.bonusTxt}, 24m)`, es: `Agente Libre fichado (${formatMoney(0, lang)}): ${v?.name} reemplaza a ${v?.dep} (prima ${v?.bonusTxt}, 24m)`, pt: `Agente Livre assinado (${formatMoney(0, lang)}): ${v?.name} substitui ${v?.dep} (luvas ${v?.bonusTxt}, 24m)`, ru: `Свободный агент (${formatMoney(0, lang)}): ${v?.name} вместо ${v?.dep} (бонус ${v?.bonusTxt}, 24м)`, de: `Free Agent (${formatMoney(0, lang)}): ${v?.name} ersetzt ${v?.dep} (Bonus ${v?.bonusTxt}, 24M)` });
    case "sumJoin":
      return mTxt(lang, { fr: `Agent Libre signé (${formatMoney(0, lang)} buyout) : ${v?.name} rejoint ${v?.team} (prime ${v?.bonusTxt}, contrat 24m)`, en: `Free Agent signed (${formatMoney(0, lang)} buyout): ${v?.name} joins ${v?.team} (bonus ${v?.bonusTxt}, 24m)`, es: `Agente Libre fichado (${formatMoney(0, lang)}): ${v?.name} se une a ${v?.team} (prima ${v?.bonusTxt}, 24m)`, pt: `Agente Livre assinado (${formatMoney(0, lang)}): ${v?.name} chega à ${v?.team} (luvas ${v?.bonusTxt}, 24m)`, ru: `Свободный агент (${formatMoney(0, lang)}): ${v?.name} в ${v?.team} (бонус ${v?.bonusTxt}, 24м)`, de: `Free Agent (${formatMoney(0, lang)}): ${v?.name} zu ${v?.team} (Bonus ${v?.bonusTxt}, 24M)` });
  }
}

export function mDramaMsg(
  lang: LangCode,
  code: "none" | "paycutOnly" | "paycutOk" | "forceOnly" | "noClub" | "forceOk" | "pickTb" | "reassure" | "trophies" | "defend",
  v?: { oldTxt?: string; newTxt?: string; from?: string; to?: string; tier?: string }
): string {
  switch (code) {
    case "none":
      return mTxt(lang, { fr: "Aucun événement de vestiaire en attente.", en: "No pending locker-room event.", es: "No hay evento pendiente.", pt: "Nenhum evento pendente.", ru: "Нет ожидающих событий в раздевалке.", de: "Kein offenes Kabinen-Ereignis." });
    case "paycutOnly":
      return mTxt(lang, { fr: "Baisse de salaire disponible uniquement sur Trade Block.", en: "Pay cut is only available on the Trade Block.", es: "Rebaja salarial solo disponible en Trade Block.", pt: "Redução salarial disponível apenas no Trade Block.", ru: "Снижение ЗП доступно только на Trade Block.", de: "Gehaltskürzung nur auf dem Trade Block verfügbar." });
    case "paycutOk":
      return mTxt(lang, { fr: `🤝 Baisse de salaire acceptée (${v?.oldTxt} → ${v?.newTxt}/m) — retiré du Trade Block !`, en: `🤝 Pay cut accepted (${v?.oldTxt} → ${v?.newTxt}/m) — removed from Trade Block!`, es: `🤝 Rebaja aceptada (${v?.oldTxt} → ${v?.newTxt}/m) — ¡fuera del Trade Block!`, pt: `🤝 Redução aceita (${v?.oldTxt} → ${v?.newTxt}/m) — fora do Trade Block!`, ru: `🤝 Снижение принято (${v?.oldTxt} → ${v?.newTxt}/м) — снят с Trade Block!`, de: `🤝 Kürzung akzeptiert (${v?.oldTxt} → ${v?.newTxt}/M) — vom Trade Block entfernt!` });
    case "forceOnly":
      return mTxt(lang, { fr: "Trade forcé disponible uniquement sur Trade Block.", en: "Forced trade is only available on the Trade Block.", es: "Trade forzado solo en Trade Block.", pt: "Troca forçada só no Trade Block.", ru: "Форс-трейд доступен только на Trade Block.", de: "Erzwungener Trade nur auf dem Trade Block." });
    case "noClub":
      return mTxt(lang, { fr: "⚠️ Aucun club disponible — mis sur le banc en attendant une offre.", en: "⚠️ No club available — benched pending an offer.", es: "⚠️ Sin club disponible — al banquillo esperando oferta.", pt: "⚠️ Nenhum clube disponível — no banco aguardando proposta.", ru: "⚠️ Клуб не найден — на скамейке до оффера.", de: "⚠️ Kein Club verfügbar — bis zum Angebot auf der Bank." });
    case "forceOk":
      return mTxt(lang, { fr: `🚨 TRADE FORCÉ : ${v?.from} t'envoie chez ${v?.to} (${v?.tier}).`, en: `🚨 FORCED TRADE: ${v?.from} sends you to ${v?.to} (${v?.tier}).`, es: `🚨 TRADE FORZADO: ${v?.from} te envía a ${v?.to} (${v?.tier}).`, pt: `🚨 TROCA FORÇADA: ${v?.from} te envia à ${v?.to} (${v?.tier}).`, ru: `🚨 ФОРС-ТРЕЙД: ${v?.from} отправляет тебя в ${v?.to} (${v?.tier}).`, de: `🚨 ZWANGSTRADE: ${v?.from} schickt dich zu ${v?.to} (${v?.tier}).` });
    case "pickTb":
      return mTxt(lang, { fr: "Choisis une baisse de salaire (-20%) ou un trade forcé.", en: "Choose a pay cut (-20%) or forced trade.", es: "Elige rebaja (-20%) o trade forzado.", pt: "Escolha redução (-20%) ou troca forçada.", ru: "Выбери снижение (-20%) или форс-трейд.", de: "Wähle Kürzung (-20%) oder Zwangstrade." });
    case "reassure":
      return mTxt(lang, { fr: "🤝 Vestiaire rassuré (+5 affinité équipe, +4 Trust).", en: "🤝 Locker room reassured (+5 team affinity, +4 Trust).", es: "🤝 Vestuario tranquilo (+5 afinidad, +4 Confianza).", pt: "🤝 Vestiário tranquilo (+5 afinidade, +4 Confiança).", ru: "🤝 Раздевалка успокоена (+5 химия, +4 доверие).", de: "🤝 Kabine beruhigt (+5 Affinität, +4 Vertrauen)." });
    case "trophies":
      return mTxt(lang, { fr: "🏆 Message ferme centré sur les titres (+6 Trust, +1 Mental, -3 affinité).", en: "🏆 Firm trophy-first message (+6 Trust, +1 Mental, -3 affinity).", es: "🏆 Mensaje firme centrado en títulos (+6 Conf., +1 Mental, -3 afinidad).", pt: "🏆 Mensagem firme focada em títulos (+6 Conf., +1 Mental, -3 afinidade).", ru: "🏆 Жёсткий настрой на титулы (+6 дов., +1 ментал, -3 отн.).", de: "🏆 Klare Titel-Ansage (+6 Vertr., +1 Mental, -3 Affinität)." });
    case "defend":
      return mTxt(lang, { fr: "🎙️ Défense assumée en interview (+800 Fans, +2 Rép, -2 Trust).", en: "🎙️ Bold interview defense (+800 Fans, +2 Rep, -2 Trust).", es: "🎙️ Defensa firme en entrevista (+800 Fans, +2 Rep, -2 Conf.).", pt: "🎙️ Defesa firme em entrevista (+800 Fãs, +2 Rep, -2 Conf.).", ru: "🎙️ Уверенная защита в интервью (+800 фанатов, +2 реп., -2 дов.).", de: "🎙️ Starke Verteidigung im Interview (+800 Fans, +2 Ruf, -2 Vertr.)." });
  }
}

export function mPropMsg(
  lang: LangCode,
  code: "none" | "decline" | "cap" | "lock" | "bad" | "ok" | "hist",
  v?: { team?: string; lock?: string; reason?: string; player?: string; cashTxt?: string }
): string {
  switch (code) {
    case "none":
      return mTxt(lang, { fr: "Aucune proposition mercato en attente.", en: "No pending mercato proposal.", es: "Sin propuesta pendiente.", pt: "Nenhuma proposta pendente.", ru: "Нет ожидающих предложений.", de: "Kein offenes Transferangebot." });
    case "decline":
      return mTxt(lang, { fr: `Proposition de ${v?.team} refusée.`, en: `Proposal from ${v?.team} declined.`, es: `Propuesta de ${v?.team} rechazada.`, pt: `Proposta da ${v?.team} recusada.`, ru: `Предложение от ${v?.team} отклонено.`, de: `Angebot von ${v?.team} abgelehnt.` });
    case "cap":
      return mTxt(lang, { fr: "Le rôle de Capitaine est requis pour contre-offrir.", en: "Captain role is required to counter.", es: "Se requiere ser Capitán para contraofertar.", pt: "É necessário ser Capitão para contrapropor.", ru: "Для контроффера нужна роль капитана.", de: "Kapitänsrolle für Gegenangebot nötig." });
    case "lock":
      return mTxt(lang, { fr: `Contre-offre bloquée : Valve Roster Lock actif (${v?.lock}).`, en: `Counter blocked: Valve Roster Lock active (${v?.lock}).`, es: `Contraoferta bloqueada: Valve Roster Lock (${v?.lock}).`, pt: `Contraproposta bloqueada: Valve Roster Lock (${v?.lock}).`, ru: `Контроффер заблокирован: Valve Roster Lock (${v?.lock}).`, de: `Gegenangebot gesperrt: Valve Roster Lock (${v?.lock}).` });
    case "bad":
      return mTxt(lang, { fr: `Contre-offre impossible : ${v?.reason}`, en: `Counter failed: ${v?.reason}`, es: `Contraoferta fallida: ${v?.reason}`, pt: `Contraproposta falhou: ${v?.reason}`, ru: `Контроффер невозможен: ${v?.reason}`, de: `Gegenangebot nicht möglich: ${v?.reason}` });
    case "hist":
      return mTxt(lang, { fr: `Contre-offre bouclée : ${v?.player} + ${v?.cashTxt} bonus cash`, en: `Counter closed: ${v?.player} + ${v?.cashTxt} cash bonus`, es: `Contraoferta cerrada: ${v?.player} + ${v?.cashTxt}`, pt: `Contraproposta fechada: ${v?.player} + ${v?.cashTxt}`, ru: `Контроффер закрыт: ${v?.player} + ${v?.cashTxt}`, de: `Gegenangebot fix: ${v?.player} + ${v?.cashTxt}` });
    case "ok":
      return mTxt(lang, { fr: `💰 Contre-offre acceptée par ${v?.team} (${v?.player} rejoint l'équipe + ${v?.cashTxt}) !`, en: `💰 Counter accepted by ${v?.team} (${v?.player} joins + ${v?.cashTxt})!`, es: `💰 ¡Contraoferta aceptada por ${v?.team} (${v?.player} + ${v?.cashTxt})!`, pt: `💰 Contraproposta aceita pela ${v?.team} (${v?.player} + ${v?.cashTxt})!`, ru: `💰 ${v?.team} принял контроффер (${v?.player} + ${v?.cashTxt})!`, de: `💰 ${v?.team} akzeptiert (${v?.player} + ${v?.cashTxt})!` });
  }
}

export function mDuoAndWarMsg(
  lang: LangCode,
  code: "noDuo" | "lowAff" | "duoOn" | "duoOk" | "needPact" | "packLock" | "noTeam" | "packOk" | "packPost" | "noWar" | "walk" | "overpay" | "match",
  v?: { aff?: number; team?: string; name?: string; rival?: string; target?: string; cashTxt?: string; inner?: string }
): string {
  switch (code) {
    case "noDuo":
      return mTxt(lang, { fr: "Choisis d'abord un Duo dans RelationsTab.", en: "Pick a Duo in Relations first.", es: "Elige un Dúo en Relaciones.", pt: "Escolha um Duo em Relações.", ru: "Сначала выбери дуэт во вкладке Отношения.", de: "Wähle zuerst ein Duo unter Beziehungen." });
    case "lowAff":
      return mTxt(lang, { fr: `70+ affinité requise avec ton Duo (actuel : ${v?.aff}).`, en: `70+ affinity required with your Duo (current: ${v?.aff}).`, es: `70+ afinidad requerida con tu Dúo (${v?.aff}).`, pt: `70+ afinidade necessária com seu Duo (${v?.aff}).`, ru: `Нужно 70+ отношений с дуэтом (${v?.aff}).`, de: `70+ Affinität mit Duo nötig (${v?.aff}).` });
    case "duoOn":
      return mTxt(lang, { fr: "Pacte de Carrière déjà actif !", en: "Career Pact already active!", es: "¡Pacto ya activo!", pt: "Pacto já ativo!", ru: "Пакт уже активен!", de: "Karrierepakt bereits aktiv!" });
    case "duoOk":
      return mTxt(lang, { fr: "🤝 Pacte de Carrière Duo activé (+3% synergie MatchRoom & transfert groupé) !", en: "🤝 Duo Career Pact active (+3% MatchRoom synergy & package transfer)!", es: "🤝 Pacto Dúo activo (+3% sinergia MatchRoom y traspaso conjunto)!", pt: "🤝 Pacto Duo ativo (+3% sinergia MatchRoom e troca conjunta)!", ru: "🤝 Пакт дуэта активен (+3% синергия и совместный трансфер)!", de: "🤝 Duo-Pakt aktiv (+3% MatchRoom-Synergie & Pakettransfer)!" });
    case "needPact":
      return mTxt(lang, { fr: "Active d'abord le Pacte de Carrière Duo.", en: "Activate the Duo Career Pact first.", es: "Activa primero el Pacto Dúo.", pt: "Ative primeiro o Pacto Duo.", ru: "Сначала активируй пакт дуэта.", de: "Aktiviere zuerst den Duo-Karrierepakt." });
    case "packLock":
      return mTxt(lang, { fr: "Transfert groupé bloqué : Roster Lock actif.", en: "Package transfer blocked: Roster Lock active.", es: "Traspaso conjunto bloqueado: Roster Lock.", pt: "Troca conjunta bloqueada: Roster Lock.", ru: "Совместный трансфер закрыт: Roster Lock.", de: "Pakettransfer gesperrt: Roster Lock aktiv." });
    case "noTeam":
      return mTxt(lang, { fr: "Équipe T1/T2 introuvable pour cette ère.", en: "T1/T2 team not found for this era.", es: "Equipo T1/T2 no encontrado.", pt: "Time T1/T2 não encontrado.", ru: "Команда T1/T2 не найдена.", de: "T1/T2-Team für diese Ära nicht gefunden." });
    case "packPost":
      return mTxt(lang, { fr: `🤝 RUMOR : ${v?.name} demande un transfert groupé avec son Duo vers ${v?.team} !`, en: `🤝 RUMOR: ${v?.name} requests a package move with their Duo to ${v?.team}!`, es: `🤝 RUMOR: ¡${v?.name} pide ir junto a su Dúo a ${v?.team}!`, pt: `🤝 RUMOR: ${v?.name} pede troca em dupla para ${v?.team}!`, ru: `🤝 СЛУХ: ${v?.name} просит совместный переход с дуэтом в ${v?.team}!`, de: `🤝 GERÜCHT: ${v?.name} fordert Pakettransfer mit Duo zu ${v?.team}!` });
    case "packOk":
      return mTxt(lang, { fr: `🤝 Demande de transfert groupé envoyée à ${v?.team} !`, en: `🤝 Package transfer request sent to ${v?.team}!`, es: `🤝 ¡Solicitud enviada a ${v?.team}!`, pt: `🤝 Pedido enviado à ${v?.team}!`, ru: `🤝 Запрос отправлен в ${v?.team}!`, de: `🤝 Anfrage an ${v?.team} gesendet!` });
    case "noWar":
      return mTxt(lang, { fr: "Aucune enchère en cours.", en: "No active bidding war.", es: "Sin puja activa.", pt: "Sem leilão ativo.", ru: "Нет активных торгов.", de: "Kein aktives Bietgefecht." });
    case "walk":
      return mTxt(lang, { fr: `🤝 Tu laisses ${v?.rival} filer avec ${v?.target} (budget préservé).`, en: `🤝 You let ${v?.rival} take ${v?.target} (budget preserved).`, es: `🤝 Dejas que ${v?.rival} fiche a ${v?.target}.`, pt: `🤝 Você deixa ${v?.rival} levar ${v?.target}.`, ru: `🤝 Ты уступаешь ${v?.target} клубу ${v?.rival}.`, de: `🤝 Du lässt ${v?.rival} ${v?.target} holen (Budget gespart).` });
    case "overpay":
      return mTxt(lang, { fr: `🔥 Surenchère gagnée face à ${v?.rival} (${v?.cashTxt}, -5 Trust vestiaire) ! ${v?.inner}`, en: `🔥 Outbid won vs ${v?.rival} (${v?.cashTxt}, -5 Trust)! ${v?.inner}`, es: `🔥 ¡Puja ganada a ${v?.rival} (${v?.cashTxt}, -5 Conf.)! ${v?.inner}`, pt: `🔥 Leilão vencido vs ${v?.rival} (${v?.cashTxt}, -5 Conf.)! ${v?.inner}`, ru: `🔥 Победа в торгах против ${v?.rival} (${v?.cashTxt}, -5 дов.)! ${v?.inner}`, de: `🔥 Überboten gegen ${v?.rival} (${v?.cashTxt}, -5 Vertr.)! ${v?.inner}` });
    case "match":
      return mTxt(lang, { fr: `⚔️ Enchère matchée face à ${v?.rival} ! ${v?.inner}`, en: `⚔️ Bid matched vs ${v?.rival}! ${v?.inner}`, es: `⚔️ ¡Oferta igualada ante ${v?.rival}! ${v?.inner}`, pt: `⚔️ Lance coberto vs ${v?.rival}! ${v?.inner}`, ru: `⚔️ Ставка повторена против ${v?.rival}! ${v?.inner}`, de: `⚔️ Angebot gegen ${v?.rival} gematcht! ${v?.inner}` });
  }
}
