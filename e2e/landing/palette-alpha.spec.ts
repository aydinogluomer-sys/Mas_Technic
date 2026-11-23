import { expect, test, type Locator, type Page } from "@playwright/test";
import { gotoAndSettle, landingReady } from "../helpers";
import { contrast, jumpTo, placeAt } from "./ground-helpers";

/**
 * TRANSLUCENT SURFACES BECOME TONE STEPS (SANAT-YONU §2.4, §2.10; U06, K-050 KR4).
 *
 * The landing's surfaces are tones: the rail chip and the drawing's labels
 * stand on the plate, and a control's hover fill (`--tint`) is one opaque tone
 * step from the ground it stands on. Interaction has three idioms: a link
 * takes a 2 px underline, a control one step of fill, focus a two-tone ring —
 * 2 px of ink 2 px out over a 4 px band of the opposite, drawn inside where an
 * ancestor clips. Hover adds and is never eased: no colour transition starts.
 */

/** Focus rings that U06 does not own yet: the disabled arrows stand at `.35`
 *  until 08's commit makes them a tone step (U10). */
const OWNED_ELSEWHERE = [
  { selector: ".tl-sx-controls button[aria-disabled='true'], .tl-sector-controls button[aria-disabled='true']", owner: "U10" },
];
/** Where the ring is drawn inside: the box clips it (an image's frame, a scroller). */
const INSET = ".tl-image-link, .tl-project-media, .tl-sector-track, .tl-sector-track > *, .tl-nexus-table-wrap, .tl-sx-row";

const SURFACE_TOKENS = ["--chip", "--tl-label-surface", "--tint", "--tl-tint-hover", "--tl-tint-raise", "--tl-tint-faint", "--tl-ink-tint", "--sf-hover", "--sf-raise"];
const SIX = ["rgb(11, 11, 11)", "rgb(26, 26, 26)", "rgb(51, 51, 51)", "rgb(107, 107, 107)", "rgb(217, 217, 217)", "rgb(255, 255, 255)"];

const rgb = (value: string) => (value.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);

/** Keyboard modality, so a programmatic focus matches `:focus-visible`; the cursor layer is U48's. */
async function prepare(page: Page) {
  await gotoAndSettle(page, "/");
  await landingReady(page);
  await page.addStyleTag({ content: "[data-custom-cursor], [data-custom-cursor] * { visibility: hidden !important; }" });
  await page.keyboard.press("Shift");
}

async function centre(page: Page, locator: Locator) {
  await locator.evaluate((node) => node.setAttribute("data-u06-target", ""));
  await placeAt(page, "[data-u06-target]", 0.5, (await locator.boundingBox())!.height / 2);
  await locator.evaluate((node) => node.removeAttribute("data-u06-target"));
  await page.waitForTimeout(1100); /* the ground's lock, so the band's ink is the reader's */
}

/** Colour transitions an action starts on an element and its subtree. */
const colourTransitions = (locator: Locator) => locator.evaluate((node) => node.getAnimations({ subtree: true })
  .filter((animation) => animation instanceof CSSTransition)
  .map((animation) => (animation as CSSTransition).transitionProperty)
  .filter((property) => /color|background|border|outline|shadow|fill|stroke/.test(property)));

test.describe("U06: the surfaces are tone steps", () => {
  test("chip, label and tint carry no alpha, in every band, in every state and in the header", async ({ page }) => {
    await prepare(page);
    const found = await page.evaluate(({ tokens, six }) => {
      const probe = document.createElement("i");
      const resolve = (host: Element, name: string) => {
        probe.style.cssText = `position:absolute;width:0;height:0;color:var(${name}, rgb(1, 2, 3))`;
        host.appendChild(probe);
        const value = getComputedStyle(probe).color;
        probe.remove();
        return value;
      };
      const out: string[] = [];
      for (const band of document.querySelectorAll(".tl-root .tl-band")) {
        const before = band.getAttribute("data-ink");
        for (const ink of [null, "k1", "a1"]) {
          if (ink) band.setAttribute("data-ink", ink); else band.removeAttribute("data-ink");
          const name = `${band.className.split(" ").find((c) => c !== "tl-band" && c.startsWith("tl-"))} ${ink ?? "scheme"}`;
          for (const token of tokens) {
            const value = resolve(band, token);
            if (!six.includes(value)) out.push(`${name} ${token} = ${value}`);
          }
          /* In a state `--ground` names what the band's own surfaces paint, not the
             ground under it (a1 always stands on D9, k1 on a dark step). */
          if (!ink && resolve(band, "--tint") === resolve(band, "--ground")) out.push(`${name} --tint is the ground`);
        }
        if (before) band.setAttribute("data-ink", before); else band.removeAttribute("data-ink");
      }
      for (const host of document.querySelectorAll("[data-palette]")) {
        for (const token of ["--tl-label-surface", "--tl-tint-hover", "--tl-tint-raise"]) {
          const value = resolve(host, token);
          if (!six.includes(value)) out.push(`${host.className.split(" ")[0]} ${token} = ${value}`);
        }
      }
      return out;
    }, { tokens: SURFACE_TOKENS, six: SIX });
    expect(found, "a surface token outside the six tones (alpha, or unresolved)").toEqual([]);
  });

  test("no readable text is painted in a colour with alpha", async ({ page }) => {
    await prepare(page);
    const found = await page.evaluate(() => {
      const out: string[] = [];
      const walker = document.createTreeWalker(document.querySelector(".tl-root")!, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (!node.textContent?.trim()) continue;
        const element = node.parentElement;
        if (!element || element.closest("[aria-hidden='true'], .tl-visually-hidden, .sr-only")) continue;
        const style = getComputedStyle(element);
        if (style.display === "none" || style.visibility === "hidden") continue;
        const parts = (style.color.match(/[\d.]+/g) ?? []).map(Number);
        if (parts.length > 3 && parts[3] < 1) out.push(`${element.tagName.toLowerCase()}.${element.className} «${node.textContent.trim().slice(0, 24)}» ${style.color}`);
      }
      return out;
    });
    expect(found).toEqual([]);
  });

  test("every focus ring is two tones, ink over the opposite, drawn inside where the box clips", async ({ page }) => {
    await prepare(page);
    const rings = await page.evaluate(({ inset, owned }) => {
      const probe = document.createElement("i");
      const resolve = (host: Element, name: string) => {
        probe.style.cssText = `position:absolute;width:0;height:0;color:var(${name})`;
        host.appendChild(probe);
        const value = getComputedStyle(probe).color;
        probe.remove();
        return value;
      };
      const out: { text: string; owner: string | null }[] = [];
      const targets = [...document.querySelectorAll<HTMLElement>(".tl-root :is(a[href], button, summary, input, select, textarea, [tabindex]):not([tabindex='-1'])")]
        .filter((node) => !node.matches(":disabled") && !node.closest("[inert], [aria-hidden='true']") && node.getClientRects().length > 0);
      for (const node of targets) {
        node.focus({ preventScroll: true });
        if (!node.matches(":focus-visible")) { out.push({ text: `${node.className} no :focus-visible`, owner: null }); continue; }
        const style = getComputedStyle(node);
        const ink = resolve(node, "--ink");
        const opposite = resolve(node, "--opposite");
        const inside = node.matches(inset);
        const current = node.matches(".tl-sx-row[aria-current]");
        const want = {
          outline: `solid 2px ${current ? opposite : ink} ${inside ? "-4px" : "2px"}`,
          shadow: current ? "" : inside ? `${opposite} 0px 0px 0px 4px inset` : `${opposite} 0px 0px 0px 4px`,
        };
        const got = { outline: `${style.outlineStyle} ${style.outlineWidth} ${style.outlineColor} ${style.outlineOffset}`, shadow: style.boxShadow };
        if (got.outline !== want.outline || (want.shadow && got.shadow !== want.shadow)) {
          const owner = owned.find((entry) => node.matches(entry.selector))?.owner ?? null;
          out.push({ text: `${node.closest(".tl-band")?.className.split(" ")[1] ?? "?"} ${node.tagName.toLowerCase()}.${node.className.split(" ")[0]} «${(node.textContent ?? "").trim().slice(0, 20)}» ${got.outline} | ${got.shadow}`, owner });
        }
        node.blur();
      }
      return out;
    }, { inset: INSET, owned: OWNED_ELSEWHERE });
    expect(rings.filter((ring) => !ring.owner).map((ring) => ring.text)).toEqual([]);
  });

  test("focus is seen: the ring changes 3:1 over its band, on a filled surface and inside a clipping box", async ({ page }, testInfo) => {
    await prepare(page);
    const phone = testInfo.project.name.endsWith("375");
    /* 02's picture link is read at the top of the page: further down 02's section
       layer (`.tl-cut`, opaque, z 6) stands over the photograph and its link, and
       that scene is 02's own commit (U36). */
    const cases = [
      { name: "14's primary, a filled surface", locator: page.locator(".tl-root .shell-footer-primary").first(), top: false },
      { name: "02's picture link, inside its clipping frame", locator: page.locator(".tl-root .tl-hero .tl-image-link"), top: true },
      ...(phone ? [{ name: "08's first card, inside the clipping track (D065)", locator: page.locator(".tl-root .tl-sector-track > .tl-sector-card").first(), top: false }] : []),
    ];
    for (const { name, locator, top } of cases) {
      if (top) { await jumpTo(page, 0); await page.waitForTimeout(1100); } else await centre(page, locator);
      const box = (await locator.boundingBox())!;
      const clip = { x: Math.max(0, box.x - 6), y: Math.max(0, box.y - 6), width: box.width + 12, height: box.height + 12 };
      await locator.evaluate((node) => (node as HTMLElement).blur());
      const rest = await page.screenshot({ clip });
      await locator.focus();
      await page.waitForTimeout(50);
      const focus = await page.screenshot({ clip });
      const changed = await page.evaluate(async ([a, b, w, h, ox, oy]) => {
        const read = async (data: string) => {
          const image = new Image(); image.src = `data:image/png;base64,${data}`; await image.decode();
          const canvas = new OffscreenCanvas(image.width, image.height); const context = canvas.getContext("2d")!;
          context.drawImage(image, 0, 0); return { px: context.getImageData(0, 0, image.width, image.height).data, width: image.width };
        };
        const [{ px: p, width }, { px: q }] = await Promise.all([read(a as string), read(b as string)]);
        const lum = (r: number, g: number, bl: number) => { const f = (c: number) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(bl); };
        let count = 0;
        /* the capture is cut at the screen's edge: its own width, not the clip's */
        for (let i = 0; i < p.length; i += 4) {
          const x = (i / 4) % width, y = Math.floor(i / 4 / width);
          const inBox = x >= (ox as number) && x < (ox as number) + (w as number) && y >= (oy as number) && y < (oy as number) + (h as number);
          const edge = Math.min(Math.abs(x - (ox as number)), Math.abs(x - ((ox as number) + (w as number))), Math.abs(y - (oy as number)), Math.abs(y - ((oy as number) + (h as number))));
          if (edge > 6 && inBox) continue;
          const la = lum(p[i], p[i + 1], p[i + 2]), lb = lum(q[i], q[i + 1], q[i + 2]);
          if ((Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05) >= 3) count += 1;
        }
        return count;
      }, [rest.toString("base64"), focus.toString("base64"), Math.round(box.width), Math.round(box.height), box.x - clip.x, box.y - clip.y] as const);
      const perimeter = 2 * (box.width + box.height);
      expect(changed, `${name}: pixels changing ≥ 3:1 at the edge vs. a 2 px ring (${Math.round(2 * perimeter)})`).toBeGreaterThanOrEqual(Math.round(1.8 * perimeter));
      await locator.evaluate((node) => (node as HTMLElement).blur());
    }
  });

  test("a control's hover is one opaque step and its ink stays; nothing is eased", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name.endsWith("375"), "a touch screen has no hover");
    await prepare(page);
    const controls = [
      page.locator(".tl-root .shell-footer-secondary").first(),
      page.locator(".tl-root :is(.tl-sx-controls, .tl-sector-controls) button:not(:disabled):not([aria-disabled='true'])").first(),
    ];
    for (const control of controls) {
      await centre(page, control);
      const before = await control.evaluate((node) => getComputedStyle(node).backgroundColor);
      await control.hover();
      const seen = await control.evaluate((node) => {
        const probe = document.createElement("i");
        const resolve = (name: string) => { probe.style.cssText = `position:absolute;color:var(${name})`; node.appendChild(probe); const v = getComputedStyle(probe).color; probe.remove(); return v; };
        const style = getComputedStyle(node);
        return { background: style.backgroundColor, color: style.color, tint: resolve("--tint"), ink: resolve("--ink") };
      });
      expect(seen.background, "the hover fill is the tint").toBe(seen.tint);
      expect(seen.background).not.toBe(before);
      expect(seen.color, "the ink stays").toBe(seen.ink);
      expect(contrast(rgb(seen.color), rgb(seen.background))).toBeGreaterThanOrEqual(4.5);
      expect(await colourTransitions(control)).toEqual([]);
      await page.mouse.move(2, 400);
    }
  });

  test("in the light state 14's buttons stay plates on D9 under hover: FF, 0B ink, the primary underlined (C056)", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name.endsWith("375"), "a touch screen has no hover");
    await prepare(page);
    const footer = page.locator(".tl-root .tl-footer");
    const primary = footer.locator(".shell-footer-primary").first();
    const secondary = footer.locator(".shell-footer-secondary").first();
    await centre(page, primary);
    /* 14 enters on D9 in the light state (SANAT-YONU §2.4); the test holds it there. */
    await footer.evaluate((node) => node.setAttribute("data-ink", "a1"));
    const D9 = [217, 217, 217];
    for (const button of [primary, secondary]) {
      await button.hover();
      const seen = await button.evaluate((node) => {
        const style = getComputedStyle(node);
        return { background: style.backgroundColor, color: style.color, line: style.textDecorationLine, thickness: style.textDecorationThickness };
      });
      expect(rgb(seen.background), "the plate stands apart from the D9 ground").not.toEqual(D9);
      expect(contrast(rgb(seen.color), rgb(seen.background)), "no contrast shortfall in the hover frame").toBeGreaterThanOrEqual(4.5);
      if (await button.evaluate((node) => node.classList.contains("shell-footer-primary"))) {
        expect({ line: seen.line, thickness: seen.thickness }, "the primary's hover is the link's underline").toEqual({ line: "underline", thickness: "2px" });
      }
      expect(await colourTransitions(button)).toEqual([]);
      await page.mouse.move(2, 400);
    }
  });

  test("hover and focus frames carry no coloured pixel", async ({ page }, testInfo) => {
    await prepare(page);
    const phone = testInfo.project.name.endsWith("375");
    const targets = [
      page.locator(".tl-root .tl-project-media").first(),
      page.locator(".tl-root .shell-footer-primary").first(),
      ...(phone ? [] : [page.locator(".tl-root .tl-sx-row").first()]),
    ];
    for (const target of targets) {
      await centre(page, target);
      const box = (await target.boundingBox())!;
      const clip = { x: Math.max(0, box.x - 6), y: Math.max(0, box.y - 6), width: box.width + 12, height: Math.min(box.height + 12, 790 - Math.max(0, box.y - 6)) };
      /* The rest frame is the reference: text on an opaque tone may be drawn
         with subpixel (LCD) edges, which are there at rest too. What counts is a
         coloured pixel the hover or the focus brings. */
      const rest = await page.screenshot({ clip });
      const frames = [];
      if (!phone) { await target.hover(); frames.push(await page.screenshot({ clip })); await page.mouse.move(2, 400); }
      await target.focus();
      frames.push(await page.screenshot({ clip }));
      await target.evaluate((node) => (node as HTMLElement).blur());
      for (const frame of frames) {
        const coloured = await page.evaluate(async ([a, b]) => {
          const read = async (data: string) => {
            const image = new Image(); image.src = `data:image/png;base64,${data}`; await image.decode();
            const canvas = new OffscreenCanvas(image.width, image.height); const context = canvas.getContext("2d")!;
            context.drawImage(image, 0, 0);
            return context.getImageData(0, 0, image.width, image.height).data;
          };
          const [p, q] = await Promise.all([read(a), read(b)]);
          let count = 0;
          for (let i = 0; i < q.length; i += 4) {
            const tinted = Math.max(q[i], q[i + 1], q[i + 2]) - Math.min(q[i], q[i + 1], q[i + 2]) > 2;
            const same = p[i] === q[i] && p[i + 1] === q[i + 1] && p[i + 2] === q[i + 2];
            if (tinted && !same) count += 1;
          }
          return count;
        }, [rest.toString("base64"), frame.toString("base64")] as const);
        expect(coloured, `${await target.evaluate((node) => node.className)}: coloured pixels the state brings`).toBe(0);
      }
    }
  });
});
