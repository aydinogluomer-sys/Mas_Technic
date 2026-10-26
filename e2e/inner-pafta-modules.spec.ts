import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { gotoAndSettle } from "./helpers";

/* ══════════════════════════════════════════════════════════════════════════
   İÇ PAFTA SETİ — the family and Kurumsal modules (steps 5–6)

   Each module is pinned by what it must do for a reader, on the real pages
   it ships on, with the page's own data. Axe runs on every module in the
   state a reader leaves it in, with no rule filtered.
   ══════════════════════════════════════════════════════════════════════════ */

test.describe("M01 · the sheet set", () => {
  test("a detail page sits between its family neighbours, numbered as the curtain numbers it", async ({ page }) => {
    await gotoAndSettle(page, "/hizmetler/cnc-frezeleme");
    const set = page.locator("nav.shell-set");
    await expect(set).toHaveCount(1);
    await expect(set.locator(".shell-set-line")).toContainText("PAFTA 02/25");
    await expect(set.locator(".shell-set-ticks i")).toHaveCount(25);
    await expect(set.locator(".shell-set-card[data-dir='now']")).toHaveAttribute("aria-current", "page");
    await expect(set.locator("a[data-dir='prev']")).toHaveAttribute("href", "/hizmetler/kategori/talasli-imalat");
    await expect(set.locator("a[data-dir='next']")).toHaveAttribute("href", "/hizmetler/cnc-tornalama");
    /* The neighbour's values are its own page's publishable specs. */
    await expect(set.locator("a[data-dir='next'] .shell-set-values span").first()).toContainText("Ø500mm");
    /* ← → move focus between the two links while focus is inside the set. */
    await set.locator("a[data-dir='prev']").focus();
    await page.keyboard.press("ArrowRight");
    await expect(set.locator("a[data-dir='next']")).toBeFocused();
    await page.keyboard.press("ArrowLeft");
    await expect(set.locator("a[data-dir='prev']")).toBeFocused();
    await expect(page).toHaveURL(/\/hizmetler\/cnc-frezeleme$/);
    const axe = await new AxeBuilder({ page }).include("nav.shell-set").analyze();
    expect(axe.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  });

  test("the set has two ends, and a category page carries it too", async ({ page }) => {
    await gotoAndSettle(page, "/hizmetler/kategori/talasli-imalat");
    const first = page.locator("nav.shell-set");
    await expect(first.locator(".shell-set-line")).toContainText("PAFTA 01/25");
    await expect(first.locator("a[data-dir='prev']")).toHaveCount(0);
    await expect(first.locator(".shell-set-end[data-dir='prev']")).toHaveCount(1);
    await gotoAndSettle(page, "/hizmetler/kaynakli-imalat");
    const last = page.locator("nav.shell-set");
    await expect(last.locator(".shell-set-line")).toContainText("PAFTA 25/25");
    await expect(last.locator("a[data-dir='next']")).toHaveCount(0);
    /* An encoded path is still found in the set. */
    await gotoAndSettle(page, "/hizmetler/basin%C3%A7li-dokum");
    await expect(page.locator("nav.shell-set .shell-set-line")).toContainText("PAFTA 08/25");
  });
});

test.describe("M02 · the comparison table", () => {
  test("a column is brought forward and put back, and the table stays readable", async ({ page }) => {
    await gotoAndSettle(page, "/hizmetler/cnc-frezeleme");
    const table = page.locator("figure.shell-table[data-compare]").first();
    await expect(table).toHaveCount(1);
    const picks = table.locator("thead .shell-table-pick");
    await expect(picks).toHaveCount(3);
    await expect(picks.nth(2)).toHaveAttribute("aria-pressed", "false");

    await picks.nth(2).click();
    await expect(picks.nth(2)).toHaveAttribute("aria-pressed", "true");
    const state = await table.evaluate((figure) => {
      const rows = [...figure.querySelectorAll("tbody tr")];
      return {
        picked: rows.every((row) => row.children[3]?.hasAttribute("data-picked")),
        receded: rows.every((row) => row.children[1]?.hasAttribute("data-recede") && row.children[2]?.hasAttribute("data-recede")),
        rowHeaders: rows.every((row) => !row.children[0]?.hasAttribute("data-recede")),
      };
    });
    expect(state).toEqual({ picked: true, receded: true, rowHeaders: true });
    /* A receding value is still read: contrast holds in the picked state. */
    const axe = await new AxeBuilder({ page }).include("figure.shell-table[data-compare]").analyze();
    expect(axe.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);

    /* Keyboard: the same button, put back. */
    await picks.nth(2).focus();
    await page.keyboard.press("Enter");
    await expect(picks.nth(2)).toHaveAttribute("aria-pressed", "false");
    await expect(table.locator("[data-picked], [data-recede]")).toHaveCount(0);
  });

  test("the comparison stays a table at every width", async ({ page }) => {
    await gotoAndSettle(page, "/hizmetler/cnc-frezeleme");
    const tables = page.locator("figure.shell-table[data-compare] table");
    await expect(tables).toHaveCount(2);
    for (const display of await tables.evaluateAll((list) => list.map((t) => getComputedStyle(t).display))) {
      expect(display).toBe("table");
    }
  });
});

test.describe("M03 · the work envelope", () => {
  test("a milling page draws its two published boxes and reads them as rows", async ({ page }) => {
    await gotoAndSettle(page, "/hizmetler/cnc-frezeleme");
    const envelope = page.locator("section.shell-envelope");
    await expect(envelope).toHaveCount(1);
    /* The band is skipped until it nears the screen (shell.css), and an
       unrendered element has no inner text: read it where a reader would. */
    await envelope.scrollIntoViewIfNeeded();
    await expect(envelope.locator(".shell-env-view")).toHaveCount(3);
    await expect(envelope.locator(".shell-env-view svg").first()).toHaveAttribute("aria-hidden", "true");
    /* Retrying reads: a band that has just come near the screen renders on
       the next frame. */
    const rows = envelope.locator(".shell-env-rows li");
    await expect(rows).toHaveText([/X · BOY\s*1500 mm/, /Y · EN\s*800 mm/, /Z · YÜKSEKLİK\s*600 mm/]);
    await envelope.getByRole("button", { name: "5 Eksen" }).click();
    await expect(rows).toHaveText([/X · BOY\s*800 mm/, /Y · EN\s*500 mm/, /Z · YÜKSEKLİK\s*500 mm/]);
    await expect(envelope.locator(".shell-env-source")).toContainText("Maks. Parça Boyutu (5 Eksen): 800×500×500mm");
  });

  test("a turning page draws its cylinders, a surface page its plate, and a page without one nothing", async ({ page }) => {
    await gotoAndSettle(page, "/hizmetler/cnc-tornalama");
    const turning = page.locator("section.shell-envelope");
    await expect(turning.locator(".shell-env-view")).toHaveCount(2);
    await expect(turning.locator(".shell-env-rows li").first()).toContainText("500 mm");
    await turning.getByRole("button", { name: "Swiss" }).click();
    await expect(turning.locator(".shell-env-rows li").first()).toContainText("32 mm");

    await gotoAndSettle(page, "/hizmetler/mekanik-yuzey-islemleri");
    const plate = page.locator("section.shell-envelope");
    await expect(plate.locator(".shell-env-view")).toHaveCount(1);
    await expect(plate.locator(".shell-env-check")).toHaveCount(0);

    await gotoAndSettle(page, "/hizmetler/anodizasyon");
    await expect(page.locator("main .tl-band").nth(2)).toBeVisible();
    await expect(page.locator("section.shell-envelope")).toHaveCount(0);
  });
});

test.describe("M08 · the envelope check", () => {
  test("a part's box is compared with every published envelope, and the answer is not an acceptance", async ({ page }) => {
    await gotoAndSettle(page, "/hizmetler/cnc-frezeleme");
    const check = page.locator(".shell-env-check");
    const results = check.locator(".shell-env-results");
    await expect(results).toHaveAttribute("aria-live", "polite");
    const fill = async (x: string, y: string, z: string) => {
      await check.getByLabel("X · BOY (MM)").fill(x);
      await check.getByLabel("Y · EN (MM)").fill(y);
      await check.getByLabel("Z · YÜKSEKLİK (MM)").fill(z);
    };
    const verdicts = () => results.locator("li[data-fit]").evaluateAll((items) => items.map((item) => item.getAttribute("data-fit")));
    await fill("420", "260", "180");
    expect(await verdicts()).toEqual(["in", "in"]);
    /* Orientation-free: the same part turned on its side. */
    await fill("180", "420", "260");
    expect(await verdicts()).toEqual(["in", "in"]);
    await fill("1100", "640", "420");
    expect(await verdicts()).toEqual(["in", "out"]);
    await fill("1700", "500", "300");
    expect(await verdicts()).toEqual(["out", "out"]);
    await expect(check.locator(".shell-env-note")).toContainText("Sonuç bir kabul değildir");
    const axe = await new AxeBuilder({ page }).include("section.shell-envelope").analyze();
    expect(axe.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  });
});

test.describe("M04 · the operation chart", () => {
  test("a service page's steps stand on the datum in order, the measuring step framed", async ({ page }) => {
    await gotoAndSettle(page, "/hizmetler/cnc-frezeleme");
    const steps = page.locator(".shell-ops-list > li");
    await expect(steps).toHaveCount(6);
    await page.locator(".shell-ops").scrollIntoViewIfNeeded();
    await expect(steps.locator(".shell-ops-title")).toHaveText([
      "DFM Analizi", "CAM Programlama", "Fikstür Hazırlığı", "CNC İşleme", "Ölçüm (kontrol planına göre)", "Kalite Raporu",
    ]);
    expect(await steps.evaluateAll((items) => items.map((item) => item.hasAttribute("data-measure")))).toEqual([false, false, false, false, true, false]);
    await expect(page.locator(".shell-ops-list")).toHaveAttribute("aria-label", "CNC Frezeleme süreç adımları");
    const axe = await new AxeBuilder({ page }).include(".shell-ops").analyze();
    expect(axe.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
    /* Only Hizmetler: a sector keeps its drawn run. */
    await gotoAndSettle(page, "/endustriyel/havacilik-uzay");
    await expect(page.locator(".shell-run[data-flow]")).toHaveCount(1);
    await expect(page.locator(".shell-ops")).toHaveCount(0);
  });
});

test.describe("M05 · the tolerance band", () => {
  test("the ISO 2768 table becomes an instrument whose reading is the table's own cell", async ({ page }) => {
    await gotoAndSettle(page, "/kabiliyetler/tolerans-hassasiyet");
    const tol = page.locator(".shell-tol");
    await expect(tol).toHaveCount(1);
    await tol.scrollIntoViewIfNeeded();
    const read = tol.locator(".shell-tol-read dd");
    await expect(tol.getByRole("button", { name: "30 – 120 mm" })).toHaveAttribute("aria-pressed", "true");
    await expect(tol.getByRole("button", { name: "m (Orta)" })).toHaveAttribute("aria-pressed", "true");
    await expect(read).toHaveText(["±0.3 mm", "0.6 mm", "×30"]);
    await expect(tol.locator("td[data-marked]")).toHaveText("±0.3");

    await tol.getByRole("button", { name: "0.5 – 3 mm" }).click();
    await tol.getByRole("button", { name: "f (İnce)" }).click();
    await expect(read).toHaveText(["±0.05 mm", "0.1 mm", "×5"]);
    await expect(tol.locator("td[data-marked]")).toHaveText("±0.05");
    await expect(tol.locator(".shell-tol-read")).toHaveAttribute("aria-live", "polite");

    /* A class the table leaves undefined at this size reads as undefined. */
    await tol.getByRole("button", { name: "v (Çok Kaba)" }).click();
    await expect(read).toHaveText(["—", "—", "—"]);
    const axe = await new AxeBuilder({ page }).include(".shell-tol").analyze();
    expect(axe.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  });
});

test.describe("M06 · the control chain", () => {
  test("the control stages are drawn as a chain over the table that stays the record", async ({ page }) => {
    await gotoAndSettle(page, "/kabiliyetler/kalite-kontrol");
    const chain = page.locator(".shell-chain[aria-hidden='true']");
    await expect(chain).toHaveCount(1);
    await chain.scrollIntoViewIfNeeded();
    await expect(chain.locator(".shell-chain-list > li")).toHaveCount(5);
    await expect(chain.locator(".shell-chain-stamp")).toHaveText([
      "İzlenebilirlik kaydı", "Kurulum onayı", "İlk parça kaydı", "Operasyon kaydı", "Ölçüm kaydı",
    ]);
    await expect(chain.locator(".shell-chain-title").first()).toHaveText("Giriş");
    /* The table under it is still the accessible record. */
    await expect(page.getByRole("table", { name: "Kontrol Aşamaları ve Bıraktığı Kayıt" })).toHaveCount(1);
  });
});

test.describe("M12 · the measurement chain", () => {
  test("the about page's six steps read as a chain that closes on the drawing", async ({ page }) => {
    await gotoAndSettle(page, "/hakkimizda");
    const list = page.getByRole("list", { name: "Üretim akışı" });
    await expect(list).toHaveCount(1);
    await expect(list.locator(":scope > li")).toHaveCount(6);
    await expect(list.locator(".shell-chain-stamp")).toHaveText(["Datum", "Kontrol planı", "Ölçüm kaydı", "Teslim dosyası"]);
    await expect(page.locator(".shell-chain-closing")).toContainText("teknik resimle karşılaştırılır");
    const axe = await new AxeBuilder({ page }).include(".shell-chain").analyze();
    expect(axe.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  });
});

test.describe("M07 · the requirement register", () => {
  const STL = Buffer.from(
    "solid qa\nfacet normal 0 0 1\nouter loop\nvertex 0 0 0\nvertex 1 0 0\nvertex 0 1 0\nendloop\nendfacet\nendsolid qa\n",
  );

  /* Nothing leaves the machine: the form is only opened, never sent. */
  test.beforeEach(async ({ page }) => {
    await page.route("**/*", (route) => {
      const host = new URL(route.request().url()).hostname;
      if (["localhost", "127.0.0.1"].includes(host) || host.endsWith("googleapis.com") || host.endsWith("gstatic.com")) {
        return route.continue();
      }
      return route.abort();
    });
  });

  test("a sector's lines are its register, and the chosen ones open the quote as its note", async ({ page }) => {
    await gotoAndSettle(page, "/endustriyel/savunma-sanayi");
    const register = page.getByRole("list", { name: "Savunma Sanayi gereksinim sicili" });
    await expect(register).toHaveCount(1);
    await register.scrollIntoViewIfNeeded();
    await expect(register.locator(":scope > li")).toHaveCount(6);
    await expect(register.locator(".shell-register-title").first()).toHaveText("Şartname Okuma");

    await page.getByRole("checkbox", { name: /Şartname Okuma/ }).check();
    await page.getByRole("checkbox", { name: /Tahribatsız Muayene/ }).check();
    const context = page.getByRole("list", { name: "Teklife eklenen gereksinimler" });
    await expect(context.locator("li")).toHaveText(["Savunma Sanayi", "Şartname Okuma", "Tahribatsız Muayene"]);
    const axe = await new AxeBuilder({ page }).include(".shell-register").analyze();
    expect(axe.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);

    await page.getByRole("link", { name: "Bu bağlamla teklif iste" }).click();
    await expect(page).toHaveURL(/\/teklif-al$/);
    await page.locator("#rfq-cad").setInputFiles({ name: "qa-part.stl", mimeType: "model/stl", buffer: STL });
    await page.locator("form button[type='submit']").click();
    await expect(page.locator("#rfq-criticalFeatures")).toHaveValue(
      "Savunma Sanayi · sorulan gereksinimler: Şartname Okuma; Tahribatsız Muayene",
    );
  });

  test("the quote form takes context only from a page's navigation, never from the address", async ({ page }) => {
    await page.goto("/teklif-al?rfqNote=ka%C3%A7ak%20not", { waitUntil: "domcontentloaded" });
    await page.locator("#rfq-cad").setInputFiles({ name: "qa-part.stl", mimeType: "model/stl", buffer: STL });
    await page.locator("form button[type='submit']").click();
    await expect(page.locator("#rfq-criticalFeatures")).toHaveValue("");
  });
});

test.describe("M09 · the material map", () => {
  test("every record on one chart, the chosen family forward, and no count printed", async ({ page }) => {
    await gotoAndSettle(page, "/malzemeler");
    const map = page.locator("figure.shell-map");
    await expect(map).toHaveCount(1);
    await expect(map.locator("svg")).toHaveAttribute("aria-hidden", "true");
    const marks = map.locator(".shell-map-mark");
    expect(await marks.count()).toBeGreaterThan(50);
    await expect(map.locator(".shell-map-mark[data-dim]")).toHaveCount(0);

    /* The page's own family control drives the chart. */
    await page.getByRole("button", { name: /Alüminyum/ }).first().click();
    const dimmed = await map.locator(".shell-map-mark[data-dim]").count();
    expect(dimmed).toBeGreaterThan(0);
    expect(dimmed).toBeLessThan(await marks.count());

    /* The pinned stage is gone: no morph canvas on the page. */
    await expect(page.locator("main canvas")).toHaveCount(0);
    /* The page publishes no total, and the map adds none. */
    await expect(map).not.toContainText(/\b\d+\s*(malzeme|kayıt)\b/i);

    await map.locator(".shell-map-mark").first().click({ force: true });
    await expect(map.locator(".shell-map-read-name")).not.toHaveText("");
    const axe = await new AxeBuilder({ page }).include("figure.shell-map").analyze();
    expect(axe.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  });
});

test.describe("M10 · the document sheets", () => {
  test("the four published documents are filed as sheets that download the real files", async ({ page, request }) => {
    await gotoAndSettle(page, "/kalite-dosyasi");
    const sheets = page.getByRole("list", { name: "Yayımlanan kalite dokümanları" }).locator("a[download]");
    await expect(sheets).toHaveCount(4);
    await expect(sheets.first()).toContainText("KALİTE POLİTİKAMIZ");
    await expect(sheets.first()).toContainText("PDF · 79 KB");
    for (const href of await sheets.evaluateAll((links) => links.map((link) => link.getAttribute("href") ?? ""))) {
      expect(href).toMatch(/^\/belgeler\/[a-z-]+\.pdf$/);
      expect((await request.get(href)).status(), href).toBe(200);
    }
    const axe = await new AxeBuilder({ page }).include(".shell-docs").analyze();
    expect(axe.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  });
});

test.describe("M11 · the reading instrument", () => {
  test("the section being read is marked and the share read rises as the article is read", async ({ page }) => {
    await gotoAndSettle(page, "/blog/5-eksen-cnc-isleme-avantajlari");
    const nav = page.getByRole("navigation", { name: "5 Eksen CNC İşleme Avantajları bölümleri" });
    await expect(nav).toHaveCount(1);
    const links = nav.locator("ol a");
    await expect(links.first()).toHaveAttribute("aria-current", "location");
    const third = await page.evaluate(() => {
      const section = document.getElementById("takim-acisi")!;
      return Math.round(section.getBoundingClientRect().top + scrollY - innerHeight * 0.2);
    });
    await page.evaluate((y) => {
      const lenis = (window as unknown as { __lenis?: { resize?: () => void; scrollTo: (y: number, o: object) => void } }).__lenis;
      if (lenis) { lenis.resize?.(); lenis.scrollTo(y, { immediate: true, force: true }); }
      if (Math.abs(window.scrollY - y) > 2) window.scrollTo(0, y);
    }, third);
    await expect(links.nth(2)).toHaveAttribute("aria-current", "location");
    await expect(links.first()).not.toHaveAttribute("aria-current", "location");
    const percent = Number((await nav.locator(".shell-reading-pct").innerText()).match(/%(\d+)/)?.[1] ?? 0);
    expect(percent).toBeGreaterThan(20);
    await expect(nav.getByRole("button", { name: "Bağlantıyı kopyala" })).toBeVisible();
    const axe = await new AxeBuilder({ page }).include(".shell-reading").analyze();
    expect(axe.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  });

  test("below 768 the reading is held at the top of the article", async ({ page }) => {
    test.skip((page.viewportSize()?.width ?? 0) >= 768, "the bar is the phone's form of the aside");
    await gotoAndSettle(page, "/blog/5-eksen-cnc-isleme-avantajlari");
    const bar = page.locator(".shell-reading-bar");
    await expect(bar).toBeVisible();
    await expect(bar).toHaveAttribute("aria-hidden", "true");
    expect(await bar.evaluate((element) => getComputedStyle(element).position)).toBe("sticky");
  });
});

test.describe("M13 · the coordinate sheet", () => {
  test("the contact page draws its published address on a sheet and loads no map", async ({ page }) => {
    const external: string[] = [];
    page.on("request", (request) => {
      const host = new URL(request.url()).hostname;
      if (!["localhost", "127.0.0.1"].includes(host) && !/googleapis|gstatic/.test(host)) external.push(host);
    });
    await gotoAndSettle(page, "/iletisim");
    const sheet = page.locator(".shell-coord");
    await expect(sheet).toHaveCount(1);
    await expect(sheet.locator(".shell-coord-block")).toContainText("Ataşehir Mah., 8287. Sok.");
    await expect(sheet.locator(".shell-coord-block")).toContainText("35620 Çiğli / İZMİR");
    const directions = sheet.getByRole("link", { name: "Yol tarifi" });
    await expect(directions).toHaveAttribute("target", "_blank");
    await expect(directions).toHaveAttribute("href", /^https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=/);
    await expect(sheet.locator("iframe")).toHaveCount(0);
    expect(external.filter((host) => /maps|google\.com/.test(host))).toEqual([]);
    const axe = await new AxeBuilder({ page }).include(".shell-coord").analyze();
    expect(axe.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  });
});

test.describe("the module pages at every width", () => {
  /* Measured before the fix: at 375 the tolerance instrument's class table
     grew its implicit grid track to the table's min-content and pushed the
     page sideways. Every module page is laid out whole and read for width. */
  const ROUTES = [
    "/hizmetler/cnc-frezeleme", "/hizmetler/cnc-tornalama", "/hizmetler/kategori/talasli-imalat",
    "/kabiliyetler/tolerans-hassasiyet", "/kabiliyetler/kalite-kontrol", "/endustriyel/savunma-sanayi",
    "/malzemeler", "/kalite-dosyasi", "/blog/5-eksen-cnc-isleme-avantajlari", "/hakkimizda", "/iletisim",
  ];
  test("no module widens its page", async ({ page }) => {
    for (const path of ROUTES) {
      await gotoAndSettle(page, path);
      await page.locator("main .tl-band").first().waitFor();
      const overflow = await page.evaluate(() => {
        document.querySelectorAll<HTMLElement>(".tl-band").forEach((band) => { band.style.contentVisibility = "visible"; });
        return document.documentElement.scrollWidth - document.documentElement.clientWidth;
      });
      expect(overflow, `${path} is wider than its viewport`).toBeLessThanOrEqual(0);
    }
  });
});
