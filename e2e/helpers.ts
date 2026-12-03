import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, type Page } from "@playwright/test";

/**
 * Üretim landing'inin (`/` → `TechnicalLanding`) gerçekten yayınladığı çapalar.
 * `TechnicalHeader` bu altısına link verir; `sss` ayrıca footer'dan hedeflenir.
 * Doğrulama: `e2e/landing/landing-anchors.spec.ts` bu listeyi DOM'a karşı ve
 * header linklerine karşı çift yönlü sınar.
 */
/* UX01 (package 7): the landing's reading order changed — NEXUS now
   follows the quality and reference bands. */
export const LANDING_SCENE_IDS = [
  "surec",
  "projeler",
  "sektorler",
  "kalite",
  "nexus",
  "sss",
  "iletisim",
] as const;

export async function settleRendering(page: Page) {
  await page.evaluate(async () => {
    await document.fonts?.ready;
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
    });
  });
}

/**
 * Uses a real keyboard scroll command and waits until the document reaches its
 * natural bottom. Programmatic scrollIntoView is deliberately not used here so a
 * sticky or pinned trap cannot be hidden by the helper.
 */
export async function fullScrollToBottom(page: Page) {
  const pressEndAndMeasure = async () => {
    await page.keyboard.press("End");
    await settleRendering(page);
    return page.evaluate(() => {
      const root = document.documentElement;
      return Math.ceil(window.scrollY + window.innerHeight) >= root.scrollHeight - 2;
    });
  };

  // Fonts and lazy media can grow the document after the first End key. Keep
  // using the real keyboard command until the natural bottom stabilizes.
  await expect.poll(pressEndAndMeasure, {
    timeout: 15_000,
    intervals: [100, 250, 500],
  }).toBe(true);
  await settleRendering(page);
  await expect.poll(pressEndAndMeasure, {
    timeout: 15_000,
    intervals: [100, 250, 500],
  }).toBe(true);
}

/**
 * Verifies that a real End-key journey reaches the footer bottom bar.
 */
export async function revealFooterCopyright(page: Page) {
  await fullScrollToBottom(page);
  const copyright = page.getByRole("contentinfo").getByText(/©\s*\d{4}\s+MAS\s+TECHNIC/);
  await expect(copyright).toBeVisible();
  return copyright;
}

/**
 * `path` neyse ona gider. Burada bir zamanlar `path === "/" ? "/legacy-landing"`
 * yeniden yazımı vardı; bütün landing regresyonunu sessizce dev-only bir rotaya
 * yönlendiriyor ve gerçek ana sayfa hakkında hiçbir şey söylemiyordu
 * (`reports/baseline/known-blockers.md` B02). `/` artık `/` demektir.
 */
/** C2 — a prerendered page is on screen before the app owns it, and the app
    replaces that DOM when it adopts the page: anything a spec plants, fills
    or clicks before then is lost. Specs that navigate with a bare
    `page.goto` and then touch the DOM wait here first. */
export async function waitForApp(page: Page) {
  await page.waitForFunction(() => document.documentElement.hasAttribute("data-app-ready"), undefined, { timeout: 20_000 });
}

export async function gotoAndSettle(page: Page, path: string) {
  await page.goto(path, { waitUntil: "domcontentloaded" });
  await expect(page.locator("#root")).toBeVisible();
  await page.locator("body").waitFor({ state: "visible" });
  /* Wait for the ROUTE, not only the root: routes are lazy chunks, and under
     load a spec could read the DOM while the route loader was still up — 0
     rail labels, a null header box, an empty menu list (four regression
     flakes, all the same race). Every page renders a `<main>`; the shell's
     error state counts as rendered. Best-effort with a ceiling, so a surface
     without either still reaches the spec's own assertions. */
  await page
    .waitForFunction(
      () => !document.querySelector('[data-shell-state="loading"]')
        && !!document.querySelector('main, [data-shell-state="error"]'),
      undefined,
      { timeout: 10_000 },
    )
    .catch(() => { /* the spec's own assertions report what is missing */ });
  /* C2 — a prerendered page is readable before the app owns it; buttons in
     the static snapshot have no handlers yet. Interactions wait for the app. */
  await page
    .waitForFunction(() => document.documentElement.hasAttribute("data-app-ready"), undefined, { timeout: 15_000 })
    .catch(() => { /* a spec asserting the static page itself reports that */ });
  // Persistent analytics/realtime connections make networkidle nondeterministic.
  // Font readiness plus two paint frames is a bounded visual readiness contract.
  await settleRendering(page);
}

/** Üretim landing'inin (`/`) yerleşim hazırlığı. */
export async function landingReady(page: Page) {
  await expect(page.getByTestId("technical-landing-root")).toBeVisible({ timeout: 20_000 });
  await expect(page.locator("main#main-content")).toBeVisible({ timeout: 20_000 });
  await expect(page.getByTestId("technical-hero-title")).toBeVisible({ timeout: 20_000 });
  for (const id of LANDING_SCENE_IDS) {
    await expect(page.locator(`#${id}`), `${id} anchor must exist exactly once`).toHaveCount(1);
  }
  await waitForHeroShellTeardown(page);
  await settleRendering(page);
}

/**
 * `index.html` giriş sekansının devir sözleşmesi: sekans bitince `#hero-shell`
 * DOM'dan kalkar ve `<html data-intro-active>` geride kalmaz. Tavan süre
 * `src/lib/hero-shell.ts` içindeki 7000 ms güvenlik ağıdır.
 */
export async function waitForHeroShellTeardown(page: Page) {
  await expect
    .poll(
      () => page.evaluate(() => ({
        shell: document.getElementById("hero-shell") !== null,
        introActive: document.documentElement.hasAttribute("data-intro-active"),
      })),
      { timeout: 12_000, intervals: [100, 250, 500] },
    )
    .toEqual({ shell: false, introActive: false });
}

export function isReducedMotionAuditViewport(page: Page) {
  const viewport = page.viewportSize();
  return (viewport?.width === 375 && viewport.height === 812)
    || (viewport?.width === 1440 && viewport.height === 900);
}

export async function expectLocatorUnobscured(locator: Locator, label: string) {
  await locator.page().evaluate(async () => {
    await document.fonts?.ready;
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
    });
  });
  await expect(locator, `${label} must be visible`).toBeVisible();

  const hitTest = await locator.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    const left = Math.max(0, rect.left);
    const right = Math.min(window.innerWidth, rect.right);
    const top = Math.max(0, rect.top);
    const bottom = Math.min(window.innerHeight, rect.bottom);
    if (right <= left || bottom <= top) {
      return { inViewport: false, fullyInViewport: false, unobscured: false, blockers: [] };
    }

    const insetX = Math.min(3, Math.max(1, (right - left) / 4));
    const insetY = Math.min(3, Math.max(1, (bottom - top) / 4));
    const points = [
      [left + (right - left) / 2, top + (bottom - top) / 2],
      [left + insetX, top + insetY],
      [right - insetX, top + insetY],
      [left + insetX, bottom - insetY],
      [right - insetX, bottom - insetY],
    ];
    const hits = points.map(([x, y]) => document.elementFromPoint(x, y));
    const blockers = hits
      .filter((hit) => !hit || (hit !== element && !element.contains(hit)))
      .map((hit) => hit instanceof HTMLElement ? `${hit.tagName}.${hit.className}` : "unknown")
      .filter((value, index, values) => values.indexOf(value) === index);
    return {
      inViewport: true,
      fullyInViewport: rect.left >= -1 && rect.right <= window.innerWidth + 1
        && rect.top >= -1 && rect.bottom <= window.innerHeight + 1,
      unobscured: blockers.length === 0,
      blockers,
    };
  });

  expect(hitTest.inViewport, `${label} must intersect the viewport`).toBe(true);
  expect(hitTest.fullyInViewport, `${label} must be fully contained in the viewport`).toBe(true);
  expect(hitTest.unobscured, `${label} is obscured by ${hitTest.blockers?.join(", ") ?? "an unknown layer"}`).toBe(true);
}

/**
 * Altın görüntü için belirlenimli sayfa durumu.
 *
 * ÖLÇÜLEN KUSUR: `loading="lazy"` görsellerin yükleme durumu koşudan koşuya
 * değişiyordu. Aynı önizleme sunucusuna karşı arka arkaya iki yüklemede beş
 * sektör/kalite görselinden bazıları `complete: true`, bazıları `complete:
 * false` ölçüldü. `img.loading = "eager"` + `decode()` bunu kapatmıyor:
 * `decode()` henüz `currentSrc` almamış bir görselde hemen döner. Sonuç,
 * `toHaveScreenshot` içinde gerçek bir yapısal fark olmadan kırmızıya düşen
 * kararsız bir altın karşılaştırmaydı.
 *
 * Çözüm tolerans gevşetmek DEĞİL, yakalamayı belirlenimli kılmaktır:
 * belge bir kez baştan sona gezilir (lazy yükleme tetiklenir), başa dönülür,
 * ardından HER görselin gerçekten tamamlanması beklenir.
 */
export async function freezeVisualState(page: Page) {
  /* `content-visibility: visible` — the landing skips layout and paint of
     off-screen bands outside the rich profile (`landing-aa.css`, a first-
     render performance measure). A full-page capture does not make skipped
     content render, so without this the far bands come out blank (measured:
     08 and 09 empty at visual-768). A reader never sees that state — a band
     renders before it reaches the viewport — so the golden pins the fully
     rendered sheet, which is the design under test.
     The band leads (`landing-acts.css`) need nothing here: visual projects
     run under reduced motion, where a lead draws its ramp at rest; the
     running ramp is asserted in `e2e/landing/landing-acts.spec.ts`. */
  await page.addStyleTag({
    content: `
      *, *::before, *::after {
        animation-play-state: paused !important;
        transition-duration: 0s !important;
        scroll-behavior: auto !important;
        caret-color: transparent !important;
      }
      .tl-band { content-visibility: visible !important; }
    `,
  });

  // 1) Gerçek bir gezinme lazy yüklemeyi tetikler; sonra başa dönülür.
  await page.evaluate(async () => {
    document.querySelectorAll("img").forEach((img) => { img.loading = "eager"; });
    const step = Math.max(200, window.innerHeight);
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    }
    window.scrollTo(0, 0);
  });

  // 2) Her görsel gerçekten tamamlanmalı. Beklenti burada patlarsa bu bir
  //    varlık hatasıdır ve öyle raporlanmalıdır — sessizce yutulmaz.
  await page.waitForFunction(
    () => [...document.images].every((img) => img.complete && img.naturalWidth > 0),
    undefined,
    { timeout: 30_000 },
  );

  // 3) Kod çözme, medya duraklatma ve yazı tipi hazırlığı.
  await page.evaluate(async () => {
    await Promise.all([...document.images].map((img) => img.decode().catch(() => undefined)));
    document.querySelectorAll("video").forEach((video) => { video.pause(); video.currentTime = 0; });
    window.scrollTo(0, 0);
    await document.fonts?.ready;
    await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
  });
}

/**
 * Yatay taşma ölçümü. Ölçüm belge düzeyindedir: bir bant kendi içinde kaydırma
 * yapabilir, ama belgenin kendisi yatayda büyümemelidir.
 */
export async function measureHorizontalOverflow(page: Page) {
  return page.evaluate(() =>
    document.documentElement.scrollWidth - document.documentElement.clientWidth);
}

/**
 * Serious and critical axe violations on the landing. Axe judges contrast against
 * what it finds under the text, and the live ground is a fixed layer that stands
 * only under what is on screen, so a band below the fold would be judged against
 * the wrong tone. Contrast is therefore measured in the gate's fallback, where
 * each band paints its own reading tone and reads its scheme (the ground's
 * `@supports` block is removed for that pass, SANAT-YONU §2.4), under reduced
 * motion; every other rule on the page as it runs. The ink states on the live
 * ground are `ground-state.spec.ts`'s to measure.
 */
export async function landingAxeViolations(page: Page, scope?: string) {
  const blocking = (violations: { id: string; impact?: string | null; nodes: { target: unknown[] }[] }[]) => violations
    .filter((violation) => violation.impact === "serious" || violation.impact === "critical")
    .map((violation) => ({ id: violation.id, impact: violation.impact, nodes: violation.nodes.map((node) => node.target.join(" ")) }));
  /* Once down the page, for the one-way reveals and the skipped bands. */
  const walk = async () => {
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < height; y += 500) {
      await page.evaluate(async (top) => {
        const lenis = (window as unknown as { __lenis?: { resize?: () => void; scrollTo: (y: number, o: object) => void } }).__lenis;
        if (lenis) { lenis.resize?.(); lenis.scrollTo(top, { immediate: true, force: true }); } else window.scrollTo(0, top);
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      }, y);
      await page.waitForTimeout(60);
    }
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(1200);
  };
  const axe = () => (scope ? new AxeBuilder({ page }).include(scope) : new AxeBuilder({ page }));

  await walk();
  const found = blocking((await axe().disableRules(["color-contrast"]).analyze()).violations);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await walk();
  await page.evaluate(() => {
    const strip = (owner: CSSStyleSheet | CSSGroupingRule) => {
      for (let i = owner.cssRules.length - 1; i >= 0; i -= 1) {
        const rule = owner.cssRules[i];
        if (rule instanceof CSSSupportsRule && rule.conditionText.includes("timeline-scope")) owner.deleteRule(i);
        else if (rule instanceof CSSGroupingRule) strip(rule);
      }
    };
    for (const sheet of document.styleSheets) {
      try { strip(sheet); } catch { /* a sheet from another origin has no rules to read */ }
    }
  });
  found.push(...blocking((await axe().withRules(["color-contrast"]).analyze()).violations));
  await page.emulateMedia({ reducedMotion: "no-preference" });
  return found;
}
