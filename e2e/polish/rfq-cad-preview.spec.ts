import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test, type Page } from "@playwright/test";
import { gotoAndSettle } from "../helpers";

/* Round 2, items 6 + 19 — the quote studio's upload step and its 3D preview,
   exercised in a real browser. No request leaves the machine: every
   non-loopback request is aborted, so nothing reaches Supabase. The full
   submit pipeline (upload → function → reference) is covered with a sealed
   network by e2e/qa-p09a-rfq-form.spec.ts. */

const CUBE_STL = Buffer.from(`solid cube
${[
  [[0,0,0],[10,0,0],[10,10,0]],[[0,0,0],[10,10,0],[0,10,0]],
  [[0,0,20],[10,10,20],[10,0,20]],[[0,0,20],[0,10,20],[10,10,20]],
  [[0,0,0],[0,0,20],[10,0,20]],[[0,0,0],[10,0,20],[10,0,0]],
  [[0,10,0],[10,10,20],[0,10,20]],[[0,10,0],[10,10,0],[10,10,20]],
  [[0,0,0],[0,10,20],[0,0,20]],[[0,0,0],[0,10,0],[0,10,20]],
  [[10,0,0],[10,0,20],[10,10,20]],[[10,0,0],[10,10,20],[10,10,0]],
].map((t) => `facet normal 0 0 0\n outer loop\n${t.map((v) => `  vertex ${v.join(" ")}`).join("\n")}\n endloop\nendfacet`).join("\n")}
endsolid cube
`);

const CUBE_OBJ = Buffer.from(`v 0 0 0
v 30 0 0
v 30 30 0
v 0 30 0
v 0 0 5
v 30 0 5
v 30 30 5
v 0 30 5
f 1 2 3 4
f 5 8 7 6
f 1 5 6 2
f 2 6 7 3
f 3 7 8 4
f 4 8 5 1
`);

const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), "..", "fixtures", "cad");
/** 300 × 300 × 300 mm solid. */
const STEP = readFileSync(join(FIXTURES, "sample-cube.stp"));
/** One untrimmed 10 × 10 mm B-spline patch: an open surface. */
const IGES = readFileSync(join(FIXTURES, "sample-patch.igs"));
/** The STL cube again (10 × 10 × 20 mm), packaged as 3MF. */
const CUBE_3MF = readFileSync(join(FIXTURES, "sample-cube.3mf"));
/** Thousands are grouped with a narrow no-break space. */
const N = (text: string) => text.replace(/ /g, " ");

async function seal(page: Page) {
  await page.route("**/*", (route) => {
    const host = new URL(route.request().url()).hostname;
    if (["localhost", "127.0.0.1"].includes(host) || route.request().url().startsWith("data:")) return route.continue();
    // fonts may load from Google; everything else (Supabase) is refused
    if (host.endsWith("googleapis.com") || host.endsWith("gstatic.com")) return route.continue();
    return route.abort();
  });
}

async function openPreview(page: Page, name: string, mimeType: string, buffer: Buffer) {
  await page.locator("#rfq-cad").setInputFiles({ name, mimeType, buffer });
  await page.getByRole("button", { name: "3B önizlemeyi aç" }).click();
  const plate = page.locator(".shell-plate").filter({ hasText: "PLAKA 3B" });
  await expect(plate.locator("canvas")).toBeVisible({ timeout: 30_000 });
  await expect(plate).toContainText(/X [\d.,]+ · Y [\d.,]+ · Z [\d.,]+ mm/, { timeout: 60_000 });
  return plate;
}

/** The title block under the plate: drawing number, box, volume, area, triangles. */
const readout = (page: Page) => page.locator(".shell-meta-row").filter({ hasText: "SİZİN PARÇANIZ" });

test.describe("quote studio — upload step and 3D preview", () => {
  test.skip(({ isMobile }) => isMobile, "WebGL preview measured on desktop");
  test.setTimeout(180_000);

  test.beforeEach(async ({ page }) => {
    await seal(page);
    await gotoAndSettle(page, "/teklif-al");
  });

  test("the studio has no site footer and keeps its three steps", async ({ page }) => {
    await expect(page.getByRole("heading", { level: 1, name: "Hassas Fiyat Teklifi Alın" })).toBeVisible();
    await expect(page.locator("footer.tl-footer")).toHaveCount(0);
    await expect(page.getByRole("navigation", { name: "Teklif adımları" }).getByRole("button")).toHaveCount(3);
  });

  test("a wrong file type is refused with a persistent error", async ({ page }) => {
    await page.locator("#rfq-cad").setInputFiles({ name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("x") });
    await expect(page.locator("div.shell-notice[data-tone='error']")).toBeVisible();
  });

  test("next without a file asks for one, and stays on step 1", async ({ page }) => {
    await page.locator("form button[type='submit']").click();
    await expect(page.locator("div.shell-notice[data-tone='error']")).toBeVisible();
    await expect(page.getByRole("button", { name: /01 CAD/ })).toHaveAttribute("aria-current", "step");
  });

  test("STL renders and is measured: box, volume, surface area, triangles", async ({ page }) => {
    const plate = await openPreview(page, "cube.stl", "model/stl", CUBE_STL);
    await expect(plate).toContainText("X 10.00 · Y 10.00 · Z 20.00 mm");
    const block = readout(page);
    await expect(block).toContainText("10.00 × 10.00 × 20.00 mm");
    await expect(block).toContainText(N("2 000 mm³"));
    await expect(block).toContainText(N("1 000 mm²"));
    await expect(block).toContainText("ÜÇGEN12");
    await expect(page.getByText("Bu biçim birim taşımaz")).toBeVisible();
  });

  test("OBJ renders and is measured", async ({ page }) => {
    const plate = await openPreview(page, "plate.obj", "model/obj", CUBE_OBJ);
    await expect(plate).toContainText("X 30");
    await expect(readout(page)).toContainText(N("4 500 mm³"));
  });

  test("3MF is unpacked in the browser and measured like the STL it carries", async ({ page }) => {
    const plate = await openPreview(page, "cube.3mf", "model/3mf", CUBE_3MF);
    await expect(plate).toContainText("X 10.00 · Y 10.00 · Z 20.00 mm");
    await expect(readout(page)).toContainText(N("2 000 mm³"));
  });

  test("STEP is tessellated in the browser and measured as a closed solid", async ({ page }) => {
    await openPreview(page, "cube.stp", "model/step", STEP);
    await expect(readout(page)).toContainText(N("27 000 000 mm³"));
  });

  test("IGES is tessellated in the browser; an open surface has no volume", async ({ page }) => {
    const plate = await openPreview(page, "patch.igs", "model/iges", IGES);
    await expect(plate).toContainText("X 10.00 · Y 10.00 · Z 0.00 mm");
    await expect(readout(page)).toContainText("AÇIK YÜZEY — ÖLÇÜLMEDİ");
  });

  test("the A-A section reads in the file's own coordinates and follows its slider", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await openPreview(page, "cube.stl", "model/stl", CUBE_STL);
    const block = readout(page);
    await expect(block).not.toContainText("KESİT A-A");

    await page.getByRole("button", { name: "KESİT A-A" }).click();
    await expect(page.getByRole("button", { name: "KESİT A-A" })).toHaveAttribute("aria-pressed", "true");
    /* Z runs 0–20 in the file; halfway is the middle of the part. */
    await expect(block).toContainText("KESİT A-AZ 10.00 mm");

    const depth = page.getByRole("slider", { name: "Kesit derinliği" });
    await depth.focus();
    for (let i = 0; i < 25; i += 1) await depth.press("ArrowLeft");
    await expect(depth).toHaveValue("25");
    /* Depth is measured from the reader's side: a quarter down from the top face. */
    await expect(block).toContainText("KESİT A-AZ 15.00 mm");

    await page.getByRole("button", { name: "X", exact: true }).click();
    await expect(block).toContainText(/KESİT A-AX [\d.]+ mm/);
    for (const view of ["ÖN", "ÜST", "YAN", "İZO"]) await page.getByRole("button", { name: view, exact: true }).click();
    await page.getByRole("button", { name: "ÇELİK" }).click();
    await expect(page.getByRole("button", { name: "ÇELİK" })).toHaveAttribute("aria-pressed", "true");
    expect(errors).toEqual([]);
  });

  test("step 2 validates required fields and step 3 shows the review", async ({ page }) => {
    await page.locator("#rfq-cad").setInputFiles({ name: "cube.stl", mimeType: "model/stl", buffer: CUBE_STL });
    await page.locator("form button[type='submit']").click();
    await expect(page.locator("#rfq-name")).toBeVisible();
    await page.locator("form button[type='submit']").click();
    await expect(page.locator("#rfq-email-error")).toBeVisible();
    await page.locator("#rfq-name").fill("Test Kullanıcı");
    await page.locator("#rfq-company").fill("Test Makina");
    await page.locator("#rfq-email").fill("test@example.com");
    await page.locator("form button[type='submit']").click();
    await expect(page.locator("form button[type='submit']")).toHaveText(/Teklif talebini gönder/);
  });
});
