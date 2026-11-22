import { expect, test, type Page } from "@playwright/test";
import { gotoAndSettle, landingReady } from "../helpers";
import { HEX, contrast, gated, groundNow, simulateNoGate, stripTimelineRules, type Rgb } from "./ground-helpers";

/* The landing's six tones (`src/styles/landing-tones.css`): one rise and one
   descent, a band takes a scheme and nothing else, and no other tone exists.
   Each band's reading tone (SANAT-YONU §2.4): 02 0B · 03–04 1A · 05–07 33 ·
   08 6B · 09 D9 · 10–11 FF · 12–13 D9 · 14 0B. While scroll timelines run the
   tone stands behind the bands in the fixed ground (seven opaque layers; the
   state machine is `ground-state.spec.ts`'s); without them each band paints
   its own tone (the gate's fallback, simulated here). */

const BANDS: { band: string; ground: string; ink: string; tone: "dark" | "light" }[] = [
  { band: ".tl-hero", ground: "#0b0b0b", ink: "#ffffff", tone: "dark" },
  { band: ".tl-proof", ground: "#1a1a1a", ink: "#ffffff", tone: "dark" },
  { band: ".tl-marquee", ground: "#1a1a1a", ink: "#ffffff", tone: "dark" },
  { band: ".tl-process", ground: "#333333", ink: "#ffffff", tone: "dark" },
  { band: ".tl-nexus", ground: "#333333", ink: "#ffffff", tone: "dark" },
  { band: ".tl-projects", ground: "#333333", ink: "#ffffff", tone: "dark" },
  { band: ".tl-sectors", ground: "#6b6b6b", ink: "#ffffff", tone: "dark" },
  { band: ".tl-manifesto", ground: "#d9d9d9", ink: "#0b0b0b", tone: "light" },
  { band: ".tl-quality", ground: "#ffffff", ink: "#0b0b0b", tone: "light" },
  { band: ".tl-references", ground: "#ffffff", ink: "#0b0b0b", tone: "light" },
  { band: ".tl-faq-band", ground: "#d9d9d9", ink: "#0b0b0b", tone: "light" },
  { band: ".tl-rfq", ground: "#d9d9d9", ink: "#0b0b0b", tone: "light" },
  { band: ".tl-footer", ground: "#0b0b0b", ink: "#ffffff", tone: "dark" },
];

const PALETTE = [
  /* six tones */ "#0b0b0b", "#1a1a1a", "#333333", "#6b6b6b", "#d9d9d9", "#ffffff",
  /* bronze */ "#8a7359", "#c9b699", "#4b4436", "#7b7061", "#54442f",
  /* status, semantic only */ "#8ea56a", "#4f5f3a",
].map(HEX);

/** Every colour the matched elements draw with that is not in the palette. */
const strayColours = async (page: Page, selector: string) => {
  const found = await page.evaluate((query) => {
    const parse = (value: string): number[] | null => {
      if (!value || value === "none" || value === "transparent") return null;
      const srgb = value.match(/^color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)(?: \/ ([\d.]+))?\)/);
      if (srgb) return srgb[4] === "0" ? null : [+srgb[1] * 255, +srgb[2] * 255, +srgb[3] * 255];
      const rgb = value.match(/^rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)/);
      if (rgb) return rgb[4] === "0" ? null : [+rgb[1], +rgb[2], +rgb[3]];
      return null;
    };
    const seen = new Map<string, string>();
    const properties = ["color", "backgroundColor", "borderTopColor", "borderRightColor", "borderBottomColor", "borderLeftColor", "fill", "stroke", "outlineColor"] as const;
    for (const node of document.querySelectorAll<HTMLElement>(query)) {
      if (node.closest(".tl-ground") || node.getClientRects().length === 0) continue;
      const style = getComputedStyle(node);
      const drawn = node instanceof SVGGeometryElement || node instanceof SVGTextElement;
      for (const property of properties) {
        /* Paint properties answer on what can paint; a border nobody can see has no colour to answer for. */
        if ((property === "fill" || property === "stroke") && !drawn) continue;
        if (property.startsWith("border") && parseFloat(style[property.replace("Color", "Width") as "borderTopWidth"]) === 0) continue;
        if (property === "outlineColor" && style.outlineStyle === "none") continue;
        const rgb = parse(style[property]);
        if (rgb) seen.set(rgb.map((channel) => Math.round(channel)).join(","), `${node.tagName.toLowerCase()}.${String(node.getAttribute("class") ?? "").split(" ")[0]} ${property}`);
      }
    }
    return [...seen];
  }, selector);
  const near = (rgb: number[]) => PALETTE.some((tone) => tone.every((channel, i) => Math.abs(channel - rgb[i]) <= 2));
  return found.filter(([key]) => !near(key.split(",").map(Number)));
};

const jumpTo = async (page: Page, y: number) => {
  await page.evaluate((top) => {
    const lenis = (window as unknown as { __lenis?: { resize?: () => void; scrollTo: (to: number, o: object) => void } }).__lenis;
    if (lenis) { lenis.resize?.(); lenis.scrollTo(top, { immediate: true, force: true }); } else window.scrollTo({ top, behavior: "instant" });
    return new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  }, y);
};

/** The scroll offset at which a band covers the screen and its change is over.
 *  10 stands with its top at 30%: today 10 and 11 together are shorter than the
 *  reading zone (1280: 33 + 10% of the screen), so with 10's top at 5% 12's top
 *  has already passed the reading line and Z5 has closed (U29 rebuilds 10). */
const settledIn = (page: Page, band: string) => page.evaluate((selector) => {
  const node = document.querySelector<HTMLElement>(selector)!;
  const lead = node.querySelector<HTMLElement>(":scope > .tl-lead");
  const top = node.getBoundingClientRect().top + window.scrollY;
  if (selector === ".tl-quality") return top - window.innerHeight * 0.3;
  /* Past a lead's run, or just past the slide. The last band may not reach the top. */
  return lead ? top + lead.offsetHeight - window.innerHeight * 0.8 : top - window.innerHeight * 0.05;
}, band);

/** The ground reaches `target` (the state may be held by its lock up to a second). */
const expectGround = (page: Page, target: Rgb, label: string, tolerance = 2) =>
  expect.poll(async () => {
    const now = await groundNow(page);
    return Math.max(...now.map((channel, i) => Math.abs(channel - target[i])));
  }, { message: label, timeout: 3_000, intervals: [50, 100, 200, 400] }).toBeLessThanOrEqual(tolerance);

test.describe("the six tones in the gate's fallback", () => {
  test.beforeEach(async ({ page }) => {
    await simulateNoGate(page);
    await gotoAndSettle(page, "/");
    await landingReady(page);
    expect(await stripTimelineRules(page)).toBeGreaterThan(0);
    await page.addStyleTag({ content: ".tl-band,.tl-footer{content-visibility:visible!important}" });
  });

  test("each band paints its tone and reads its scheme, and only the scheme", async ({ page }) => {
    for (const { band, ground, ink, tone } of BANDS) {
      const found = await page.locator(`.tl-root ${band}`).first().evaluate((node) => {
        const style = getComputedStyle(node);
        return { background: style.backgroundColor, color: style.color, tone: node.getAttribute("data-tone"), own: node.getAttribute("style"), ink: node.getAttribute("data-ink") };
      });
      expect(found.tone, band).toBe(tone);
      /* A band's motion may write its own variables (02's dock); no palette role. */
      expect(found.own ?? "", `${band}: no palette variable set on the band itself`).not.toMatch(/--(ground|plate|ink|body|meta|rule|accent|control|chip|tint|opposite|status|tl-|sf-)/);
      expect(found.ink, `${band}: no ink state without the gate`).toBeNull();
      const parse = (value: string) => (value.match(/[\d.]+/g) ?? []).map(Number).slice(0, 3);
      expect(parse(found.background), `${band} ground`).toEqual(HEX(ground));
      expect(parse(found.color), `${band} ink`).toEqual(HEX(ink));
    }
  });

  test("no colour outside the palette, in any band, on any property", async ({ page }) => {
    expect(await strayColours(page, ".tl-root *")).toEqual([]);
  });

  test("nor in the header, nor in the open menu", async ({ page }) => {
    await page.getByRole("button", { name: "Menüyü aç" }).click();
    const menu = page.locator("[data-fullscreen-menu]");
    await expect(menu).toBeVisible();
    await page.waitForTimeout(800);
    expect(await strayColours(page, "[data-fullscreen-header], [data-fullscreen-header] *, [data-fullscreen-menu], [data-fullscreen-menu] *")).toEqual([]);
  });

  /* Nothing inside a band names a scheme of its own: 10's cards, 12's body and
     06's panel inherit the band's roles (they used to print FF over the band's
     ink, QA1-01). */
  test("no element inside a band carries a scheme of its own", async ({ page }) => {
    await expect(page.locator(".tl-root .tl-band :is([data-tone='dark'], [data-tone='light'], [data-ground], [data-plate])")).toHaveCount(0);
  });

  test("the fixed ground is not drawn and the state does not run: every band stands on its own", async ({ page }) => {
    await expect(page.locator(".tl-ground")).toBeHidden();
    await expect(page.locator(".tl-ground [data-on], .tl-root [data-ink], .tl-root [data-ground-marker]")).toHaveCount(0);
  });
});

test.describe("the fixed ground", () => {
  test("it covers the screen behind every band at any scroll, and leaves no box in the page", async ({ page }) => {
    await gotoAndSettle(page, "/");
    await landingReady(page);
    test.skip(!(await gated(page)), "no scroll-driven animations in this engine");
    const total = await page.evaluate(() => document.documentElement.scrollHeight);
    for (const y of [0, total / 3, (total * 2) / 3, total]) {
      await jumpTo(page, y);
      const box = await page.locator(".tl-ground").evaluate((node) => {
        const rect = node.getBoundingClientRect();
        const style = getComputedStyle(node);
        return { top: rect.top, left: rect.left, right: rect.right, bottom: rect.bottom, vw: document.documentElement.clientWidth, vh: window.innerHeight, position: style.position, z: style.zIndex, events: style.pointerEvents };
      });
      expect(box.position).toBe("fixed");
      expect(box.z).toBe("-1");
      expect(box.events).toBe("none");
      expect(box.top).toBeLessThanOrEqual(0);
      expect(box.left).toBeLessThanOrEqual(0);
      expect(box.right).toBeGreaterThanOrEqual(box.vw);
      expect(box.bottom).toBeGreaterThanOrEqual(box.vh);
    }
  });

  test("standing in a band, the ground is that band's reading tone, in every order of arrival", async ({ page }) => {
    await gotoAndSettle(page, "/");
    await landingReady(page);
    test.skip(!(await gated(page)), "no scroll-driven animations in this engine");
    const stops = BANDS.filter(({ band }) => [".tl-hero", ".tl-process", ".tl-projects", ".tl-sectors", ".tl-manifesto", ".tl-quality", ".tl-faq-band", ".tl-rfq", ".tl-footer"].includes(band));
    const check = async ({ band, ground }: (typeof BANDS)[number]) => {
      /* Lay out what stands above, then read where the band really is. */
      await jumpTo(page, await settledIn(page, band));
      await jumpTo(page, await settledIn(page, band));
      await jumpTo(page, await settledIn(page, band));
      await expectGround(page, HEX(ground), `${band} on ${ground}`);
    };
    for (const stop of stops) await check(stop);
    for (const stop of [...stops].reverse()) await check(stop);
    /* A jump over everything between. */
    await check(stops[0]);
    await check(stops[stops.length - 1]);
    await check(stops[0]);
  });

  test("seven opaque layers of the six tones, no bronze: the leads paint nothing of their own over them", async ({ page }) => {
    await gotoAndSettle(page, "/");
    await landingReady(page);
    test.skip(!(await gated(page)), "no scroll-driven animations in this engine");
    const layers = await page.locator(".tl-ground, .tl-ground > [data-l]").evaluateAll((nodes) => nodes.map((node) => ({
      id: node.getAttribute("data-l") ?? "base",
      colour: getComputedStyle(node).backgroundColor,
    })));
    expect(layers.map((layer) => layer.id)).toEqual(["base", "r1", "r2", "r3", "z4", "z5", "z7"]);
    const sixTones = ["#0b0b0b", "#1a1a1a", "#333333", "#6b6b6b", "#d9d9d9", "#ffffff"].map((hex) => `rgb(${HEX(hex).join(", ")})`);
    for (const { id, colour } of layers) expect(sixTones, `${id} is one of the six tones, opaque`).toContain(colour);
    /* And the leads paint nothing of their own over it. */
    for (const lead of await page.locator(".tl-root .tl-band > .tl-lead").all()) {
      expect(await lead.evaluate((node) => getComputedStyle(node).backgroundColor)).toBe("rgba(0, 0, 0, 0)");
    }
  });

  test("the textures stay within 4% of the ground", async ({ page }) => {
    test.setTimeout(120_000);
    await gotoAndSettle(page, "/");
    await landingReady(page);
    test.skip(!(await gated(page)), "no scroll-driven animations in this engine");
    /* The ground alone: the sheet's content, its rules, the header, and the
       other sibling layer (the rail instrument) are hidden. */
    await page.addStyleTag({ content: ".tl-root main > *, .tl-root footer, .tl-root .tl-sheet > *:not(main), .tl-root > .shell-layers > :not(.tl-ground), [data-fullscreen-header] { visibility: hidden !important; } body::after { display: none !important; } .tl-root .tl-sheet { border-color: transparent !important; }" });
    for (const { band, ground } of BANDS.filter(({ band: name }) => [".tl-hero", ".tl-process", ".tl-projects", ".tl-sectors", ".tl-manifesto", ".tl-quality", ".tl-faq-band", ".tl-rfq", ".tl-footer"].includes(name))) {
      await jumpTo(page, await settledIn(page, band));
      await jumpTo(page, await settledIn(page, band));
      await expectGround(page, HEX(ground), `${band} on ${ground}`);
      await page.waitForTimeout(200);
      const shot = await page.screenshot({ type: "png" });
      const spread = await page.evaluate(async ([data, target]) => {
        const image = new Image();
        image.src = `data:image/png;base64,${data}`;
        await image.decode();
        const canvas = document.createElement("canvas");
        canvas.width = image.width;
        canvas.height = image.height;
        const context = canvas.getContext("2d", { willReadFrequently: true })!;
        context.drawImage(image, 0, 0);
        const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
        /* A pattern's lines stay within 10 levels of 255; only where two of them
           cross may a pixel go further, and those are few. */
        let beyond = 0;
        let worst = 0;
        for (let i = 0; i < pixels.length; i += 4) {
          let far = 0;
          for (let c = 0; c < 3; c += 1) far = Math.max(far, Math.abs(pixels[i + c] - (target as number[])[c]));
          worst = Math.max(worst, far);
          if (far > 10) beyond += 1;
        }
        return { worst, share: beyond / (pixels.length / 4) };
      }, [shot.toString("base64"), HEX(ground)] as const);
      expect(spread.share, `${band}: pixels more than 4% from ${ground}`).toBeLessThanOrEqual(0.002);
      expect(spread.worst, `${band}: the farthest pixel from ${ground}`).toBeLessThanOrEqual(30);
    }
  });
});

test.describe("a poster, seated", () => {
  test("every line of it reads against the ground under it, from its seat to the end of the hold", async ({ page }) => {
    await gotoAndSettle(page, "/");
    await landingReady(page);
    test.skip(!(await gated(page)), "no scroll-driven animations in this engine; each band paints its own tone");
    for (const band of [".tl-process", ".tl-sectors", ".tl-faq-band"]) {
      for (const progress of [0.7, 0.85, 1]) {
        for (let pass = 0; pass < 3; pass += 1) {
          const y = await page.evaluate(([selector, p]) => {
            const lead = document.querySelector<HTMLElement>(`${selector as string} > .tl-lead`)!;
            return lead.getBoundingClientRect().top + window.scrollY + (p as number) * (lead.offsetHeight - window.innerHeight);
          }, [band, progress] as const);
          await jumpTo(page, y);
        }
        /* The state and its ink settle (the lock holds at most a second). */
        await page.waitForTimeout(1100);
        const ground = await groundNow(page);
        const parts = await page.locator(`${band} > .tl-lead`).evaluate((lead) => {
          const out: { text: string; rgb: number[]; size: number }[] = [];
          const walker = document.createTreeWalker(lead, NodeFilter.SHOW_TEXT);
          while (walker.nextNode()) {
            const parent = walker.currentNode.parentElement;
            const text = walker.currentNode.textContent?.trim();
            if (!parent || !text) continue;
            const style = getComputedStyle(parent);
            out.push({ text: text.slice(0, 24), rgb: (style.color.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number), size: parseFloat(style.fontSize) });
          }
          return out;
        });
        for (const part of parts) {
          const ratio = contrast(part.rgb as Rgb, ground);
          expect(ratio, `${band} at ${progress}: "${part.text}" rgb(${part.rgb}) on rgb(${ground})`).toBeGreaterThanOrEqual(part.size >= 18 ? 3 : 4.5);
        }
      }
    }
  });
});

test.describe("the palette stays on the landing", () => {
  test("it reaches the header on /, and leaves with the page", async ({ page }) => {
    await gotoAndSettle(page, "/");
    await landingReady(page);
    await expect(page.locator("[data-fullscreen-header]")).toHaveAttribute("data-palette", "mono");
    const onLanding = await page.locator("[data-fullscreen-header]").evaluate((node) => getComputedStyle(node).getPropertyValue("--tl-white").trim());
    expect(onLanding.toLowerCase()).toBe("#ffffff");

    await page.goto("/hakkimizda", { waitUntil: "domcontentloaded" });
    await expect(page.locator("main#main-content")).toBeVisible({ timeout: 20_000 });
    await expect(page.locator("[data-fullscreen-header]")).not.toHaveAttribute("data-palette", "mono");
    await expect(page.locator(".tl-ground")).toHaveCount(0);
    await expect(page.locator("[data-tone='dark'], [data-tone='light']")).toHaveCount(0);
  });

  test("a client-side move off the landing takes it away too", async ({ page }) => {
    await gotoAndSettle(page, "/");
    await landingReady(page);
    await page.evaluate(() => {
      window.history.pushState({}, "", "/hakkimizda");
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    await expect(page.locator("[data-fullscreen-header]")).not.toHaveAttribute("data-palette", "mono", { timeout: 15_000 });
  });
});
