let enabled = true;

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

export function playBeep(freq = 540, duration = 0.06): void {
  if (!isSoundEnabled()) return;
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = freq;
    gain.gain.value = 0.04;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch { /* ignore autoplay restrictions */ }
}

export function playCsfx(kind: "accept" | "c4" | "case_gold" | "major_win"): void {
  if (!isSoundEnabled()) return;
  if (kind === "accept") {
    playBeep(660, 0.08);
    setTimeout(() => playBeep(880, 0.11), 90);
  } else if (kind === "c4") {
    playBeep(980, 0.05);
  } else if (kind === "case_gold") {
    playBeep(523, 0.09);
    setTimeout(() => playBeep(659, 0.09), 90);
    setTimeout(() => playBeep(784, 0.16), 180);
  } else if (kind === "major_win") {
    playBeep(523, 0.1);
    setTimeout(() => playBeep(659, 0.1), 100);
    setTimeout(() => playBeep(784, 0.1), 200);
    setTimeout(() => playBeep(1046, 0.25), 300);
  }
}

/**
 * LOT AR — LAN Arena WebAudio Cues (Crowd roar, Clutch tension, C4 beep).
 */
export function playArenaCue(kind: "crowd" | "clutch" | "c4" | "round_win" | "round_loss" | "halftime"): void {
  if (!isSoundEnabled()) return;
  if (kind === "c4") {
    playBeep(1120, 0.05);
    setTimeout(() => playBeep(1120, 0.05), 220);
  } else if (kind === "clutch") {
    playBeep(220, 0.14);
    setTimeout(() => playBeep(277, 0.18), 160);
  } else if (kind === "round_win") {
    playBeep(587, 0.06);
    setTimeout(() => playBeep(784, 0.09), 65);
  } else if (kind === "round_loss") {
    playBeep(262, 0.07);
    setTimeout(() => playBeep(208, 0.11), 80);
  } else if (kind === "halftime") {
    playBeep(440, 0.08);
    setTimeout(() => playBeep(554, 0.08), 85);
    setTimeout(() => playBeep(659, 0.14), 170);
  } else {
    playBeep(392, 0.12);
    setTimeout(() => playBeep(523, 0.14), 100);
    setTimeout(() => playBeep(659, 0.2), 210);
  }
}
