const { createRequire } = require("node:module");
const req = createRequire("C:/Users/Trade Bilisim/precision-dynamics-hub-main/package.json");
const { chromium } = req("@playwright/test");
const path = require("node:path");
const fs = require("node:fs");

const EXE = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const OUT = "C:/Users/Trade Bilisim/precision-dynamics-hub-main/reports/qa/aa-okuma-cizgisi";
const BASE = process.env.QA_BASE || "http://localhost:4173";

async function launch() {
  return chromium.launch({ executablePath: EXE, headless: true });
}
async function ctx(browser, { w = 1440, h = 900, reduce = false, mobile = false, touch = false } = {}) {
  const c = await browser.newContext({
    viewport: { width: w, height: h },
    reducedMotion: reduce ? "reduce" : "no-preference",
    deviceScaleFactor: 1,
    hasTouch: touch,
    isMobile: mobile,
  });
  return c;
}
module.exports = { chromium, launch, ctx, OUT, BASE, path, fs, req };
