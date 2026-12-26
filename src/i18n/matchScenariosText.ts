import type { LangCode } from "../types/game";
import type { MatchScenarioDef } from "../data/roleScenarios";
import type { TeamChemistryV2Report } from "../engine/chemistryAndAttitudeEngine";

const CHEMISTRY_STATUS_I18N: Record<TeamChemistryV2Report["statusLabel"], Record<LangCode, string>> = {
  "Machine Huilée": {
    fr: "Machine Huilée",
    en: "Well-Oiled Machine",
    es: "Máquina Engrasada",
    pt: "Máquina Azeitada",
    ru: "Отлаженный механизм",
    de: "Eingespieltes Team"
  },
  "Honeymoon Period": {
    fr: "Lune de miel",
    en: "Honeymoon Period",
    es: "Luna de miel",
    pt: "Lua de mel",
    ru: "Медовый месяц",
    de: "Honeymoon-Phase"
  },
  "Collectif Solide": {
    fr: "Collectif Solide",
    en: "Solid Unit",
    es: "Bloque Sólido",
    pt: "Coletivo Sólido",
    ru: "Крепкий коллектив",
    de: "Solides Team"
  },
  "Collectif Fragile": {
    fr: "Collectif Fragile",
    en: "Shaky Chemistry",
    es: "Química Frágil",
    pt: "Química Frágil",
    ru: "Хрупкая химия",
    de: "Fragile Chemie"
  },
  "Vestiaire Fissuré": {
    fr: "Vestiaire Fissuré",
    en: "Fractured Locker Room",
    es: "Vestuario Fracturado",
    pt: "Vestiário Rachado",
    ru: "Раскол в составе",
    de: "Zerrüttetes Team"
  }
};

export function translateChemistryStatus(
  label: TeamChemistryV2Report["statusLabel"],
  lang: LangCode
): string {
  return CHEMISTRY_STATUS_I18N[label]?.[lang] ?? CHEMISTRY_STATUS_I18N[label]?.en ?? label;
}

interface ScenarioEnText {
  title: string;
  prompt: string;
  choices: readonly [
    { label: string; summary: string },
    { label: string; summary: string }
  ];
}

// English CS2 callout text (used for EN and as CS2-native fallback for ES/PT/RU/DE instead of French)
const SCENARIOS_EN: Record<string, ScenarioEnText> = {
  role_awp_mid: {
    title: "Mid Opening Sniper Duel",
    prompt: "You have the best spawn for the opening duel mid.",
    choices: [
      { label: "Take the aggressive peek", summary: "Decisive opening duel won!" },
      { label: "Fall back to a safe angle", summary: "Disciplined team play." }
    ]
  },
  role_awp_save: {
    title: "Save vs 1v3 Retake (AWP)",
    prompt: "Bomb is planted, 3 opponents alive, and your AWP is worth $4,750.",
    choices: [
      { label: "Go for the hero clutch", summary: "Insane attempt for the crowd!" },
      { label: "Save the AWP", summary: "Smart economic call." }
    ]
  },
  role_awp_smoke: {
    title: "Smoke Flick / Wallbang",
    prompt: "Footsteps behind the smoke — perfect timing window.",
    choices: [
      { label: "Shoot through the smoke", summary: "Unreal smoke shot!" },
      { label: "Hold for contact", summary: "Clean zero-risk hold." }
    ]
  },
  role_entry_swing: {
    title: "A Site Execute",
    prompt: "The team sets up the split, but the smokes are fading fast.",
    choices: [
      { label: "Wide swing immediately", summary: "You cracked open the site!" },
      { label: "Wait for support flash", summary: "Guaranteed trade with the team." }
    ]
  },
  role_entry_info: {
    title: "Offensive Space Taking",
    prompt: "The defense feels passive on the far side of the map.",
    choices: [
      { label: "Push for info", summary: "Map control secured." },
      { label: "Utility & reset", summary: "Structured round with zero throws." }
    ]
  },
  role_entry_force: {
    title: "Explosive Force-Buy",
    prompt: "Broken economy — Deagle and kevlar against rifles.",
    choices: [
      { label: "Lead the Deagle rush", summary: "One-tap steals momentum!" },
      { label: "Play late contact", summary: "Hunting for a dropped rifle." }
    ]
  },
  role_igl_midround: {
    title: "Mid-Round Call (0:35)",
    prompt: "Defenders just rotated — make the call.",
    choices: [
      { label: "Fake and rotate fast", summary: "Clean tactical read!" },
      { label: "Full commit to the site", summary: "Fast, direct execute." }
    ]
  },
  role_igl_timeout: {
    title: "Losing Streak",
    prompt: "Teammates are tilting after 3 straight lost rounds.",
    choices: [
      { label: "Positive pep talk", summary: "Team morale rebounds instantly!" },
      { label: "Swap CT/T setup", summary: "Opponents caught off guard." }
    ]
  },
  role_igl_eco: {
    title: "Force-Buy or Full Eco?",
    prompt: "Crucial call for the next 2 rounds.",
    choices: [
      { label: "Call surprise force-buy", summary: "Bold tactical gamble!" },
      { label: "Disciplined full save", summary: "Full buy guaranteed next round." }
    ]
  },
  role_lurk_timing: {
    title: "Backstab Timing",
    prompt: "Teammates make noise opposite side — you hear a rotation.",
    choices: [
      { label: "Wait 5 more seconds", summary: "Huge double backstab!" },
      { label: "Shoot immediately", summary: "Clean kill and info gathered." }
    ]
  },
  role_lurk_fake: {
    title: "Silent 1v2 Post-Plant",
    prompt: "12 seconds left on the bomb — defenders hesitate.",
    choices: [
      { label: "Fake defuse / tap bomb", summary: "Perfect mindgame!" },
      { label: "Hold the tight angle", summary: "Clean duel on the line." }
    ]
  },
  role_lurk_knife: {
    title: "Unaware Rotator",
    prompt: "An opponent walks right past you with their back turned.",
    choices: [
      { label: "Go for the knife kill", summary: "Instant viral clip on 𝕏 Pulse!" },
      { label: "Clean rifle kill", summary: "Safe and efficient." }
    ]
  },
  role_sup_drop: {
    title: "Hero AK Drop",
    prompt: "You can buy an AK for your star player and play P250.",
    choices: [
      { label: "Drop rifle & play P250", summary: "Your star carries off your sacrifice!" },
      { label: "Keep your rifle", summary: "Personal firepower preserved." }
    ]
  },
  role_sup_flash: {
    title: "Decisive Pop-Flash",
    prompt: "Your Entry is about to swing the main contact.",
    choices: [
      { label: "Throw perfect pop-flash", summary: "Double kill served to your Entry!" },
      { label: "Hold the flank", summary: "Zero backstabs allowed." }
    ]
  },
  role_sup_anchor: {
    title: "Solo Anchor vs Execute",
    prompt: "You hear 4 footsteps hitting your site — help is 8s away.",
    choices: [
      { label: "Delay with smoke + molly", summary: "Perfect team rotation!" },
      { label: "All-in multi-kill hold", summary: "Heavy damage dealt to the hit." }
    ]
  },
  map_mirage_window: {
    title: "Mirage — Window / Connector",
    prompt: "The Mid smoke fades near Window at 0:15.",
    choices: [
      { label: "Repeek Window", summary: "Iconic Mirage duel won!" },
      { label: "Fall back Jungle", summary: "Solid A-site control." }
    ]
  },
  map_mirage_a: {
    title: "Mirage — A Execute (CT/Jungle/Stairs)",
    prompt: "All utility is lined up outside A Ramp and Palace.",
    choices: [
      { label: "Split Mid → Connector", summary: "Unstoppable crossfire pressure!" },
      { label: "Classic 3-smoke execute", summary: "Clean site take." }
    ]
  },
  map_mirage_b: {
    title: "Mirage — Market / B Apps",
    prompt: "Heavy footsteps inside B Apartments.",
    choices: [
      { label: "Smoke + molly Apps", summary: "B rush shut down completely!" },
      { label: "Jump-spot info Market", summary: "Clean early rotation." }
    ]
  },
  map_inferno_banana: {
    title: "Inferno — Banana Fight",
    prompt: "Mollies rain down Banana at the start of the round.",
    choices: [
      { label: "HE stack / fight Banana", summary: "Banana control locked down!" },
      { label: "Give Banana & hold B", summary: "Optimal utility economy." }
    ]
  },
  map_inferno_pit: {
    title: "Inferno — Pit / Apartments",
    prompt: "1v2 post-plant underneath A balcony.",
    choices: [
      { label: "Tight hold in Pit", summary: "Impossible to clear!" },
      { label: "Surprise push Apps", summary: "Unexpected duel won." }
    ]
  },
  map_inferno_arch: {
    title: "Inferno — Arch / Mid Wrap",
    prompt: "0:40 on the clock, enemy rotations unclear.",
    choices: [
      { label: "Fake B then wrap Arch", summary: "Defense completely baited!" },
      { label: "Direct full B execute", summary: "Heavy pressure on B." }
    ]
  },
  map_d2_mid: {
    title: "Dust2 — Mid Doors",
    prompt: "Enemy AWPer is watching the gap at Mid Doors.",
    choices: [
      { label: "Spam through Mid smoke", summary: "Highlight-reel mid entry!" },
      { label: "Path straight to Long", summary: "Safe timing on Long A." }
    ]
  },
  map_d2_long: {
    title: "Dust2 — Long A Spawn",
    prompt: "You got the god spawn for Long A control.",
    choices: [
      { label: "Fight Long behind flash", summary: "Long A secured in 10s!" },
      { label: "Smoke cross to A", summary: "Quiet crossing onto site." }
    ]
  },
  map_d2_short: {
    title: "Dust2 — Catwalk / Short",
    prompt: "Suspicious noise near Lower Tunnels and Short.",
    choices: [
      { label: "Aggressive Catwalk push", summary: "Decisive flank on A!" },
      { label: "Late lurk Lower Tunnels", summary: "Clean Mid/B timing." }
    ]
  },
  map_nuke_secret: {
    title: "Nuke — Outside / Secret",
    prompt: "The Outside smoke wall is lined up.",
    choices: [
      { label: "Drop Secret to B", summary: "Clean lower-site infiltration!" },
      { label: "Aggressive Red Box duel", summary: "Big individual duel." }
    ]
  },
  map_nuke_ramp: {
    title: "Nuke — Ramp / Vent Drop",
    prompt: "Quiet on Ramp, heavy noise up on A.",
    choices: [
      { label: "Fast Vent drop", summary: "Instant flank into B!" },
      { label: "Hold Ramp contact", summary: "Solid anchor defense." }
    ]
  },
  map_nuke_hut: {
    title: "Nuke — Hut / Squeaky",
    prompt: "Pop-flash ready outside Squeaky door.",
    choices: [
      { label: "Burst Hut + Squeaky", summary: "A site taken in a flash!" },
      { label: "Fake A then drop B", summary: "Great diversion call." }
    ]
  },
  map_ancient_mid: {
    title: "Ancient — Mid / Red Room",
    prompt: "Heavy early brawl contesting Mid.",
    choices: [
      { label: "Fight Mid off spawn", summary: "Total Mid domination!" },
      { label: "Passive Donut hold", summary: "Structured defense." }
    ]
  },
  map_ancient_cave: {
    title: "Ancient — Cave / B Lane",
    prompt: "Pressure builds around Cave toward B site.",
    choices: [
      { label: "Molly + retake Cave", summary: "B control reclaimed!" },
      { label: "Stack 3 players on B", summary: "Defensive trap sprung." }
    ]
  },
  map_ancient_a: {
    title: "Ancient — A Main / Elbow",
    prompt: "A timing window opens on A side.",
    choices: [
      { label: "Timing flank via Elbow", summary: "Defense caught in the back!" },
      { label: "Grouped A Main execute", summary: "Methodical site crunch." }
    ]
  },
  map_anubis_canal: {
    title: "Anubis — Canal / Mid Bridge",
    prompt: "Imminent contact in the water under Mid Bridge.",
    choices: [
      { label: "Aggro Canal toward B", summary: "Huge Canal control!" },
      { label: "Hold Mid Bridge", summary: "Clean info across the map." }
    ]
  },
  map_anubis_a: {
    title: "Anubis — A Main / Ruins",
    prompt: "CT rotations are stretched thin on Anubis.",
    choices: [
      { label: "Split A through Ruins", summary: "A site overrun!" },
      { label: "Fake B then rotate Canal", summary: "Clever rotation call." }
    ]
  },
  map_anubis_b: {
    title: "Anubis — B Site Retake",
    prompt: "Bomb planted on B, defuse kit in hand.",
    choices: [
      { label: "Retake from CT", summary: "Heroic defuse pulled off!" },
      { label: "Save rifle on tight eco", summary: "Economy preserved." }
    ]
  },
  map_overpass_monster: {
    title: "Overpass — Monster / B Short",
    prompt: "Ts are lining up a Monster execute.",
    choices: [
      { label: "Block Monster with utility", summary: "Push stalled and punished!" },
      { label: "Aggro Water / Fountain", summary: "Deep early info gained." }
    ]
  },
  map_overpass_conn: {
    title: "Overpass — Connector / Bathrooms",
    prompt: "Crucial fight for Connector control.",
    choices: [
      { label: "Take Connector", summary: "Rotations cut clean!" },
      { label: "Hold long A angle", summary: "Safe position locked." }
    ]
  },
  map_overpass_bank: {
    title: "Overpass — Long A / Bank",
    prompt: "Late-round decisive duel near Bank.",
    choices: [
      { label: "Opening duel Long A", summary: "Clutch frag on A!" },
      { label: "Late-round fake at Bank", summary: "Bought crucial bomb time." }
    ]
  },
  map_vertigo_ramp: {
    title: "Vertigo — A Ramp Smoke",
    prompt: "Opponents are spamming through the A Ramp smoke.",
    choices: [
      { label: "Spray transfer through smoke", summary: "Monstrous double kill!" },
      { label: "Fall back Sandbags / Heaven", summary: "Safe trade angle held." }
    ]
  },
  map_vertigo_mid: {
    title: "Vertigo — Mid / B Stairs",
    prompt: "Window for a silent flank through Mid.",
    choices: [
      { label: "Flank Mid to CT", summary: "Defense caught from behind!" },
      { label: "Fast B Stairs execute", summary: "Direct hit onto B." }
    ]
  },
  map_vertigo_yellow: {
    title: "Vertigo — Sidewalk / Elevator",
    prompt: "Tense post-plant under the yellow smokes.",
    choices: [
      { label: "Tight Sidewalk hold", summary: "Post-plant locked down!" },
      { label: "Swing through Elevator", summary: "Surprise retake kill." }
    ]
  },
  map_train_ivy: {
    title: "Train — Ivy / Alley",
    prompt: "Long Ivy lane is wide open right away.",
    choices: [
      { label: "Hold long Ivy line", summary: "Ivy completely locked!" },
      { label: "Double push Alley", summary: "Clean info and trade." }
    ]
  },
  map_train_popdog: {
    title: "Train — Popdog / Ladder",
    prompt: "An enemy drops Popdog to punish rotations.",
    choices: [
      { label: "Aggressive Popdog drop", summary: "Decisive train-yard timing!" },
      { label: "Hold Z-Connector", summary: "Lane cleanly covered." }
    ]
  },
  map_train_inner: {
    title: "Train — Inner B / Outer A",
    prompt: "Electric late round between the trains.",
    choices: [
      { label: "Heavy Inner split", summary: "B site completely flooded!" },
      { label: "Outer bomb-train execute", summary: "Fast plant secured." }
    ]
  },
  map_cache_amain: {
    title: "Cache — A Main / Forklift",
    prompt: "Explosive duel walking out A Main toward Forklift.",
    choices: [
      { label: "Aggressive A Main entry", summary: "A Main cracked wide open!" },
      { label: "Pop-flash from Quad", summary: "Textbook setup duel." }
    ]
  },
  map_cache_mid: {
    title: "Cache — Mid / Highway",
    prompt: "Mid smoke ready for Z-Connector control.",
    choices: [
      { label: "Boost garage / Highway", summary: "Mid owned like it's 2015!" },
      { label: "Passive White Box hold", summary: "Tight angle mastered." }
    ]
  },
  map_cache_b: {
    title: "Cache — Checkers / B Heaven",
    prompt: "Post-plant situation on Cache B site.",
    choices: [
      { label: "Retake from Heaven", summary: "Decisive frag from Heaven!" },
      { label: "Hold Checkers silently", summary: "Perfect defuse timing." }
    ]
  },
  map_cbble_drop: {
    title: "Cobblestone — Dropper / B Plat",
    prompt: "Chaotic fight inside the iconic Dropper.",
    choices: [
      { label: "Aggressive drop to B Plat", summary: "Dropper cleared clean!" },
      { label: "Cross B behind flash", summary: "Safe crossing to B." }
    ]
  },
  map_cbble_long: {
    title: "Cobblestone — Long A",
    prompt: "Legendary sniper sightline down A Long.",
    choices: [
      { label: "Sniper duel Long A", summary: "Unforgettable Cobble shot!" },
      { label: "Rotate Chicken Coop", summary: "Solid repositioning." }
    ]
  },
  map_cbble_wall: {
    title: "Cobblestone — B Broken Wall",
    prompt: "Full B execute lined up through Broken Wall.",
    choices: [
      { label: "3-smoke B execute", summary: "B site taken!" },
      { label: "Fake B → late A split", summary: "Defense completely lost." }
    ]
  }
};

export function localizeMatchScenario(sc: MatchScenarioDef, lang: LangCode): MatchScenarioDef {
  if (lang === "fr") return sc;
  const tr = SCENARIOS_EN[sc.id];
  if (!tr) return sc;
  return {
    ...sc,
    title: tr.title,
    prompt: tr.prompt,
    choices: [
      { ...sc.choices[0], label: tr.choices[0].label, summary: tr.choices[0].summary },
      { ...sc.choices[1], label: tr.choices[1].label, summary: tr.choices[1].summary }
    ]
  };
}
