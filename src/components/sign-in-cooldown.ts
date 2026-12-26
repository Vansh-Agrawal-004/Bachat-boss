const storageKey = "bb.signin.retryAt";
const changed = "bb:signin-cooldown";
let fallbackDeadline = 0;
export function remainingSeconds(deadline: number, now: number) {
  return Math.max(0, Math.ceil((deadline - now) / 1000));
}
export function cooldownSnapshot() {
  let deadline = fallbackDeadline;
  try {
    const stored = Number(window.localStorage.getItem(storageKey));
    if (Number.isFinite(stored)) deadline = Math.max(deadline, stored);
  } catch {
    /* private browsing may disable storage */
  }
  return remainingSeconds(deadline, Date.now());
}
export function storeSignInCooldown(seconds: number) {
  const bounded = Number.isFinite(seconds)
    ? Math.max(1, Math.min(3600, seconds))
    : 60;
  fallbackDeadline = Date.now() + bounded * 1000;
  try {
    window.localStorage.setItem(storageKey, String(fallbackDeadline));
  } catch {
    /* in-memory countdown still works */
  }
  window.dispatchEvent(new Event(changed));
}
export function subscribeCooldown(callback: () => void) {
  const timer = window.setInterval(callback, 1000);
  window.addEventListener("storage", callback);
  window.addEventListener(changed, callback);
  return () => {
    window.clearInterval(timer);
    window.removeEventListener("storage", callback);
    window.removeEventListener(changed, callback);
  };
}
export const serverCooldown = () => 0;
export function formatCountdown(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
