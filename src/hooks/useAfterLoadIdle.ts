import { useEffect, useState } from "react";

/**
 * `true` once the document has fired `load` and the browser has had an idle
 * slice after it (or `timeout` ms have passed). For chrome that must exist on
 * every route but is never needed for the first paint: mounting it here keeps
 * its chunk out of the window every performance budget is written against
 * (static closure + requests issued before `load`).
 */
export function useAfterLoadIdle(timeout = 2000): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let idleId = 0;
    let timer = 0;
    const settle = () => {
      const idle = window.requestIdleCallback;
      if (typeof idle === "function") idleId = idle(() => setReady(true), { timeout });
      else timer = window.setTimeout(() => setReady(true), 200);
    };
    if (document.readyState === "complete") settle();
    else window.addEventListener("load", settle, { once: true });
    return () => {
      window.removeEventListener("load", settle);
      if (idleId && typeof window.cancelIdleCallback === "function") window.cancelIdleCallback(idleId);
      window.clearTimeout(timer);
    };
  }, [timeout]);
  return ready;
}
