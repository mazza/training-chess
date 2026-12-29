let ctx: AudioContext | null = null;
let muted = false;
let pending: Cue | null = null;
let pendingAt = 0;
let resuming: Promise<void> | null = null;

export function setSoundMuted(next: boolean) {
  muted = next;
  if (muted) {
    pending = null;
    return;
  }
}

export function unlockAudio() {
  if (typeof window === "undefined") return;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return;
  if (!ctx) ctx = new AC();
  if (ctx.state === "running") {
    flushPending();
    return;
  }
  if (ctx.state === "suspended" && !resuming) {
    resuming = ctx
      .resume()
      .then(() => {
        resuming = null;
        flushPending();
      })
      .catch(() => {
        resuming = null;
      });
  }
}

function flushPending() {
  if (!pending || muted) return;
  if (typeof performance !== "undefined" && performance.now() - pendingAt > 500) {
    pending = null;
    return;
  }
  if (!ctx || ctx.state !== "running") return;
  const cue = pending;
  pending = null;
  playNow(cue);
}

function tone(freq: number, dur: number, type: OscillatorType, gain = 0.05, delay = 0) {
  if (!ctx || muted || ctx.state !== "running") return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(gain, t + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp);
  amp.connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export type Cue = "move" | "capture" | "check" | "end";

function playNow(kind: Cue) {
  if (kind === "move") tone(494, 0.07, "sine", 0.045);
  if (kind === "capture") {
    tone(196, 0.09, "triangle", 0.06);
    tone(120, 0.11, "sine", 0.03, 0.01);
  }
  if (kind === "check") {
    tone(587, 0.07, "sine", 0.045);
    tone(784, 0.09, "sine", 0.04, 0.08);
  }
  if (kind === "end") {
    tone(392, 0.12, "sine", 0.05);
    tone(494, 0.14, "sine", 0.05, 0.11);
    tone(587, 0.18, "sine", 0.045, 0.22);
  }
}

export function playCue(kind: Cue) {
  if (muted) return;
  if (!ctx || ctx.state !== "running") {
    pending = kind;
    pendingAt = typeof performance !== "undefined" ? performance.now() : 0;
    unlockAudio();
    return;
  }
  playNow(kind);
}
