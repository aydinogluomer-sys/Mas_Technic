/**
 * Rota modüllerini niyet anında önden yükler.
 *
 * Rota değişiminde tarayıcı lazy chunk'ı indirip ayrıştırırken ana thread
 * bloke oluyor; bu sırada sayfa geçiş perdesi ilerlese bile etkileşim
 * gecikiyor ve ilk boyama duraklıyor (ölçüldü: chunk ayrıştırması sırasında
 * rAF geri çağrıları hiç çalışmıyor). Menü açıldığında hedef modülleri
 * arka planda çözerek bu bloğu gezinmeden ÖNCEYE taşıyoruz.
 *
 * Aynı yolu iki kez yüklemez; `import()` zaten modül önbelleğine düşer,
 * `started` seti yalnız gereksiz mikro-task üretmemek için.
 */
const started = new Set<string>();

/** Yol → modül yükleyici. Yalnız menüden erişilen halka açık rotalar. */
const loaders: Record<string, () => Promise<unknown>> = {
  "/": () => import("@/pages/Index"),
  "/hakkimizda": () => import("@/pages/Hakkimizda"),
  "/iletisim": () => import("@/pages/Iletisim"),
  "/malzemeler": () => import("@/pages/Malzemeler"),
  "/sss": () => import("@/pages/SSS"),
  "/blog": () => import("@/pages/Blog"),
  "/teklif-al": () => import("@/pages/TeklifAl"),
};

/** Parametreli aileler: yol kalıbı → aynı lazy modül. Anahtar, `started`
 *  setinde kalıbın kendisidir; aynı modül bir kez istenir. */
const patterns: [RegExp, string, () => Promise<unknown>][] = [
  [/^\/(hizmetler|kabiliyetler|endustriyel)\/kategori\/[^/]+$/, "category", () => import("@/pages/CategoryPage")],
  [/^\/(hizmetler|kabiliyetler|endustriyel)\/[^/]+$/, "detail", () => import("@/pages/ServiceDetail")],
  [/^\/malzemeler\/[^/]+$/, "material", () => import("@/pages/MalzemeKategori")],
  [/^\/blog\/[^/]+$/, "post", () => import("@/pages/BlogDetail")],
  [/^\/kabiliyet-profilleri$/, "profiles", () => import("@/pages/KabiliyetProfilleri")],
  [/^\/kabiliyet-profilleri\/[^/]+$/, "profile", () => import("@/pages/KabiliyetProfilDetay")],
  [/^\/kalite-dosyasi$/, "quality", () => import("@/pages/KaliteDosyasi")],
];

/** Tek bir yolu önden yükler. Bilinmeyen yol sessizce yok sayılır.
 *  (Niyet-bazlı tekil ön yükleme için dışarı açık tutuluyor.) */
export function prefetchRoute(path: string) {
  let key = path;
  let loader = loaders[path];
  if (!loader) {
    const match = patterns.find(([pattern]) => pattern.test(path));
    if (!match) return;
    [, key, loader] = match;
  }
  if (started.has(key)) return;
  started.add(key);
  // Hata yutulur: ön yükleme en iyi çabadır, gezinmeyi asla engellememeli.
  void loader().catch(() => started.delete(key));
}

/**
 * A-A — NİYET ANINDA ÖN YÜKLEME. Aynı kökenli bir bağlantının üstüne gelindiğinde
 * ya da odaklanıldığında hedef rotanın modülü istenir; rota perdesinin
 * bekleme anı ("pafta değişimi") böylece çoğu zaman zaten ayrıştırılmış bir
 * sayfayı okur. Tek bir belge düzeyi dinleyici, bağlantı başına sıfır iş.
 * Kaldırma fonksiyonu döner; React efekti onu temizlikte çağırır.
 */
export function installRouteIntentPrefetch(): () => void {
  if (typeof document === "undefined") return () => undefined;
  const onIntent = (event: Event) => {
    const target = event.target as Element | null;
    const anchor = target?.closest?.("a[href]") as HTMLAnchorElement | null;
    if (!anchor || anchor.target === "_blank" || anchor.origin !== window.location.origin) return;
    if (anchor.pathname === window.location.pathname) return;
    prefetchRoute(anchor.pathname);
  };
  document.addEventListener("pointerover", onIntent, { passive: true });
  document.addEventListener("focusin", onIntent);
  return () => {
    document.removeEventListener("pointerover", onIntent);
    document.removeEventListener("focusin", onIntent);
  };
}

/** Menü açılışında en olası hedefleri boşta çözer. */
export function prefetchMenuRoutes() {
  if (typeof window === "undefined") return;
  const run = () => Object.keys(loaders).forEach(prefetchRoute);
  const idle = window.requestIdleCallback;
  if (typeof idle === "function") idle(run, { timeout: 1200 });
  else window.setTimeout(run, 200);
}
