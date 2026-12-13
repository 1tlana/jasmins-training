// Sound + vibration for the end of the rest timer.
// iPhones only allow sound after you've tapped something, so we "unlock" audio on each tick.
// Note: the iPhone's silent switch mutes this sound, and iPhones don't support vibration from web apps.
let ctx: AudioContext | null = null;

export function unlockAudio() {
  try {
    if (!ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') void ctx.resume();
  } catch {
    /* no audio available */
  }
}

export function ringAlarm() {
  try {
    navigator.vibrate?.([300, 120, 300, 120, 300]);
  } catch {
    /* not supported */
  }
  if (!ctx) unlockAudio();
  const c = ctx;
  if (!c) return;
  const t0 = c.currentTime + 0.05;
  [0, 0.3, 0.6].forEach((dt, i) => {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = 'sine';
    o.frequency.value = i === 2 ? 1175 : 880;
    o.connect(g);
    g.connect(c.destination);
    const t = t0 + dt;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.6, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
    o.start(t);
    o.stop(t + 0.3);
  });
}
