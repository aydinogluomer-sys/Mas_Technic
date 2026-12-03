/**
 * `#hero-shell` yaşam döngüsü — tek kaynak.
 *
 * A-A REDESIGN (2026-10): the shell is no longer the "Precision Born"
 * sequence. It is the ENTRY COVER: a graphite sheet that paints the hero's
 * photograph from static HTML at first byte, at the place the React hero
 * will paint it. On a 4×-throttled phone React needs ~5 s to render the hero
 * (`reports/performance/landing-before-2026-10-18.md`: LCP 5.9 s); the cover
 * makes the same picture the page's largest paint at download time instead.
 *
 * The cover holds until the React hero has painted (`mas:hero-painted`, see
 * `useHeroPaintedSignal`) and the fonts are ready (capped), then cross-fades
 * and publishes `mas:intro-done`, exactly as the old sequence did, so every
 * consumer of that contract — the Suspense fallback suppression, the Header
 * deep-link ladder, the landing's motion switchboard — keeps working.
 *
 * Bu modül teardown'u üretim yüzeyinin sahiplendiği tek yere taşır ve üç
 * durumu da garanti eder:
 *   1. kapak hiç kurulmadıysa (landing dışı rota) → anında kaldır,
 *   2. kapak kurulduysa → `mas:intro-done` ile kaldır,
 *   3. olay hiç gelmezse → zaman aşımı ağıyla yine kaldır.
 */

export const HERO_SHELL_ID = "hero-shell";
export const INTRO_DONE_EVENT = "mas:intro-done";
/** Dispatched by the React hero two frames after it mounts. */
export const HERO_PAINTED_EVENT = "mas:hero-painted";

const INTRO_ACTIVE_ATTR = "data-intro-active";
const INTRO_ATTR = "data-intro";

/**
 * The cover's own ceiling in `index.html` is 6000 ms (+ a 350 ms fade). If the
 * event still never arrives, the shell is removed unconditionally after this.
 */
export const HERO_SHELL_TEARDOWN_FALLBACK_MS = 7000;

/** Kapak gerçekten ekranda mı? (Elemanın sadece var olması yetmez.) */
export function isHeroIntroActive(): boolean {
  if (typeof document === "undefined") return false;
  const shell = document.getElementById(HERO_SHELL_ID);
  if (!shell || !shell.hasAttribute(INTRO_ATTR)) return false;
  return document.documentElement.hasAttribute(INTRO_ACTIVE_ATTR);
}

/** Shell'i ve geride kalan intro durumunu DOM'dan kaldırır. Idempotent. */
export function removeHeroShell(): void {
  if (typeof document === "undefined") return;
  document.getElementById(HERO_SHELL_ID)?.remove();
  document.documentElement.removeAttribute(INTRO_ACTIVE_ATTR);
}

/**
 * Calls `callback` once the entry cover has handed off (immediately when no
 * cover is active). Returns a canceller.
 */
export function whenIntroDone(callback: () => void): () => void {
  if (typeof document === "undefined") return () => {};
  if (!isHeroIntroActive()) {
    callback();
    return () => {};
  }
  let done = false;
  const run = () => {
    if (done) return;
    done = true;
    document.removeEventListener(INTRO_DONE_EVENT, run);
    window.clearTimeout(timer);
    callback();
  };
  document.addEventListener(INTRO_DONE_EVENT, run);
  const timer = window.setTimeout(run, HERO_SHELL_TEARDOWN_FALLBACK_MS);
  return () => {
    done = true;
    document.removeEventListener(INTRO_DONE_EVENT, run);
    window.clearTimeout(timer);
  };
}

/**
 * Teardown'u kurar. `src/main.tsx` içinden, React render edilmeden önce bir
 * kez çağrılır. Dönen fonksiyon dinleyicileri söker (test/HMR için).
 */
export function installHeroShellTeardown(): () => void {
  if (typeof document === "undefined") return () => {};

  const shell = document.getElementById(HERO_SHELL_ID);
  if (!shell) {
    document.documentElement.removeAttribute(INTRO_ACTIVE_ATTR);
    return () => {};
  }

  // Kapak hiç kurulmadı: landing dışı rota. Shell'in bekleyecek bir devri yok.
  if (!shell.hasAttribute(INTRO_ATTR)) {
    removeHeroShell();
    return () => {};
  }

  let settled = false;
  const finish = () => {
    if (settled) return;
    settled = true;
    document.removeEventListener(INTRO_DONE_EVENT, finish);
    window.clearTimeout(timer);
    removeHeroShell();
  };

  // Yarış koşulu ağı: olay bu modül değerlendirilmeden önce yayınlandıysa
  // `data-intro-active` çoktan kalkmış olur.
  if (!document.documentElement.hasAttribute(INTRO_ACTIVE_ATTR)) {
    removeHeroShell();
    return () => {};
  }

  document.addEventListener(INTRO_DONE_EVENT, finish);
  const timer = window.setTimeout(finish, HERO_SHELL_TEARDOWN_FALLBACK_MS);

  return () => {
    document.removeEventListener(INTRO_DONE_EVENT, finish);
    window.clearTimeout(timer);
  };
}
