import TechnicalPreview from "@/pages/TechnicalPreview";
import { TestHowWeWork } from "@/pages/TestHowWeWork";

/**
 * Geliştirme-yalnız yüzeyler.
 *
 * `/technical-preview` ve `/test` yayınlanabilir sayfalar değil: birincisi
 * `/` ile birebir aynı ağacı basan taranabilir bir kopya, ikincisi kendi
 * metninde "yalnızca sticky horizontal scroll davranışını doğrulamak için"
 * var olduğunu söyleyen bir deney sayfası.
 *
 * İkisi de `npm run dev` altında erişilebilir kalır; üretim derlemesinde ise
 * `App.tsx` bu modülü `import.meta.env.DEV` yanlış olan ölü bir dalda tutar,
 * böylece Rollup dinamik import'u ve buradan ulaşılan tüm ağacı `dist/`
 * dışında bırakır.
 *
 * A-A redesign: the third surface, `/legacy-landing` (the old GSAP landing,
 * `LandingFlow` and its tree), was retired with its dev-only test project.
 */
export type DevRouteView = "technical-preview" | "test";

export default function DevRoute({ view }: { view: DevRouteView }) {
  if (view === "test") return <TestHowWeWork />;
  return <TechnicalPreview />;
}
