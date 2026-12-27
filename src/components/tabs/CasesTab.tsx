import { useEffect, useRef, useState } from "react";
import type { LangCode } from "../../i18n";
import { pickLang, tr } from "../../i18n/uiText";
import { getActiveMapPoolForDate } from "../../data/mapPoolsByEra";
import { CASES, type CaseDef } from "../../data/extraData";
import { formatMoney, rand } from "../../engine/utils";
import { equipLoadoutSkin, rollSkinMetadata } from "../../engine/skinsEngine";
import { applyStickerToSkin, openTeamStickerCapsule } from "../../engine/mentorsAndCraftEngine";
import { getSkinMarketSellPrice } from "../../engine/marketAndDeskEngine";
import { computeSkinPortfolioValue } from "../../engine/charityAndPortfolioEngine";
import { GENUINE_PIN_DEFS, openGenuinePinCapsule } from "../../engine/standInDerbyPinsEngine";
import { openPlayoffSouvenirDrop } from "../../engine/signatureAndAwardsEngine";
import type { PlayerState } from "../../types/game";

interface Props {
  state: PlayerState;
  onUpdate: (next: PlayerState, log?: string) => void;
  notify: (msg: string) => void;
  lang?: LangCode;
}

type Rarity = "blue" | "purple" | "red" | "gold";
type CaseMode = "official" | "hellcase" | "souvenir";

interface SkinPool {
  blue: string[];
  purple: string[];
  red: string[];
  gold: string[];
}

interface RichCaseDef extends CaseDef {
  minYear?: number;
  drops: SkinPool;
}

const OFFICIAL_CASES: RichCaseDef[] = [
  {
    id: "recoil",
    name: "Recoil Case + Key",
    minYear: 2022,
    price: 2.9,
    mode: "official",
    goldChance: 0.26,
    redChance: 0.64,
    purpleChance: 3.2,
    goldValue: [180, 900],
    redValue: [22, 95],
    purpleValue: [4, 16],
    blueValue: [0.15, 1.4],
    drops: {
      blue: ["Glock-18 | Winterized", "FAMAS | Meow 36", "Galil AR | Destroyer", "M4A4 | Poly Mag"],
      purple: ["P250 | Visions", "Dual Berettas | Flora Carnivora", "SG 553 | Dragon Tech", "R8 Revolver | Crazy 8"],
      red: ["USP-S | Printstream", "AWP | Chromatic Aberration"],
      gold: ["★ Broken Fang Gloves | Jade", "★ Sport Gloves | Nocts", "★ Driver Gloves | Snow Leopard"]
    }
  },
  {
    id: "kilowatt",
    name: "Kilowatt Case + Key",
    minYear: 2024,
    price: 3.3,
    mode: "official",
    goldChance: 0.26,
    redChance: 0.64,
    purpleChance: 3.2,
    goldValue: [220, 1200],
    redValue: [30, 120],
    purpleValue: [5, 18],
    blueValue: [0.2, 1.6],
    drops: {
      blue: ["Dual Berettas | Hideout", "MAC-10 | Light Box", "SSG 08 | Dezastre", "Tec-9 | Slag"],
      purple: ["Glock-18 | Block-18", "M4A4 | Etch Lord", "Zeus x27 | Olympus", "USP-S | Jawbreaker"],
      red: ["AK-47 | Inheritance", "AWP | Chrome Cannon"],
      gold: ["★ Kukri Knife | Fade", "★ Kukri Knife | Crimson Web", "★ Kukri Knife | Slaughter"]
    }
  },
  {
    id: "fracture",
    name: "Fracture Case + Key",
    minYear: 2020,
    price: 3.1,
    mode: "official",
    goldChance: 0.26,
    redChance: 0.64,
    purpleChance: 3.2,
    goldValue: [190, 950],
    redValue: [24, 110],
    purpleValue: [4, 15],
    blueValue: [0.18, 1.3],
    drops: {
      blue: ["Negev | Ultralight", "P2000 | Gnarled", "P250 | Cassette", "PP-Bizon | Runic"],
      purple: ["MAG-7 | Monster Call", "MAC-10 | Allure", "M4A4 | Tooth Fairy", "Glock-18 | Vogue"],
      red: ["Desert Eagle | Printstream", "AK-47 | Legion of Anubis"],
      gold: ["★ Skeleton Knife | Fade", "★ Nomad Knife | Case Hardened", "★ Survival Knife | Crimson Web"]
    }
  },
  {
    id: "revolution",
    name: "Revolution Case + Key",
    minYear: 2023,
    price: 3.2,
    mode: "official",
    goldChance: 0.26,
    redChance: 0.64,
    purpleChance: 3.2,
    goldValue: [210, 1150],
    redValue: [28, 125],
    purpleValue: [4.5, 17],
    blueValue: [0.2, 1.5],
    drops: {
      blue: ["MAG-7 | Insomnia", "MP5-SD | Liquidation", "SCAR-20 | Fragments", "Tec-9 | Rebel"],
      purple: ["Glock-18 | Umbral Rabbit", "M4A1-S | Emphorosaur-S", "AWP | Duality", "P2000 | Wicked Sick"],
      red: ["M4A4 | Temukau", "AK-47 | Head Shot"],
      gold: ["★ Sport Gloves | Vice", "★ Driver Gloves | King Snake", "★ Specialist Gloves | Marble Fade"]
    }
  },
  {
    id: "dreams_nightmares",
    name: "Dreams & Nightmares + Key",
    minYear: 2022,
    price: 3.5,
    mode: "official",
    goldChance: 0.26,
    redChance: 0.64,
    purpleChance: 3.2,
    goldValue: [320, 2600],
    redValue: [25, 130],
    purpleValue: [5, 20],
    blueValue: [0.22, 1.8],
    drops: {
      blue: ["Five-SeveN | Scrawl", "MAC-10 | Ensnared", "MAG-7 | Foresight", "SCAR-20 | Poultrygeist"],
      purple: ["PP-Bizon | Space Cat", "USP-S | Ticket to Hell", "Dual Berettas | Melondrama", "FAMAS | Rapid Eye Movement"],
      red: ["AK-47 | Nightwish", "MP9 | Starlight Protector"],
      gold: ["★ Butterfly | Emerald", "★ Butterfly Knife | Gamma Doppler", "★ Shadow Daggers | Lore"]
    }
  },
  {
    id: "chroma2",
    name: "Chroma 2 Case + Key",
    minYear: 2015,
    price: 5.2,
    mode: "official",
    goldChance: 0.26,
    redChance: 0.64,
    purpleChance: 3.2,
    goldValue: [350, 2200],
    redValue: [35, 180],
    purpleValue: [7, 28],
    blueValue: [0.4, 2.6],
    drops: {
      blue: ["AK-47 | Elite Build", "MP7 | Armor Core", "Desert Eagle | Bronze Deco", "Negev | Man-o'-war"],
      purple: ["AWP | Worm God", "MAG-7 | Heat", "Five-SeveN | Monkey Business", "FAMAS | Djinn"],
      red: ["M4A1-S | Hyper Beast", "MAC-10 | Neon Rider"],
      gold: ["★ Karambit | Doppler", "★ M9 Bayonet | Tiger Tooth", "★ Bayonet | Marble Fade"]
    }
  },
  {
    id: "operation_bravo",
    name: "Operation Bravo Case + Key",
    minYear: 2013,
    price: 45,
    mode: "official",
    goldChance: 0.26,
    redChance: 0.64,
    purpleChance: 3.2,
    goldValue: [420, 2400],
    redValue: [140, 720],
    purpleValue: [22, 85],
    blueValue: [4, 18],
    drops: {
      blue: ["SG 553 | Wave Spray", "Dual Berettas | Black Limba", "Nova | Tempest", "UMP-45 | Bone Pile"],
      purple: ["USP-S | Overgrowth", "M4A4 | Zirka", "P90 | Emerald Dragon", "AWP | Graphite"],
      red: ["AK-47 | Fire Serpent", "Desert Eagle | Golden Koi"],
      gold: ["★ Karambit | Fade", "★ M9 Bayonet | Crimson Web", "★ Bayonet | Slaughter"]
    }
  },
  {
    id: "csgo_weapon_case",
    name: "CS:GO Weapon Case + Key",
    minYear: 2013,
    price: 95,
    mode: "official",
    goldChance: 0.26,
    redChance: 0.64,
    purpleChance: 3.2,
    goldValue: [550, 3800],
    redValue: [220, 1450],
    purpleValue: [40, 165],
    blueValue: [9, 38],
    drops: {
      blue: ["MP7 | Skulls", "AUG | Wings", "SG 553 | Ultraviolet"],
      purple: ["Glock-18 | Dragon Tattoo", "M4A1-S | Dark Water", "USP-S | Dark Water"],
      red: ["AWP | Lightning Strike", "AK-47 | Case Hardened"],
      gold: ["★ Karambit | Case Hardened", "★ M9 Bayonet | Fade", "★ Bayonet | Fade"]
    }
  }
];

const HIGH_ROLLER_CASE: RichCaseDef = {
  id: "hc_high_roller",
  name: "Hellcase High-Roller",
  price: 200,
  mode: "hellcase",
  goldChance: 2.2,
  redChance: 10.5,
  purpleChance: 28,
  goldValue: [650, 3800],
  redValue: [180, 680],
  purpleValue: [55, 165],
  blueValue: [14, 52],
  drops: {
    blue: ["M4A1-S | Mecha Industries", "USP-S | Kill Confirmed", "Desert Eagle | Blaze"],
    purple: ["AK-47 | Vulcan", "AWP | Asiimov", "M4A4 | The Emperor"],
    red: ["AK-47 | Inheritance", "USP-S | Printstream", "M4A1-S | Blue Phosphor"],
    gold: ["★ Butterfly | Emerald", "★ Karambit | Doppler", "★ Sport Gloves | Vice"]
  }
};

const HELLCASE_DEFAULT_DROPS: SkinPool = {
  blue: ["AK-47 | Slate", "AWP | Atheris", "M4A4 | Spider Lily", "USP-S | Cortex"],
  purple: ["AWP | Asiimov", "AK-47 | Redline", "M4A1-S | Printstream", "Desert Eagle | Code Red"],
  red: ["AK-47 | Inheritance", "USP-S | Printstream", "M4A4 | Temukau", "AWP | Chrome Cannon"],
  gold: ["★ Butterfly | Emerald", "★ Karambit | Doppler", "★ M9 Bayonet | Lore", "★ Sport Gloves | Vice"]
};

const ALL_HELLCASE_BOXES: RichCaseDef[] = [
  ...CASES.filter((c) => c.mode === "hellcase").map((c) => ({
    ...c,
    drops: HELLCASE_DEFAULT_DROPS
  })),
  HIGH_ROLLER_CASE
];

interface SouvenirPackageDef {
  id: string;
  name: string;
  price: number;
  minYear: number;
  desc: string;
}

interface SouvenirDrop {
  name: string;
  rarity: Rarity;
  chance: number;
  minYear: number;
  value: [number, number];
}

const SOUVENIR_PACKAGES: SouvenirPackageDef[] = [
  { id: "souv_cobble", name: "Cobblestone Souvenir Package", price: 14, minYear: 2014, desc: "Contient Dragon Lore (0.05%)" },
  { id: "souv_mirage", name: "Mirage Souvenir Package", price: 8, minYear: 2021, desc: "Contient Desert Hydra & Panthera Onca" },
  { id: "souv_dust2", name: "Dust II Souvenir Package", price: 10, minYear: 2021, desc: "Contient Gold Arabesque & Control Panel" }
];

const SOUVENIR_DROPS: SouvenirDrop[] = [
  { name: "AWP | Dragon Lore (Souvenir)", rarity: "gold", chance: 0.05, minYear: 2014, value: [8500, 14500] },
  { name: "AK-47 | Gold Arabesque (Souvenir)", rarity: "gold", chance: 0.2, minYear: 2021, value: [1800, 4200] },
  { name: "AWP | Desert Hydra (Souvenir)", rarity: "red", chance: 0.65, minYear: 2021, value: [950, 2400] },
  { name: "AK-47 | Panthera Onca (Souvenir)", rarity: "red", chance: 1.6, minYear: 2020, value: [220, 650] },
  { name: "M4A1-S | Control Panel (Souvenir)", rarity: "purple", chance: 9.5, minYear: 2018, value: [18, 65] },
  { name: "P250 | Sand Dune (Souvenir)", rarity: "blue", chance: 88, minYear: 2013, value: [0.05, 0.45] }
];

const TRADE_UP_ORDER: Array<Exclude<Rarity, "gold">> = ["blue", "purple", "red"];
const NEXT_RARITY: Record<Exclude<Rarity, "gold">, Rarity> = {
  blue: "purple",
  purple: "red",
  red: "gold"
};

const TRADE_UP_POOL: Record<Rarity, { items: Array<{ name: string; minYear: number }>; value: [number, number] }> = {
  blue: { items: [{ name: "Skin Mil-Spec", minYear: 2013 }], value: [0.2, 1.5] },
  purple: {
    items: [
      { name: "AK-47 | Redline", minYear: 2014 },
      { name: "Glock-18 | Dragon Tattoo", minYear: 2013 },
      { name: "AK-47 | Slate", minYear: 2021 },
      { name: "AWP | Atheris", minYear: 2019 }
    ],
    value: [6, 24]
  },
  red: {
    items: [
      { name: "AK-47 | Fire Serpent", minYear: 2013 },
      { name: "AWP | Asiimov", minYear: 2014 },
      { name: "Desert Eagle | Code Red", minYear: 2018 },
      { name: "AK-47 | Inheritance", minYear: 2024 }
    ],
    value: [38, 165]
  },
  gold: {
    items: [
      { name: "★ Karambit | Fade", minYear: 2013 },
      { name: "★ M9 Bayonet | Crimson Web", minYear: 2013 },
      { name: "★ Karambit | Doppler", minYear: 2015 },
      { name: "★ Butterfly Knife | Fade", minYear: 2014 }
    ],
    value: [290, 1400]
  }
};

function rollFloat(min: number, max: number): number {
  return Math.round((min + Math.random() * (max - min)) * 100) / 100;
}

const PLAYOFF_SOUVENIR_MAPS_FALLBACK = ["Ancient", "Anubis", "Cache", "Dust2", "Inferno", "Mirage", "Nuke"] as const;

export function CasesTab({ state, onUpdate, notify, lang = "fr" }: Props) {
  const [mode, setMode] = useState<CaseMode>("official");
  const [invRarity, setInvRarity] = useState<"all" | Rarity>("all");
  const [invSort, setInvSort] = useState<"recent" | "value">("recent");
  const [stickerTargetId, setStickerTargetId] = useState<string>("");
  const [confirmSellId, setConfirmSellId] = useState<string | null>(null);
  const [confirmTradeUp, setConfirmTradeUp] = useState(false);
  const confirmArmedAtRef = useRef<number>(0);

  const ruGenRarity = (r: Rarity) =>
    r === "gold" ? "золотых" : r === "red" ? "красных" : r === "purple" ? "фиолетовых" : "синих";

  const rarityLabel = (r: string) =>
    r === "all"
      ? pickLang(lang, { fr: "Tous", en: "All", es: "Todos", pt: "Todos", ru: "Все", de: "Alle" })
      : r === "gold"
        ? pickLang(lang, { fr: "Or", en: "Gold", es: "Oro", pt: "Ouro", ru: "Золото", de: "Gold" })
        : r === "red"
          ? pickLang(lang, { fr: "Rouge", en: "Red", es: "Rojo", pt: "Vermelho", ru: "Красное", de: "Rot" })
          : r === "purple"
            ? pickLang(lang, { fr: "Violet", en: "Purple", es: "Morado", pt: "Roxo", ru: "Фиолет.", de: "Lila" })
            : r === "blue"
              ? pickLang(lang, { fr: "Bleu", en: "Blue", es: "Azul", pt: "Azul", ru: "Синее", de: "Blau" })
              : r.toUpperCase();

  const openCase = (c: RichCaseDef) => {
    if (state.money < c.price) { notify(pickLang(lang, { fr: "Solde insuffisant !", en: "Insufficient funds!", es: "¡Saldo insuficiente!", pt: "Saldo insuficiente!", ru: "Недостаточно средств!", de: "Nicht genug Geld!" })); return; }
    const roll = Math.random() * 100;
    let rarity: Rarity = "blue";
    let value = c.blueValue[0] + Math.random() * (c.blueValue[1] - c.blueValue[0]);
    if (roll < c.goldChance) {
      rarity = "gold";
      value = rand(c.goldValue[0], c.goldValue[1]);
    } else if (roll < c.goldChance + c.redChance) {
      rarity = "red";
      value = rand(c.redValue[0], c.redValue[1]);
    } else if (roll < c.goldChance + c.redChance + c.purpleChance) {
      rarity = "purple";
      value = rand(c.purpleValue[0], c.purpleValue[1]);
    }
    const pool = c.drops[rarity];
    const pickedName = pool[rand(0, pool.length - 1)] ?? "Mystery Skin";
    const rounded = Math.round(value * 100) / 100;
    const meta = rollSkinMetadata(rounded, true);
    const item = {
      id: `sk_${Date.now()}_${rand(1, 999)}`,
      name: `${meta.statTrak ? "StatTrak™ " : ""}${pickedName}`,
      rarity,
      value: meta.finalValue,
      float: meta.float,
      wear: meta.wear,
      statTrak: meta.statTrak,
      kills: 0
    };
    onUpdate({
      ...state,
      money: Math.round((state.money - c.price) * 100) / 100,
      skins: [item, ...state.skins]
    }, `🎁 ${c.name} → ${item.name} (${formatMoney(item.value, lang)})`);
    notify(`${item.name} (${formatMoney(item.value, lang)}) !`);
  };

  const openSouvenir = (pkg: SouvenirPackageDef) => {
    if (state.money < pkg.price) { notify(pickLang(lang, { fr: "Solde insuffisant !", en: "Insufficient funds!", es: "¡Saldo insuficiente!", pt: "Saldo insuficiente!", ru: "Недостаточно средств!", de: "Nicht genug Geld!" })); return; }
    const eraDrops = SOUVENIR_DROPS.filter((d) => state.year >= d.minYear);
    const totalWeight = eraDrops.reduce((acc, d) => acc + d.chance, 0);
    const roll = Math.random() * totalWeight;
    let acc = 0;
    let picked = eraDrops[eraDrops.length - 1] ?? SOUVENIR_DROPS[SOUVENIR_DROPS.length - 1]!;
    for (const drop of eraDrops) {
      acc += drop.chance;
      if (roll < acc) {
        picked = drop;
        break;
      }
    }
    const value = rollFloat(picked.value[0], picked.value[1]);
    const item = {
      id: `sk_${Date.now()}_${rand(1, 999)}`,
      name: picked.name,
      rarity: picked.rarity,
      value
    };
    onUpdate({
      ...state,
      money: Math.round((state.money - pkg.price) * 100) / 100,
      skins: [item, ...state.skins]
    }, `🏆 ${pkg.name} → ${item.name} (${formatMoney(item.value, lang)})`);
    notify(`${item.name} (${formatMoney(item.value, lang)}) !`);
  };

  const getTradeUpCandidate = (): Exclude<Rarity, "gold"> | null => {
    for (const r of TRADE_UP_ORDER) {
      if (state.skins.filter((s) => s.rarity === r).length >= 10) return r;
    }
    return null;
  };

  const tradeUpRarity = getTradeUpCandidate();
  const equippedIds = new Set(Object.values(state.equippedLoadout ?? {}).filter(Boolean));
  const tradeUpCandidates = tradeUpRarity
    ? state.skins
        .filter((s) => s.rarity === tradeUpRarity)
        .sort((a, b) => Number(equippedIds.has(a.id)) - Number(equippedIds.has(b.id)) || a.value - b.value)
        .slice(0, 10)
    : [];
  const tradeUpConsumesEquipped = tradeUpCandidates.some((s) => equippedIds.has(s.id));

  useEffect(() => { setConfirmTradeUp(false); }, [tradeUpRarity, invRarity, mode]);
  useEffect(() => { setConfirmSellId(null); }, [invRarity, mode, state.skins.length]);
  useEffect(() => {
    if (!confirmTradeUp && !confirmSellId) return;
    const timer = window.setTimeout(() => {
      setConfirmTradeUp(false);
      setConfirmSellId(null);
    }, 4000);
    return () => window.clearTimeout(timer);
  }, [confirmTradeUp, confirmSellId]);

  const doTradeUp = () => {
    if (!tradeUpRarity) {
      notify(pickLang(lang, { fr: "Il faut 10 skins de la même rareté (blue, purple ou red) !", en: "You need 10 skins of the same rarity (blue, purple or red)!", es: "¡Necesitas 10 skins de la misma rareza (blue, purple o red)!", pt: "Você precisa de 10 skins da mesma raridade (blue, purple ou red)!", ru: "Нужно 10 скинов одной редкости (blue, purple или red)!", de: "Du brauchst 10 Skins derselben Seltenheit (blue, purple oder red)!" }));
      return;
    }
    const consumedSkins = tradeUpCandidates;
    const consumedIds = new Set(consumedSkins.map((s) => s.id));
    const inputTotal = consumedSkins.reduce((acc, s) => acc + s.value, 0);
    const upgradedRarity = NEXT_RARITY[tradeUpRarity];
    const pool = TRADE_UP_POOL[upgradedRarity];
    const eraItems = pool.items.filter((it) => state.year >= it.minYear);
    const chosenList = eraItems.length > 0 ? eraItems : pool.items.filter((it) => it.minYear === 2013);
    const name = chosenList[rand(0, chosenList.length - 1)]?.name ?? "Trade-Up Skin";
    const rolled = rollFloat(pool.value[0], pool.value[1]);
    // Anti-exploit EV cap: output value strictly <= 85% of input sum (never positive EV)
    const value = Math.round(Math.min(rolled, inputTotal * 0.85) * 100) / 100;
    const item = {
      id: `sk_${Date.now()}_${rand(1, 999)}`,
      name,
      rarity: upgradedRarity,
      value
    };
    const nextLoadout = state.equippedLoadout
      ? {
          knifeId: state.equippedLoadout.knifeId && consumedIds.has(state.equippedLoadout.knifeId) ? undefined : state.equippedLoadout.knifeId,
          glovesId: state.equippedLoadout.glovesId && consumedIds.has(state.equippedLoadout.glovesId) ? undefined : state.equippedLoadout.glovesId,
          rifleId: state.equippedLoadout.rifleId && consumedIds.has(state.equippedLoadout.rifleId) ? undefined : state.equippedLoadout.rifleId,
          awpId: state.equippedLoadout.awpId && consumedIds.has(state.equippedLoadout.awpId) ? undefined : state.equippedLoadout.awpId
        }
      : undefined;
    const nextSkins = [item, ...state.skins.filter((s) => !consumedIds.has(s.id))];
    if (invRarity !== "all" && !nextSkins.some((sk) => sk.rarity === invRarity)) setInvRarity("all");
    if (stickerTargetId && consumedIds.has(stickerTargetId)) setStickerTargetId("");
    setConfirmTradeUp(false);
    onUpdate({
      ...state,
      skins: nextSkins,
      equippedLoadout: nextLoadout
    }, `🔁 Trade-Up (10 ${tradeUpRarity} → ${upgradedRarity}) : ${item.name} (${formatMoney(item.value, lang)})`);
    notify(pickLang(lang, { fr: `Trade-Up réussi : ${item.name} (${upgradedRarity.toUpperCase()}) !`, en: `Trade-Up done: ${item.name} (${upgradedRarity.toUpperCase()})!`, es: `¡Trade-Up completado: ${item.name} (${upgradedRarity.toUpperCase()})!`, pt: `Trade-Up concluído: ${item.name} (${upgradedRarity.toUpperCase()})!`, ru: `Контракт выполнен: ${item.name} (${upgradedRarity.toUpperCase()})!`, de: `Trade-Up fertig: ${item.name} (${upgradedRarity.toUpperCase()})!` }));
  };

  const sellSkin = (id: string) => {
    const s = state.skins.find((x) => x.id === id);
    if (!s) return;
    const sellPrice = getSkinMarketSellPrice(s.value, state.skinMarketIndex ?? 1.0);
    const nextLoadout = state.equippedLoadout
      ? {
          knifeId: state.equippedLoadout.knifeId === id ? undefined : state.equippedLoadout.knifeId,
          glovesId: state.equippedLoadout.glovesId === id ? undefined : state.equippedLoadout.glovesId,
          rifleId: state.equippedLoadout.rifleId === id ? undefined : state.equippedLoadout.rifleId,
          awpId: state.equippedLoadout.awpId === id ? undefined : state.equippedLoadout.awpId
        }
      : undefined;
    const nextSkins = state.skins.filter((x) => x.id !== id);
    if (invRarity !== "all" && !nextSkins.some((sk) => sk.rarity === invRarity)) setInvRarity("all");
    if (stickerTargetId === id) setStickerTargetId("");
    setConfirmSellId(null);
    onUpdate({
      ...state,
      money: Math.round((state.money + sellPrice) * 100) / 100,
      totalEarned: Math.round((state.totalEarned + sellPrice) * 100) / 100,
      skins: nextSkins,
      equippedLoadout: nextLoadout
    });
  };

  const totalInv = state.skins.reduce((acc, s) => acc + s.value, 0);
  const ownedPinIds = new Set((state.genuinePins ?? []).map((p) => p.id));
  const souvenirTokens = state.souvenirTokens ?? 0;
  const playerAutographs = state.playerAutographs ?? [];

  return (
    <div className="card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, flexWrap: "wrap", gap: 8 }}>
        <div>
          <h2 style={{ margin: 0 }}>{tr(lang, "Caisses & Skins")}</h2>
          {(() => {
            const pf = computeSkinPortfolioValue(state);
            return (
              <div className="muted" style={{ fontSize: 11.5 }}>
                Portfolio : <strong>{formatMoney(pf.totalValue, lang)}</strong> ({pf.count} skins, {pf.goldCount} Gold)
              </div>
            );
          })()}
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <button className={`btn btn-sm ${mode === "official" ? "btn-primary" : ""}`} onClick={() => setMode("official")}>CS:GO / CS2</button>
          <button className={`btn btn-sm ${mode === "hellcase" ? "btn-primary" : ""}`} onClick={() => setMode("hellcase")}>Hellcase</button>
          <button className={`btn btn-sm ${mode === "souvenir" ? "btn-primary" : ""}`} onClick={() => setMode("souvenir")}>Souvenir</button>
        </div>
      </div>

      {mode === "souvenir" ? (
        <div style={{ marginBottom: 14 }}>
          <div className="grid-auto" style={{ marginBottom: 10 }}>
            {SOUVENIR_PACKAGES.filter((pkg) => state.year >= pkg.minYear).length === 0 ? (
              <div className="muted">{pickLang(lang, { fr: `Aucun Souvenir Package disponible en ${state.year} (disponibles dès 2014).`, en: `No Souvenir Package available in ${state.year} (from 2014+).`, es: `No hay Souvenir Packages en ${state.year} (desde 2014).`, pt: `Sem Souvenir Packages em ${state.year} (desde 2014).`, ru: `Нет сувенирных наборов в ${state.year} (с 2014).`, de: `Keine Souvenir-Pakete in ${state.year} (ab 2014).` })}</div>
            ) : SOUVENIR_PACKAGES.filter((pkg) => state.year >= pkg.minYear).map((pkg) => (
              <div key={pkg.id} className="schedule-box">
                <strong>{pkg.name}</strong>
                <div className="muted">{pkg.desc}</div>
                <button className="btn btn-primary btn-sm" style={{ marginTop: 8 }} disabled={state.money < pkg.price} onClick={() => openSouvenir(pkg)}>
                  {tr(lang, "Ouvrir")} ({formatMoney(pkg.price, lang)})
                </button>
              </div>
            ))}
          </div>
          <div className="row" style={{ flexWrap: "wrap", gap: 6 }}>
            <span className="muted">{pickLang(lang, { fr: "Table Souvenir :", en: "Souvenir Pool:", es: "Tabla Souvenir:", pt: "Tabela Souvenir:", ru: "Дроп Souvenir:", de: "Souvenir-Pool:" })}</span>
            <span className="muted">
              P250 Sand Dune (88%) • Control Panel (9.5%) • Panthera Onca (1.6%) • Desert Hydra (0.65%) • Gold Arabesque (0.2%) • Dragon Lore 0.05%
            </span>
          </div>
        </div>
      ) : (
        <div className="grid-auto" style={{ marginBottom: 14 }}>
          {(mode === "official"
            ? OFFICIAL_CASES.filter((c) => state.year >= (c.minYear ?? 2013))
            : ALL_HELLCASE_BOXES
          ).map((c) => (
            <div key={c.id} className="schedule-box">
              <strong>{c.name}</strong>
              <div className="muted">{pickLang(lang, { fr: "Or", en: "Gold", es: "Oro", pt: "Ouro", ru: "Золото", de: "Gold" })} {c.goldChance}% • {pickLang(lang, { fr: "Rouge", en: "Red", es: "Rojo", pt: "Vermelho", ru: "Красное", de: "Rot" })} {c.redChance}% • {pickLang(lang, { fr: "Violet", en: "Purple", es: "Morado", pt: "Roxo", ru: "Фиол.", de: "Lila" })} {c.purpleChance}%</div>
              <button className="btn btn-primary btn-sm" style={{ marginTop: 8 }} disabled={state.money < c.price} onClick={() => openCase(c)}>
                {tr(lang, "Ouvrir")} ({formatMoney(c.price, lang)})
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Playoffs Souvenir Packages (Jetons ou $45) */}
      <div className="schedule-box" style={{ marginBottom: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 8 }}>
          <div>
            <strong>📦 {pickLang(lang, { fr: `Playoffs Souvenir Packages (Jetons: ${souvenirTokens})`, en: `Playoffs Souvenir Packages (Tokens: ${souvenirTokens})`, es: `Playoffs Souvenir Packages (Fichas: ${souvenirTokens})`, pt: `Playoffs Souvenir Packages (Tokens: ${souvenirTokens})`, ru: `Playoffs Souvenir (Жетоны: ${souvenirTokens})`, de: `Playoffs Souvenir (Token: ${souvenirTokens})` })}</strong>
            <div className="muted" style={{ fontSize: 12 }}>
              {pickLang(lang, { fr: "Consomme 1 Jeton Souvenir (ou $45) par map Active Duty pour drop un skin Souvenir de Playoffs.", en: "Spend 1 Souvenir Token (or $45) per Active Duty map to drop a Playoff Souvenir skin.", es: "Usa 1 ficha (o $45) por mapa Active Duty.", pt: "Use 1 token (ou $45) por mapa Active Duty.", ru: "1 жетон (или $45) за карту Active Duty.", de: "1 Token (oder $45) pro Active-Duty-Map." })}
            </div>
          </div>
          <span className={`tag ${souvenirTokens > 0 ? "tag-gold" : ""}`}>
            {souvenirTokens > 0 ? `🎟️ ${souvenirTokens} ${pickLang(lang, { fr: "Jeton(s)", en: "Token(s)", es: "Ficha(s)", pt: "Token(s)", ru: "Жетон.", de: "Token" })}` : `💵 $45 / ${pickLang(lang, { fr: "ouverture", en: "open", es: "apertura", pt: "abertura", ru: "открытие", de: "Öffnung" })}`}
          </span>
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {(getActiveMapPoolForDate(state.year, state.month) ?? PLAYOFF_SOUVENIR_MAPS_FALLBACK).map((mapName) => (
            <button
              key={mapName}
              type="button"
              className={`btn btn-sm ${souvenirTokens > 0 ? "btn-primary" : ""}`}
              disabled={souvenirTokens < 1 && state.money < 45}
              onClick={() => {
                const res = openPlayoffSouvenirDrop(state, mapName, undefined, lang);
                if (!res.ok) {
                  notify(res.msg);
                  return;
                }
                onUpdate(res.next, res.msg);
                notify(res.msg);
              }}
            >
              📦 {mapName} ({souvenirTokens > 0 ? "1 Jeton" : "$45"})
            </button>
          ))}
        </div>
      </div>

      {/* Stickers Autographes Joueur */}
      <div className="schedule-box" style={{ marginBottom: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 8 }}>
          <div>
            <strong>✍️ {pickLang(lang, { fr: `Tes Stickers Autographes Joueur (${playerAutographs.length})`, en: `Your Player Autograph Stickers (${playerAutographs.length})`, es: `Tus Stickers de Autógrafo (${playerAutographs.length})`, pt: `Seus Stickers de Autógrafo (${playerAutographs.length})`, ru: `Твои автографы игрока (${playerAutographs.length})`, de: `Deine Spieler-Autogramm-Sticker (${playerAutographs.length})` })}</strong>
            <div className="muted" style={{ fontSize: 12 }}>
              {pickLang(lang, { fr: "Gravés automatiquement en atteignant les Playoffs ou le titre en Major Bracket.", en: "Automatically minted when reaching Playoffs or winning a Major Bracket.", es: "Grabados automáticamente al llegar a Playoffs o ganar un Major.", pt: "Gravados automaticamente ao chegar nos Playoffs ou vencer um Major.", ru: "Выдаются автоматически за плей-офф или победу на Major.", de: "Automatisch erstellt bei Playoffs oder Titel im Major-Bracket." })}
            </div>
          </div>
          {playerAutographs.length > 0 && (
            <span className="tag tag-gold">
              {pickLang(lang, { fr: "Valeur totale", en: "Total value", es: "Valor total", pt: "Valor total", ru: "Общая цена", de: "Gesamtwert" })}: {formatMoney(playerAutographs.reduce((acc, a) => acc + a.value, 0), lang)}
            </span>
          )}
        </div>
        {playerAutographs.length === 0 ? (
          <div className="muted" style={{ fontSize: 12 }}>
            {pickLang(lang, { fr: "Aucun autographe joueur gravé pour l'instant. Atteins les Playoffs Major dans Compétitions !", en: "No player autographs minted yet. Reach Major Playoffs in Comps!", es: "Aún no hay autógrafos. ¡Llega a Playoffs del Major en Torneos!", pt: "Nenhum autógrafo ainda. Chegue aos Playoffs do Major em Torneios!", ru: "Автографов пока нет. Выйди в плей-офф Major в турнирах!", de: "Noch keine Autogramme. Erreiche die Major-Playoffs!" })}
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 6 }}>
            {playerAutographs.map((auto) => {
              const rarityClass = auto.rarity === "Gold" ? "tag-gold" : auto.rarity === "Holo" ? "tag-ok" : "";
              return (
                <div key={auto.id} className="row" style={{ gap: 6 }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 12, fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {state.originFlag} {state.name}
                    </div>
                    <div className="muted" style={{ fontSize: 11 }}>
                      {auto.majorName} ({auto.year})
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 4, alignItems: "center", flexShrink: 0 }}>
                    <span className={`tag ${rarityClass}`} style={{ fontSize: 10 }}>
                      {auto.rarity}
                    </span>
                    <span className="tag" style={{ fontFamily: "var(--mono)", fontSize: 10.5 }}>
                      {formatMoney(auto.value, lang)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Valve Genuine Collectible Pins ($25) */}
      <div className="schedule-box" style={{ marginBottom: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 8 }}>
          <div>
            <strong>📌 Valve Genuine Collectible Pins ({formatMoney(25, lang)})</strong>
            <div className="muted" style={{ fontSize: 12 }}>
              {pickLang(lang, { fr: "Débloqués", en: "Unlocked", es: "Desbloqueados", pt: "Desbloqueados", ru: "Открыто", de: "Freigeschaltet" })}: <strong>{ownedPinIds.size}/{GENUINE_PIN_DEFS.length}</strong> • {pickLang(lang, { fr: "Doublon recyclé", en: "Duplicate recycled", es: "Duplicado reciclado", pt: "Duplicado reciclado", ru: "Дубль", de: "Duplikat" })} (+{formatMoney(12, lang)})
            </div>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            style={{ whiteSpace: "normal", textAlign: "center" }}
            disabled={state.money < 25}
            onClick={() => {
              const res = openGenuinePinCapsule(state, undefined, lang);
              if (!res.ok) {
                notify(res.msg);
                return;
              }
              onUpdate(res.next, res.msg);
              notify(res.msg);
            }}
          >
            📌 {pickLang(lang, { fr: `Ouvrir Capsule Genuine Pin (${formatMoney(25, lang)})`, en: `Open Genuine Pin Capsule (${formatMoney(25, lang)})`, es: `Abrir Cápsula Genuine Pin (${formatMoney(25, lang)})`, pt: `Abrir Cápsula Genuine Pin (${formatMoney(25, lang)})`, ru: `Открыть капсулу Genuine Pin (${formatMoney(25, lang)})`, de: `Genuine-Pin-Kapsel öffnen (${formatMoney(25, lang)})` })}
          </button>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 6 }}>
          {GENUINE_PIN_DEFS.map((pin) => {
            const unlocked = ownedPinIds.has(pin.id);
            const rarityTag = pin.rarity === "gold" ? "tag-gold" : pin.rarity === "mythic" ? "tag-ok" : "";
            return (
              <div
                key={pin.id}
                className="row"
                style={{
                  opacity: unlocked ? 1 : 0.55,
                  borderColor: unlocked ? "rgba(250, 204, 21, 0.35)" : "var(--border)",
                  gap: 6
                }}
              >
                <span style={{ fontSize: 12 }}>
                  {unlocked ? pin.icon : "🔒"} <strong>{pin.name}</strong>
                </span>
                <span className={`tag ${unlocked ? rarityTag : ""}`} style={{ fontSize: 10 }}>
                  {unlocked ? `✓ ${pin.rarity.toUpperCase()}` : pickLang(lang, { fr: "Verrouillé", en: "Locked", es: "Bloqueado", pt: "Bloqueado", ru: "Закрыто", de: "Gesperrt" })}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 8 }}>
        <strong>
          {pickLang(lang, { fr: "Inventaire", en: "Inventory", es: "Inventario", pt: "Inventário", ru: "Инвентарь", de: "Inventar" })} ({state.skins.length} skins • {formatMoney(totalInv, lang)}) • {pickLang(lang, { fr: "Marché Steam", en: "Steam Market", es: "Mercado Steam", pt: "Mercado Steam", ru: "Рынок Steam", de: "Steam-Markt" })} :{" "}
          <span className={(state.skinMarketIndex ?? 1) >= 1 ? "tag tag-ok" : "tag tag-ko"}>
            {(state.skinMarketIndex ?? 1) >= 1 ? "📈" : "📉"} {Math.round((state.skinMarketIndex ?? 1) * 100)}%
          </span>
        </strong>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <button
            className="btn btn-sm"
            style={{ whiteSpace: "normal", textAlign: "center" }}
            disabled={state.money < 2}
            onClick={() => {
              const res = openTeamStickerCapsule(state, lang);
              if (!res.ok || !res.sticker) { notify(res.reason ?? "Error"); return; }
              onUpdate(res.next, `🏷️ Capsule : ${res.sticker.team} (${res.sticker.rarity}) !`);
              notify(`${res.sticker.team} (${res.sticker.rarity}) !`);
            }}
          >
            🏷️ {pickLang(lang, { fr: "Capsule Sticker", en: "Sticker Capsule", es: "Cápsula Sticker", pt: "Cápsula Sticker", ru: "Капсула стикера", de: "Sticker-Kapsel" })} ({formatMoney(2, lang)})
          </button>
          {(state.teamStickersOwned ?? []).length > 0 && state.skins.length > 0 && (() => {
            const st = state.teamStickersOwned![0]!;
            const sk = state.skins.find((s) => s.id === stickerTargetId) ?? state.skins[0]!;
            const skShort = sk.name.length > 14 ? `${sk.name.slice(0, 13)}…` : sk.name;
            return (
              <div style={{ display: "inline-flex", gap: 4, alignItems: "center", flexWrap: "wrap", maxWidth: "100%" }}>
                <select
                  className="select"
                  aria-label={pickLang(lang, { fr: "Choisir le skin pour le sticker", en: "Choose target skin for sticker", es: "Elegir skin para sticker", pt: "Escolher skin para sticker", ru: "Выбрать скин для стикера", de: "Ziel-Skin für Sticker wählen" })}
                  value={sk.id}
                  onChange={(e) => setStickerTargetId(e.target.value)}
                  style={{ maxWidth: 185, fontSize: 16, padding: "4px 6px", borderRadius: 6, background: "var(--surface)", color: "var(--text)", border: "1px solid var(--border)" }}
                >
                  {state.skins.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({rarityLabel(s.rarity)})
                    </option>
                  ))}
                </select>
                <button
                  className="btn btn-sm"
                  style={{ whiteSpace: "normal", textAlign: "center" }}
                  title={`${st.team} (${st.rarity}) → ${sk.name}`}
                  onClick={() => {
                    const res = applyStickerToSkin(state, st.id, sk.id, lang);
                    if (!res.ok) { notify(res.reason ?? "Error"); return; }
                    const msg = `✨ Sticker ${st.team} → ${sk.name} !`;
                    onUpdate(res.next, msg);
                    notify(msg);
                  }}
                >
                  ✨ {st.team} ({st.rarity.toUpperCase()}) → {skShort}
                </button>
              </div>
            );
          })()}
          <button
            className={`btn btn-sm ${confirmTradeUp ? "btn-danger" : ""}`}
            style={{ whiteSpace: "normal", textAlign: "center" }}
            disabled={!tradeUpRarity}
            onClick={() => {
              if (!tradeUpRarity) return;
              if (!confirmTradeUp) {
                confirmArmedAtRef.current = Date.now();
                setConfirmTradeUp(true);
                return;
              }
              if (Date.now() - confirmArmedAtRef.current < 350) return;
              doTradeUp();
            }}
            onBlur={() => setConfirmTradeUp(false)}
          >
            {tradeUpRarity
              ? confirmTradeUp
                ? pickLang(lang, {
                    fr: `⚠️ Confirmer (10 ${rarityLabel(tradeUpRarity)}${tradeUpConsumesEquipped ? " + équipé" : ""}) ?`,
                    en: `⚠️ Confirm (10 ${rarityLabel(tradeUpRarity)}${tradeUpConsumesEquipped ? " + equipped" : ""})?`,
                    es: `⚠️ ¿Confirmar (10 ${rarityLabel(tradeUpRarity)}${tradeUpConsumesEquipped ? " + equipado" : ""})?`,
                    pt: `⚠️ Confirmar (10 ${rarityLabel(tradeUpRarity)}${tradeUpConsumesEquipped ? " + equipado" : ""})?`,
                    ru: `⚠️ Подтвердить (10 ${ruGenRarity(tradeUpRarity)}${tradeUpConsumesEquipped ? " + надет." : ""})?`,
                    de: `⚠️ Bestätigen (10 ${rarityLabel(tradeUpRarity)}${tradeUpConsumesEquipped ? " + ausger." : ""})?`
                  })
                : `🔁 Trade-Up (10 ${lang === "ru" ? ruGenRarity(tradeUpRarity) : rarityLabel(tradeUpRarity)} → ${rarityLabel(NEXT_RARITY[tradeUpRarity])})`
              : pickLang(lang, { fr: "🔁 Trade-Up (10 skins → rareté +1)", en: "🔁 Trade-Up (10 skins → +1 rarity)", es: "🔁 Trade-Up (10 skins → +1 rareza)", pt: "🔁 Trade-Up (10 skins → +1 raridade)", ru: "🔁 Trade-Up (10 скинов → +1 редкость)", de: "🔁 Trade-Up (10 Skins → +1 Seltenheit)" })}
          </button>
        </div>
      </div>
      {state.skins.length > 0 && (() => {
        const effectiveRarity = invRarity !== "all" && state.skins.some((s) => s.rarity === invRarity) ? invRarity : "all";
        const bestSkin = state.skins.reduce((best, s) => (s.value > best.value ? s : best), state.skins[0]!);
        const bestLabel = bestSkin.name.length > 18 ? `${bestSkin.name.slice(0, 17)}…` : bestSkin.name;
        const bestMarketVal = getSkinMarketSellPrice(bestSkin.value, state.skinMarketIndex ?? 1.0);
        return (
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
            <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
              {(["all", "gold", "red", "purple", "blue"] as const).map((r) => {
                const count = r === "all" ? state.skins.length : state.skins.filter((s) => s.rarity === r).length;
                return (
                  <button
                    key={r}
                    type="button"
                    className={`btn btn-sm ${effectiveRarity === r ? "btn-primary" : ""}`}
                    style={{ fontSize: 11, padding: "2px 8px" }}
                    onClick={() => setInvRarity(r)}
                  >
                    {rarityLabel(r)} ({count})
                  </button>
                );
              })}
            </div>
            <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
              <span className="tag tag-gold" style={{ fontSize: 11 }} title={`${bestSkin.name} (${formatMoney(bestMarketVal, lang)})`}>
                💎 {bestLabel} ({formatMoney(bestMarketVal, lang)})
              </span>
              <button
                type="button"
                className="btn btn-sm"
                style={{ fontSize: 11, padding: "2px 8px" }}
                onClick={() => setInvSort(invSort === "recent" ? "value" : "recent")}
              >
                {invSort === "recent"
                  ? pickLang(lang, { fr: "Tri : Récents", en: "Sort: Recent", es: "Orden: Recientes", pt: "Ordem: Recentes", ru: "Сорт: Новые", de: "Sort: Neu" })
                  : pickLang(lang, { fr: "Tri : Valeur ↓", en: "Sort: Value ↓", es: "Orden: Valor ↓", pt: "Ordem: Valor ↓", ru: "Сорт: Цена ↓", de: "Sort: Wert ↓" })}
              </button>
            </div>
          </div>
        );
      })()}
      <div className="grid-auto" style={{ marginTop: 8 }}>
        {(() => {
          const effectiveRarity = invRarity !== "all" && state.skins.some((s) => s.rarity === invRarity) ? invRarity : "all";
          const filtered = effectiveRarity === "all" ? state.skins : state.skins.filter((s) => s.rarity === effectiveRarity);
          const displayed = invSort === "value" ? [...filtered].sort((a, b) => b.value - a.value) : filtered;
          if (state.skins.length === 0) {
            return <div className="muted">{pickLang(lang, { fr: "Aucun skin pour l'instant.", en: "No skins yet.", es: "Sin skins aún.", pt: "Sem skins ainda.", ru: "Пока нет скинов.", de: "Noch keine Skins." })}</div>;
          }
          if (displayed.length === 0) {
            return <div className="muted">{pickLang(lang, { fr: "Aucun skin dans cette rareté.", en: "No skins in this rarity.", es: "Sin skins de esta rareza.", pt: "Sem skins nesta raridade.", ru: "Нет скинов этой редкости.", de: "Keine Skins in dieser Seltenheit." })}</div>;
          }
          return displayed.map((s) => {
            const isEquipped = Object.values(state.equippedLoadout ?? {}).includes(s.id);
            const slot = s.name.includes("Gloves") ? "glovesId" : s.name.includes("★") ? "knifeId" : s.name.includes("AWP") ? "awpId" : "rifleId";
            return (
              <div key={s.id} className="row" style={{ flexWrap: "wrap", gap: 6 }}>
                <span>
                  <strong>{s.name}</strong>{" "}
                  <span className={`tag ${s.rarity === "gold" ? "tag-gold" : ""}`}>{rarityLabel(s.rarity)}</span>
                  {s.wear && <span className="tag" style={{ marginLeft: 4 }}>{s.wear} ({s.float?.toFixed(3)})</span>}
                </span>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  <button
                    className={`btn btn-sm ${isEquipped ? "btn-primary" : ""}`}
                    onClick={() => onUpdate(equipLoadoutSkin(state, slot, s.id))}
                  >
                    {isEquipped ? pickLang(lang, { fr: "✓ Équipé", en: "✓ Equipped", es: "✓ Equipado", pt: "✓ Equipado", ru: "✓ Экипировано", de: "✓ Ausgerüstet" }) : pickLang(lang, { fr: "Équiper", en: "Equip", es: "Equipar", pt: "Equipar", ru: "Надеть", de: "Ausrüsten" })}
                  </button>
                  <button
                    className={`btn btn-sm ${confirmSellId === s.id ? "btn-danger" : ""}`}
                    style={{ whiteSpace: "normal", textAlign: "center" }}
                    onBlur={() => { if (confirmSellId === s.id) setConfirmSellId(null); }}
                    onClick={() => {
                      const needsConfirm = isEquipped || s.rarity === "gold" || s.rarity === "red";
                      if (needsConfirm && confirmSellId !== s.id) {
                        confirmArmedAtRef.current = Date.now();
                        setConfirmSellId(s.id);
                        return;
                      }
                      if (needsConfirm && Date.now() - confirmArmedAtRef.current < 350) return;
                      sellSkin(s.id);
                    }}
                  >
                    {confirmSellId === s.id
                      ? pickLang(lang, { fr: "⚠️ Confirmer ?", en: "⚠️ Confirm?", es: "⚠️ ¿Confirmar?", pt: "⚠️ Confirmar?", ru: "⚠️ Точно?", de: "⚠️ Sicher?" })
                      : `${pickLang(lang, { fr: "Vendre", en: "Sell", es: "Vender", pt: "Vender", ru: "Продать", de: "Verkaufen" })} ${formatMoney(getSkinMarketSellPrice(s.value, state.skinMarketIndex ?? 1.0), lang)}`}
                  </button>
                </div>
              </div>
            );
          });
        })()}
      </div>
    </div>
  );
}
