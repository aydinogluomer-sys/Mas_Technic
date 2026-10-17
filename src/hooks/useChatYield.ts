import { useEffect, useState } from "react";

/**
 * Below 768px the chat launcher sits over the lower part of the screen, which
 * is exactly where the footer's conversion buttons pass while scrolling. It
 * steps aside while that row is on screen (same as on footer focus, which
 * `shell.css` handles), so it never covers "Hemen Teklif Al" / "Bize Ulaşın".
 *
 * Shared by the static launcher (`ChatLauncher`) and the chat itself, so the
 * launcher behaves identically before and after the chat chunk arrives.
 */
export function useChatYield(pathname: string): boolean {
  const [yieldToFooter, setYieldToFooter] = useState(false);
  useEffect(() => {
    let observer: IntersectionObserver | null = null;
    let tries = 0;
    let timer = 0;
    const attach = () => {
      const target = document.querySelector(".shell-footer-actions");
      if (!target) {
        if (tries++ < 20) timer = window.setTimeout(attach, 250);
        return;
      }
      observer = new IntersectionObserver(([entry]) => {
        setYieldToFooter(entry.isIntersecting && window.innerWidth < 768);
      });
      observer.observe(target);
    };
    setYieldToFooter(false);
    attach();
    return () => { window.clearTimeout(timer); observer?.disconnect(); };
  }, [pathname]);
  return yieldToFooter;
}
