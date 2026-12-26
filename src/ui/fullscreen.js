// Solitary Warden — Full Screen for browsers that can't install the game as a full-screen app.
// Amazon Silk on Kindle Fire tablets keeps its address bar and tabs even after "Add to Home screen",
// so the game asks the browser for real full screen (the Fullscreen API) on the player's tap.
// The choice lives in its own localStorage key so saves and options stay exactly as they were.

const PREF_KEY = 'solutide_fullscreen_pref'; // 'on' | 'off' (absent → device default)
let leavingOnPurpose = false;
let armedForNextTap = false;

export function isStandaloneApp() {
  if (typeof window === 'undefined') return false;
  const mm = (q) => window.matchMedia?.(q)?.matches;
  // (display-mode: fullscreen) also matches while the Fullscreen API is active in a normal tab,
  // so it only counts as an installed app when the page isn't using the API itself.
  return Boolean(
    mm('(display-mode: standalone)') ||
      window.navigator?.standalone ||
      (mm('(display-mode: fullscreen)') && !isFullscreen())
  );
}

export function isSilkBrowser() {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /\bSilk\//.test(ua) || /\bKF[A-Z]{2,6}\b/.test(ua);
}

export function canUseFullscreen() {
  if (typeof document === 'undefined') return false;
  const el = document.documentElement;
  return Boolean(
    (document.fullscreenEnabled || document.webkitFullscreenEnabled) &&
      (el.requestFullscreen || el.webkitRequestFullscreen)
  );
}

export function isFullscreen() {
  if (typeof document === 'undefined') return false;
  return Boolean(document.fullscreenElement || document.webkitFullscreenElement);
}

function readPref() {
  try {
    return localStorage.getItem(PREF_KEY);
  } catch {
    return null;
  }
}

function writePref(on) {
  try {
    localStorage.setItem(PREF_KEY, on ? 'on' : 'off');
  } catch {
    /* storage unavailable: the switch still works for this visit */
  }
}

/** True when the game should go full screen on the player's next tap. */
export function prefersFullscreen() {
  if (!canUseFullscreen() || isStandaloneApp()) return false;
  const pref = readPref();
  if (pref === 'on') return true;
  if (pref === 'off') return false;
  return isSilkBrowser(); // Kindle Fire: on by default, since Silk can't install a full-screen app
}

/** Must be called from inside a tap/click handler (browsers only allow full screen on a gesture). */
export function enterFullscreen() {
  if (!canUseFullscreen() || isFullscreen()) return Promise.resolve(false);
  const el = document.documentElement;
  try {
    const req = el.requestFullscreen
      ? el.requestFullscreen({ navigationUI: 'hide' })
      : el.webkitRequestFullscreen();
    return Promise.resolve(req)
      .then(() => true)
      .catch(() => false);
  } catch {
    return Promise.resolve(false);
  }
}

export function exitFullscreen() {
  if (!isFullscreen()) return Promise.resolve(false);
  leavingOnPurpose = true;
  try {
    const res = document.exitFullscreen ? document.exitFullscreen() : document.webkitExitFullscreen();
    return Promise.resolve(res)
      .then(() => true)
      .catch(() => false);
  } catch {
    return Promise.resolve(false);
  }
}

/** The Options switch: turns the preference on/off and acts on it right away (called on a tap). */
export function setFullscreenPreference(on) {
  writePref(on);
  return on ? enterFullscreen() : exitFullscreen();
}

/**
 * Wires full screen into the page: re-enters on the next tap after a reload while the preference
 * is on, and turns the preference off when the player leaves full screen with the system Back key.
 * onChange(isFullscreenNow) lets the Options switch follow along.
 */
export function installFullscreen(onChange) {
  if (typeof document === 'undefined' || !canUseFullscreen()) return;

  const handleChange = () => {
    const now = isFullscreen();
    if (!now && !leavingOnPurpose && readPref() !== 'off' && prefersFullscreen()) {
      // The player backed out of full screen themselves: respect it until they switch it on again.
      writePref(false);
    }
    leavingOnPurpose = false;
    onChange?.(now);
  };
  document.addEventListener('fullscreenchange', handleChange);
  document.addEventListener('webkitfullscreenchange', handleChange);

  const onTap = () => {
    if (!armedForNextTap) return;
    armedForNextTap = false;
    if (prefersFullscreen() && !isFullscreen()) enterFullscreen();
  };
  armedForNextTap = true;
  // pointerup/click count as a user gesture for the Fullscreen API.
  document.addEventListener('click', onTap, { capture: true });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && !isFullscreen()) armedForNextTap = true;
  });
}
