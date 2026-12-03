import { useEffect, useLayoutEffect, useRef } from "react";
import { PageShell } from "@/components/shell/PageShell";
import { TechnicalHero } from "./TechnicalHero";
import { ProofStrip } from "./ProofStrip";
import { MeasuredProjects, NexusEvidence, TechnicalProcess } from "./ProcessNexusProjects";
import { FaqSection, MeasurementManifesto, QualityFile, ReferenceBand, RfqSection, TechnicalSectors } from "./FinalSections";
import { MarqueeBand } from "./MarqueeBand";
import { RailInstrument } from "./RailInstrument";
import { LandingGround } from "./LandingGround";
import { startGroundState } from "./ground-state";
import { useAaRichProfile } from "./aa-profile";
import "@/styles/technical-landing.css";
import "@/styles/reference-polish.css";
import "@/styles/landing-aa.css";
import "@/styles/landing-acts.css";
import "@/styles/landing-tones.css";
import { useTechnicalLandingMotion } from "@/hooks/useTechnicalLandingMotion";
import { whenIntroDone } from "@/lib/hero-shell";

/**
 * Geliştirme-yalnız master ızgara bindirmesi.
 *
 * `import.meta.env.DEV` üretimde derleme zamanı sabiti `false` olduğu için bu
 * üçlü ifade ölü bir dal bırakır: Rollup ne dinamik import’u ne de bindirme
 * bileşenini/CSS’ini `dist/` içine alır. `src/routes/DevRoutes.tsx` ile aynı
 * desen. Aç/kapa: CTRL+ALT+G.
 */

/**
 * The A-A layer’s JavaScript, for the rich profile only (`aa-profile.ts`).
 *
 * Requested after the entry cover has handed off and the browser has had an
 * idle slice, so it never competes with the first paint and is outside the
 * first-visit budget window by construction (`scripts/check-landing-bundle.mjs`
 * lists it as a dynamic edge). Until it arrives the sticky hero simply shows
 * the uncut part; when it arrives ScrollTrigger reads the current scroll
 * position, so nothing has to "catch up" visibly.
 */
function useLandingRich(rootRef: React.RefObject<HTMLElement>, enabled: boolean) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root || !enabled) return;
    let cancelled = false;
    let stop: (() => void) | undefined;
    let idleId = 0;
    const cancelIntro = whenIntroDone(() => {
      const start = () => {
        void import("./rich/landingRich").then(({ startLandingRich }) => {
          if (!cancelled) stop = startLandingRich(root);
        });
      };
      const idle = window.requestIdleCallback;
      if (typeof idle === "function") idleId = idle(start, { timeout: 1200 });
      else idleId = window.setTimeout(start, 200);
    });
    return () => {
      cancelled = true;
      cancelIntro();
      if (typeof window.cancelIdleCallback === "function") window.cancelIdleCallback(idleId);
      window.clearTimeout(idleId);
      stop?.();
    };
  }, [rootRef, enabled]);
}

/**
 * The landing is now a PAGE INSIDE THE SHELL, not its own shell.
 *
 * It used to own the sheet, the `<main>`, the navigation mount and its own
 * footer, which is exactly why `/` and every inner page ended up in different
 * visual worlds (`reports/baseline/shell-inventory.md` §5). `PageShell` owns
 * all four now; this file composes bands 02–13 and nothing else.
 *
 * `layout="bands"` keeps `<main>` a plain block: every child here is already a
 * band with its own rail and master columns, so the shell must not add a
 * second grid on top. `className="tl-root"` and `rootRef` keep the landing’s
 * motion layer attached to the same element it always was — every
 * `.tl-root[data-motion="ready"]` rule still applies, including the footer’s,
 * because the footer is still a descendant of this root.
 */
export function TechnicalLanding() {
  const rootRef = useRef<HTMLDivElement>(null);
  const rich = useAaRichProfile();
  useTechnicalLandingMotion(rootRef);
  useLandingRich(rootRef, rich);

  /* `data-intro="done"` releases the hero’s paused G1 entrance and the
     instrument’s pen-down (`landing-aa.css`) once the entry cover has gone. */
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    return whenIntroDone(() => { root.dataset.intro = "done"; });
  }, []);

  /* The ground's steps and the bands' ink (`ground-state.ts`, SANAT-YONU §2.4):
     observers and one style read, no layout read; nothing runs where scroll
     timelines are missing. */
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    return startGroundState(root);
  }, []);

  /* '/' has no grain (SANAT-YONU §2.6, K-050). The grain is `body::after`
     (`src/index.css`), outside this root, and a `body:has(.tl-root)` rule would
     arm :has() on the element that holds the whole page (motion-grammar). The
     page says it is here once, on <body>, before its first paint, and takes it
     back when it leaves (`landing-tones.css`). Not on <html>: K-050, b6aa157. */
  useLayoutEffect(() => {
    const body = document.body;
    body.setAttribute("data-landing", "");
    return () => body.removeAttribute("data-landing");
  }, []);

  return (
    <PageShell
      surface="graphite"
      tone="dark"
      layout="bands"
      className="tl-root"
      rootRef={rootRef}
      testId="technical-landing-root"
      footerNo="14"
      layers={(
        <>
          <LandingGround />
          {rich && <RailInstrument />}
        </>
      )}
    >
      {/* R1 (owner, 5 Oct) — the reference bands of 2 Oct are back (marquee,
          process photo, manifesto, the six-card quality frame, the closing
          conversion band); the NEXUS five-step demo keeps its place after
          the references, at the owner's choice. */}
      <TechnicalHero />
      <ProofStrip />
      <MarqueeBand />
      <TechnicalProcess />
      <MeasuredProjects />
      <TechnicalSectors />
      <MeasurementManifesto />
      <QualityFile />
      <ReferenceBand />
      <NexusEvidence />
      <FaqSection />
      <RfqSection />
    </PageShell>
  );
}
