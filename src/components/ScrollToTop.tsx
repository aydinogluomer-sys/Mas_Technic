import { useLayoutEffect } from "react";
import { useLocation } from "react-router-dom";

/* ══════════════════════════════════════════════════════════════════════════
   FRAGMENT-AWARE SCROLL RESET — PHASE 09b-2 ITEM 5, BOUND FIXED IN 09b-3

   Without a hash: reset to the top on every route change (the pre-09b-2
   behaviour). With a hash: land on the clause it names, on both entry paths.

     full navigation  routes are `lazy()`, so the clause element does not
                      exist when the browser resolves the fragment; the
                      native scroll is a no-op and nothing retries it.
     SPA click        react-router pushes history; the browser never performs
                      a fragment scroll for a pushState at all.

   The target is therefore awaited, not polled. A `MutationObserver` on
   `document.body` lands the reader the moment the element appears, and a
   wall-clock cap falls back to the top if it never does — a hash naming
   nothing must not leave the reader at the previous route's offset.

   09b-3 replaced a 90-frame `requestAnimationFrame` poll: a frame count is a
   clock in disguise, and at 4× CPU the lazy chunk had not rendered the target
   before it ran out. The observer is bound by the event, not by time.

   Lenis owns the scroll position on desktop outside `prefers-reduced-motion`
   (`window.__lenis`), and a native `scrollIntoView()` under it is corrected
   back on the next frame — so landings go through Lenis with
   `{ immediate: true }`: a navigation landing, not a gesture.
   ══════════════════════════════════════════════════════════════════════════ */

/** Wall-clock cap for a hash whose target never appears. Generous by design:
 *  it is a fallback for a missing element, not a budget for a slow chunk. */
const HASH_SETTLE_TIMEOUT_MS = 8000;

export const ScrollToTop = () => {
  const { pathname, hash } = useLocation();

  useLayoutEffect(() => {
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }
    document.documentElement.style.scrollBehavior = "auto";
    document.body.style.overflow = "";

    /* `force`: a link out of the open menu gets here with Lenis still stopped,
       and a stopped Lenis ignores a plain `scrollTo`. The menu's release runs
       after this effect and restarts it. */
    const toTop = () => {
      if (window.__lenis) {
        window.__lenis.scrollTo(0, { immediate: true, force: true });
      } else {
        window.scrollTo(0, 0);
      }
    };

    /* A malformed escape (`#%`, `#%E0%A4`) makes `decodeURIComponent` throw,
       and this component sits outside the route boundary — so it is treated
       as a fragment with no target instead of taking the whole site down. */
    let targetId = "";
    try {
      targetId = hash ? decodeURIComponent(hash.slice(1)) : "";
    } catch {
      targetId = "";
    }

    if (!targetId) {
      toTop();
      const frame = requestAnimationFrame(() => window.scrollTo(0, 0));
      return () => cancelAnimationFrame(frame);
    }

    /* THE LANDING IS RE-TAKEN WHILE THE PAGE SETTLES (2026-10-30). The page
       keeps moving under a landing for a moment: the bands above the target
       render as the viewport nears them (`content-visibility: auto`) and
       leave their placeholder height for their real one, a lead's stack
       takes its measured size, a face arrives. Scroll anchoring cannot hold
       the target — its first content is a line in transform, a suppression
       trigger — so measured on a phone a landing on `#sss` stood 316px past
       the band's top a moment later. Every change of the page's height
       re-takes the landing, for two seconds, and the reader's first gesture
       ends it: a navigation landing, never a fight over the wheel. */
    let settle: (() => void) | null = null;
    const land = (target: HTMLElement) => {
      const go = () => {
        if (window.__lenis) {
          /* The lazy route has just grown the page and Lenis reads the
             document's size only after its own debounce: a scrollTo past its
             stale limit is clamped to that limit (measured: the clause stayed
             3 077px down for the whole wait). Its limit is refreshed first. */
          window.__lenis.resize();
          window.__lenis.scrollTo(target, { immediate: true });
        } else {
          target.scrollIntoView();
        }
      };
      go();
      settle?.();
      const observer = new ResizeObserver(() => go());
      observer.observe(document.body);
      const stop = () => {
        observer.disconnect();
        window.clearTimeout(timer);
        window.removeEventListener("wheel", stop);
        window.removeEventListener("touchstart", stop);
        window.removeEventListener("keydown", stop);
        settle = null;
      };
      const timer = window.setTimeout(stop, 2000);
      window.addEventListener("wheel", stop, { passive: true });
      window.addEventListener("touchstart", stop, { passive: true });
      window.addEventListener("keydown", stop);
      settle = stop;
    };

    const tryLand = (): boolean => {
      const target = document.getElementById(targetId);
      if (!target) return false;
      land(target);
      return true;
    };

    if (tryLand()) return () => settle?.();

    let observer: MutationObserver | null = null;
    let timer = 0;
    const cleanup = () => {
      observer?.disconnect();
      observer = null;
      window.clearTimeout(timer);
    };

    observer = new MutationObserver(() => {
      if (tryLand()) cleanup();
    });
    observer.observe(document.body, { childList: true, subtree: true });
    timer = window.setTimeout(() => {
      cleanup();
      toTop();
    }, HASH_SETTLE_TIMEOUT_MS);

    return () => {
      cleanup();
      settle?.();
    };
  }, [pathname, hash]);

  return null;
};
