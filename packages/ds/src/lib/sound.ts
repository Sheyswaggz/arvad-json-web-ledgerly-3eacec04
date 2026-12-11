// Sound intents (PLAN §6.2.6). Components and apps call playSound(intent),
// never audio files. Sounds are synthesised with Web Audio (short sine
// chimes with soft envelopes): no files to license or download. They play only
// after the user has interacted with the page (browsers block audio before
// that), never on load, at most 1.5 s long, and only while the user's Sounds
// setting is on. Every sound accompanies a visible change; none carries
// meaning alone.

import { system } from "./system.js";

export type SoundIntent = "celebrate" | "progress" | "success" | "error";

/** Notes per intent: [frequency Hz, start s, duration s]. */
const NOTES: Record<SoundIntent, [number, number, number][]> = {
  celebrate: [
    [523.25, 0, 0.35],
    [659.25, 0.09, 0.35],
    [783.99, 0.18, 0.5],
  ],
  progress: [
    [659.25, 0, 0.18],
    [880, 0.07, 0.25],
  ],
  success: [[783.99, 0, 0.22]],
  error: [
    [392, 0, 0.18],
    [329.63, 0.12, 0.26],
  ],
};

/** Which intents each sound foundation plays. */
const ENABLED: Record<string, SoundIntent[]> = {
  off: [],
  subtle: ["celebrate"],
  celebratory: ["celebrate", "progress", "success", "error"],
};

const KEY = "ds-sound";
const VOLUME = 0.12;
let context: AudioContext | undefined;
let unlocked = false;

if (typeof window !== "undefined") {
  const unlock = () => {
    unlocked = true;
    void context?.resume();
  };
  window.addEventListener("pointerdown", unlock, { once: true, capture: true });
  window.addEventListener("keydown", unlock, { once: true, capture: true });
}

/** The user's Sounds setting (on unless they turned it off). */
export function soundsEnabled(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem(KEY) !== "off";
  } catch {
    return true;
  }
}

export function setSoundsEnabled(on: boolean): void {
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    // Storage unavailable: the setting lasts for this page only.
  }
}

/** Play an intent if the system, the user's setting and the browser all allow it. */
export function playSound(intent: SoundIntent): void {
  if (!unlocked || !soundsEnabled() || !ENABLED[system.sound]?.includes(intent)) return;
  context ??= new AudioContext();
  const now = context.currentTime;
  for (const [frequency, start, duration] of NOTES[intent]) {
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = "sine";
    osc.frequency.value = frequency;
    gain.gain.setValueAtTime(0, now + start);
    gain.gain.linearRampToValueAtTime(VOLUME, now + start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + start + duration);
    osc.connect(gain).connect(context.destination);
    osc.start(now + start);
    osc.stop(now + start + duration + 0.05);
  }
}
