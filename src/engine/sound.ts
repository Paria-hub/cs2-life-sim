let enabled = true;
let sharedCtx: AudioContext | null = null;

function getSharedAudioCtx(): AudioContext | null {
  try {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    if (!sharedCtx || sharedCtx.state === "closed") {
      sharedCtx = new Ctx();
    }
    if (sharedCtx.state === "suspended") {
      void sharedCtx.resume().catch(() => { /* ignore autoplay block */ });
    }
    return sharedCtx;
  } catch {
    return null;
  }
}

export function resetAudioContextForTests(): void {
  sharedCtx = null;
}

export function isSoundEnabled(): boolean {
  try {
    const raw = localStorage.getItem("cs2_life_sim_sound");
    if (raw === "0") return false;
  } catch { /* ignore */ }
  return enabled;
}

export function toggleSound(): boolean {
  enabled = !isSoundEnabled();
  try { localStorage.setItem("cs2_life_sim_sound", enabled ? "1" : "0"); } catch { /* ignore */ }
  return enabled;
}

export function playBeep(freq = 540, duration = 0.06, jitterPct = 0): void {
  if (!isSoundEnabled()) return;
  try {
    const ctx = getSharedAudioCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const factor = jitterPct > 0 ? 1 + (Math.random() * 2 - 1) * jitterPct : 1;
    osc.frequency.value = Math.max(80, Math.round(freq * factor));
    gain.gain.value = 0.04;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch { /* ignore autoplay restrictions */ }
}

/** Promptcade mobile tactile cue — safe no-op when Vibration API is unavailable. */
export function triggerHaptic(pattern: number | number[] = 14): void {
  if (!isSoundEnabled()) return;
  try {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      navigator.vibrate(pattern);
    }
  } catch { /* ignore unsupported environments */ }
}

export function playCsfx(kind: "accept" | "c4" | "case_gold" | "major_win"): void {
  if (!isSoundEnabled()) return;
  if (kind === "accept") {
    playBeep(660, 0.08, 0.04);
    setTimeout(() => playBeep(880, 0.11, 0.04), 90);
    triggerHaptic(12);
  } else if (kind === "c4") {
    playBeep(980, 0.05, 0.05);
    triggerHaptic(10);
  } else if (kind === "case_gold") {
    playBeep(523, 0.09);
    setTimeout(() => playBeep(659, 0.09), 90);
    setTimeout(() => playBeep(784, 0.16), 180);
    triggerHaptic([16, 40, 22]);
  } else if (kind === "major_win") {
    playBeep(523, 0.1);
    setTimeout(() => playBeep(659, 0.1), 100);
    setTimeout(() => playBeep(784, 0.1), 200);
    setTimeout(() => playBeep(1046, 0.25), 300);
    triggerHaptic([20, 40, 20, 40, 35]);
  }
}

/**
 * LAN Arena WebAudio cues with subtle pitch variation (±6%) to avoid repetition fatigue.
 */
export function playArenaCue(kind: "crowd" | "clutch" | "c4" | "round_win" | "round_loss" | "halftime"): void {
  if (!isSoundEnabled()) return;
  if (kind === "c4") {
    playBeep(1120, 0.05, 0.06);
    setTimeout(() => playBeep(1120, 0.05, 0.06), 220);
    triggerHaptic([10, 80, 10]);
  } else if (kind === "clutch") {
    playBeep(220, 0.14, 0.04);
    setTimeout(() => playBeep(277, 0.18, 0.04), 160);
    triggerHaptic([16, 30, 16]);
  } else if (kind === "round_win") {
    playBeep(587, 0.06, 0.06);
    setTimeout(() => playBeep(784, 0.09, 0.06), 65);
    triggerHaptic(12);
  } else if (kind === "round_loss") {
    playBeep(262, 0.07, 0.06);
    setTimeout(() => playBeep(208, 0.11, 0.06), 80);
    triggerHaptic(20);
  } else if (kind === "halftime") {
    playBeep(440, 0.08);
    setTimeout(() => playBeep(554, 0.08), 85);
    setTimeout(() => playBeep(659, 0.14), 170);
    triggerHaptic([18, 40, 28]);
  } else {
    playBeep(392, 0.12, 0.05);
    setTimeout(() => playBeep(523, 0.14, 0.05), 100);
    setTimeout(() => playBeep(659, 0.2, 0.05), 210);
    triggerHaptic(14);
  }
}

/**
 * Promptcade layered WebAudio cues (no external audio assets, ±6% pitch jitter).
 */
export function playWeaponSfx(kind: "headshot" | "smoke" | "flash" | "clutch_win" | "streak"): void {
  if (!isSoundEnabled()) return;
  if (kind === "headshot") {
    playBeep(1680, 0.045, 0.06);
    playBeep(210, 0.06, 0.05);
    triggerHaptic(16);
  } else if (kind === "smoke") {
    playBeep(185, 0.14, 0.05);
    setTimeout(() => playBeep(145, 0.18, 0.05), 80);
  } else if (kind === "flash") {
    playBeep(2400, 0.07, 0.04);
    triggerHaptic(12);
  } else if (kind === "streak") {
    playBeep(523, 0.06, 0.05);
    setTimeout(() => playBeep(659, 0.06, 0.05), 60);
    setTimeout(() => playBeep(784, 0.12, 0.05), 120);
    triggerHaptic([12, 25, 16]);
  } else {
    playBeep(294, 0.1, 0.04);
    setTimeout(() => playBeep(370, 0.1, 0.04), 85);
    setTimeout(() => playBeep(440, 0.12, 0.04), 170);
    setTimeout(() => playBeep(587, 0.22, 0.04), 260);
    triggerHaptic([18, 30, 18, 30, 28]);
  }
}
