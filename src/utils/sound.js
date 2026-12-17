let audioCtx = null;
let breakLoopTimer = null;
let breakGainNode = null;

function getCtx() {
  if (!audioCtx) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    audioCtx = new AudioContext();
  }
  if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  return audioCtx;
}

export function isSoundEnabled() {
  return localStorage.getItem('bc_sound') !== 'off';
}

export function setSoundEnabled(enabled) {
  localStorage.setItem('bc_sound', enabled ? 'on' : 'off');
  if (!enabled) stopBreakMusic();
}

function playTone(freq, duration, volume = 0.08, type = 'sine', delay = 0) {
  if (!isSoundEnabled()) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playNotifyChime() {
  playTone(587.33, 0.14, 0.06, 'sine', 0);
  playTone(880, 0.22, 0.05, 'sine', 0.1);
}

export function playPomodoroAlarm() {
  [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
    playTone(f, 0.35, 0.09, 'triangle', idx * 0.16);
  });
}

// 5 dakikalık mola için kısık ve yumuşak ambiyans akor döngüsü
export function startBreakMusic() {
  if (!isSoundEnabled() || breakLoopTimer) return;
  const ctx = getCtx();
  if (!ctx) return;

  breakGainNode = ctx.createGain();
  breakGainNode.gain.setValueAtTime(0.025, ctx.currentTime);
  breakGainNode.connect(ctx.destination);

  const chords = [
    [261.63, 329.63, 392.0], // C
    [220.0, 261.63, 329.63], // Am
    [174.61, 220.0, 261.63], // F
    [196.0, 246.94, 293.66], // G
  ];
  let step = 0;

  const playChord = () => {
    if (!isSoundEnabled() || !breakGainNode) return;
    const now = ctx.currentTime;
    chords[step % chords.length].forEach((freq) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.28, now + 1.2);
      g.gain.linearRampToValueAtTime(0.0001, now + 3.9);
      osc.connect(g);
      g.connect(breakGainNode);
      osc.start(now);
      osc.stop(now + 4.0);
    });
    step += 1;
  };

  playChord();
  breakLoopTimer = setInterval(playChord, 4200);
}

export function stopBreakMusic() {
  if (breakLoopTimer) {
    clearInterval(breakLoopTimer);
    breakLoopTimer = null;
  }
  if (breakGainNode) {
    try { breakGainNode.disconnect(); } catch {}
    breakGainNode = null;
  }
}
