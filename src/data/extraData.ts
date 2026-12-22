export interface PcSlotDef {
  slot: string;
  label: string;
  tiers: Array<{ id: string; name: string; year: number; price: number; fx: Partial<{ aim: number; sense: number; mental: number; energy: number }> }>;
}

export const INTERNET_TIERS = [
  { id: "adsl", name: "ADSL (80ms)", price: 0, fx: {} },
  { id: "vdsl", name: "VDSL (45ms)", price: 120, fx: { mental: 2 } },
  { id: "fiber", name: "Fibre Optique (10ms)", price: 320, fx: { aim: 4, mental: 4 } },
  { id: "fiber10g", name: "Fibre 10Gbps (5ms)", price: 540, fx: { aim: 3, mental: 3 } }
] as const;

export const PC_SLOTS: PcSlotDef[] = [
  {
    slot: "mouse", label: "Souris",
    tiers: [
      { id: "m0", name: "Souris bureau", year: 2013, price: 0, fx: {} },
      { id: "m1", name: "DeathAdder 2013", year: 2013, price: 65, fx: { aim: 2 } },
      { id: "m2", name: "G Pro Wireless", year: 2018, price: 140, fx: { aim: 5 } },
      { id: "m3", name: "Superlight 2", year: 2023, price: 175, fx: { aim: 6 } },
      { id: "m4", name: "Viper V3 Pro", year: 2024, price: 195, fx: { aim: 7 } }
    ]
  },
  {
    slot: "mousepad", label: "Tapis de souris",
    tiers: [
      { id: "p0", name: "Tapis publicitaire", year: 2013, price: 0, fx: {} },
      { id: "p1", name: "SteelSeries QcK+", year: 2013, price: 25, fx: { aim: 2 } },
      { id: "p2", name: "Zowie G-SR", year: 2016, price: 45, fx: { aim: 3 } },
      { id: "p3", name: "Artisan FX Zero Soft", year: 2021, price: 85, fx: { aim: 5, mental: 2 } }
    ]
  },
  {
    slot: "monitor", label: "Écran Hz",
    tiers: [
      { id: "mon0", name: "60Hz Bureau", year: 2013, price: 0, fx: {} },
      { id: "mon1", name: "144Hz BenQ TN", year: 2013, price: 220, fx: { aim: 4 } },
      { id: "mon2", name: "240Hz Zowie XL2546", year: 2017, price: 480, fx: { aim: 6, mental: 2 } },
      { id: "mon3", name: "360Hz OLED", year: 2021, price: 780, fx: { aim: 8, mental: 3 } },
      { id: "mon4", name: "540Hz XL2586X", year: 2024, price: 1090, fx: { aim: 10, mental: 4 } }
    ]
  },
  {
    slot: "keyboard", label: "Clavier",
    tiers: [
      { id: "k0", name: "Membrane", year: 2013, price: 0, fx: {} },
      { id: "k1", name: "Méca MX Red", year: 2013, price: 95, fx: { aim: 1, sense: 2 } },
      { id: "k2", name: "Wooting 60HE", year: 2022, price: 220, fx: { aim: 6, sense: 3 } }
    ]
  },
  {
    slot: "chair", label: "Chaise / Ergo",
    tiers: [
      { id: "c0", name: "Chaise cuisine", year: 2013, price: 0, fx: {} },
      { id: "c1", name: "DXRacer", year: 2014, price: 210, fx: { mental: 3, energy: 10 } },
      { id: "c2", name: "Secretlab Titan Evo", year: 2020, price: 460, fx: { mental: 5, energy: 15 } }
    ]
  }
];

export interface CaseDef {
  id: string;
  name: string;
  price: number;
  mode: "official" | "hellcase";
  goldChance: number;
  redChance: number;
  purpleChance: number;
  goldValue: [number, number];
  redValue: [number, number];
  purpleValue: [number, number];
  blueValue: [number, number];
}

export const CASES: CaseDef[] = [
  { id: "recoil", name: "Recoil Case + Clé", price: 2.9, mode: "official", goldChance: 0.26, redChance: 0.64, purpleChance: 3.2, goldValue: [180, 900], redValue: [22, 95], purpleValue: [4, 16], blueValue: [0.15, 1.4] },
  { id: "kilowatt", name: "Kilowatt Case + Clé", price: 3.3, mode: "official", goldChance: 0.26, redChance: 0.64, purpleChance: 3.2, goldValue: [220, 1200], redValue: [30, 120], purpleValue: [5, 18], blueValue: [0.2, 1.6] },
  { id: "hc_starter", name: "Hellcase Starter", price: 5, mode: "hellcase", goldChance: 0.2, redChance: 1.4, purpleChance: 8, goldValue: [95, 280], redValue: [16, 48], purpleValue: [4, 12], blueValue: [0.4, 2.8] },
  { id: "hc_pro", name: "Hellcase Pro Box", price: 18, mode: "hellcase", goldChance: 0.35, redChance: 2.2, purpleChance: 12, goldValue: [240, 820], redValue: [45, 140], purpleValue: [12, 32], blueValue: [1.5, 9] }
];

export const PRO_STAFF_ACTIONS = [
  { id: "coach_t3", name: "Session Coach T3", minTier: 3, price: 180, desc: "+3 Sense, +2 Mental", fx: { sense: 3, mental: 2 }, prac: 0 },
  { id: "coach_t2", name: "Session Coach T2", minTier: 2, price: 420, desc: "+5 Sense, +3 Mental", fx: { sense: 5, mental: 3 }, prac: 0 },
  { id: "coach_t1", name: "Session Coach T1", minTier: 1, price: 950, desc: "+7 Sense, +5 Mental, +4 Forme", fx: { sense: 7, mental: 5, form: 4 }, prac: 0 },
  { id: "physio", name: "Kiné / Poignet", minTier: 3, price: 190, desc: "+35 Énergie, +12 Santé, +6 Mental", fx: { energy: 35, health: 12, mental: 6 }, prac: 0 },
  { id: "psy", name: "Psy sportif (LAN)", minTier: 2, price: 380, desc: "+10 Mental, +8 Forme", fx: { mental: 10, form: 8 }, prac: 0 },
  { id: "nutrition", name: "Prépa physique & Nutrition", minTier: 3, price: 240, desc: "Endurance & sommeil. +25 ⚡, +4 Forme", fx: { energy: 25, form: 4 }, prac: 0 },
  { id: "bootcamp", name: "Bootcamp d'équipe", minTier: 3, price: 650, desc: "+4 Aim, +4 Sense, +25% PRAC", fx: { aim: 4, sense: 4, form: 5 }, prac: 25 },
  { id: "media_tr", name: "Media Training & PR", minTier: 2, price: 320, desc: "Image pro impeccable. +8 Rep, +5 000 fans", fx: { rep: 8 }, prac: 0, fansAdd: 5000 }
] as const;

export const BLACK_MARKET_ITEMS = [
  { id: "bm_script", name: "Script discret (fictif)", price: 140, suspicion: 22, desc: "Petit bonus en ligne uniquement. Forte détection (+22% suspicion)." },
  { id: "bm_visual", name: "Aide visuelle privée (fictif)", price: 420, suspicion: 16, desc: "Arc risqué : +16% suspicion AC." },
  { id: "bm_dma", name: "Kit DMA fictif", price: 1250, suspicion: 28, desc: "Très risqué : contrôle LAN = ban définitif." },
  { id: "bm_spoofer", name: "Spoofer (fictif)", price: 320, suspicion: -12, desc: "Réduit légèrement la suspicion (-12%)." }
] as const;
