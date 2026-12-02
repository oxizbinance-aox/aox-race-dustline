// The best lap persists in localStorage and shows on the title screen.
// Guarded: a blocked or headless storage simply means no persistence.

const KEY = 'dustline-grand-prix-best-lap';

export function loadBestLap() {
  try {
    const raw = window.localStorage.getItem(KEY);
    const value = raw === null ? null : Number(raw);
    return Number.isFinite(value) && value > 0 ? value : null;
  } catch {
    return null;
  }
}

export function saveBestLap(seconds) {
  try {
    window.localStorage.setItem(KEY, String(seconds));
  } catch {
    // Storage unavailable: the lap is still shown this session.
  }
}
