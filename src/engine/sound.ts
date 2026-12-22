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
