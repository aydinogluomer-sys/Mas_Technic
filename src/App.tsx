import { Suspense, lazy, useMemo, useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, useLocation, Navigate } from "react-router-dom";
import { PageTransition } from "@/components/PageTransition";
import { ScrollToTop } from "@/components/ScrollToTop";
import { SmoothScrollProvider } from "@/components/providers/SmoothScrollProvider";
import { ShellLoading, ShellRouteBoundary } from "@/components/shell/ShellStates";
/* `ScrollProgress` WAS imported here and rendered on every public route EXCEPT
   `/` — one of the three undocumented per-route chrome differences Phase 04
   was sent to resolve (`reports/baseline/shell-inventory.md` §3 S4). It is
   gone, everywhere, deliberately:

     · The landing is the design source of truth and never had it.
     · Its bar is a `linear-gradient(90deg, forge-molten, forge-amber)` — an
       orange that exists in no other public surface and in none of the
       `--tl-*` tokens the rest of the shell is built from.
     · It duplicates the scrollbar, and re-renders on every scroll frame
       through a spring plus a velocity sampler.

   The divergence is resolved by removing the outlier, not by spreading it. */
import { isHeroIntroActive } from "@/lib/hero-shell";
import { useAfterLoadIdle } from "@/hooks/useAfterLoadIdle";
/* The route loader's geometry, in the first stylesheet (see the file). */
import "@/styles/shell-boot.css";

const Index = lazy(() => import("./pages/Index").then((m) => ({ default: m.Index })));
const NotFound = lazy(() => import("./pages/NotFound").then((m) => ({ default: m.NotFound })));
const SSS = lazy(() => import("./pages/SSS").then((m) => ({ default: m.SSS })));
const GizlilikPolitikasi = lazy(() =>
  import("./pages/GizlilikPolitikasi").then((m) => ({ default: m.GizlilikPolitikasi })),
);
const KVKK = lazy(() => import("./pages/KVKK").then((m) => ({ default: m.KVKK })));
const CerezPolitikasi = lazy(() => import("./pages/CerezPolitikasi").then((m) => ({ default: m.CerezPolitikasi })));
const Hakkimizda = lazy(() => import("./pages/Hakkimizda").then((m) => ({ default: m.Hakkimizda })));
const Iletisim = lazy(() => import("./pages/Iletisim").then((m) => ({ default: m.Iletisim })));
const ServiceDetail = lazy(() => import("./pages/ServiceDetail").then((m) => ({ default: m.ServiceDetail })));
const Blog = lazy(() => import("./pages/Blog").then((m) => ({ default: m.Blog })));
const BlogDetail = lazy(() => import("./pages/BlogDetail").then((m) => ({ default: m.BlogDetail })));
/* PHASE 08 — the two surfaces §PHASE 08 requires and the site had no route
   for: the case-study/capability index + detail pair over
   `src/content/caseStudies.ts`, and the quality/resources document surface
   over the four §H PDFs. Both are registered in
   `src/components/navigation/ia.ts` under RESOURCES, so
   `e2e/landing/navigation-reachability.spec.ts` covers them rather than
   reporting them as orphans. */
const KabiliyetProfilleri = lazy(() =>
  import("./pages/KabiliyetProfilleri").then((m) => ({ default: m.KabiliyetProfilleri })),
);
const KabiliyetProfilDetay = lazy(() =>
  import("./pages/KabiliyetProfilDetay").then((m) => ({ default: m.KabiliyetProfilDetay })),
);
const KaliteDosyasi = lazy(() =>
  import("./pages/KaliteDosyasi").then((m) => ({ default: m.KaliteDosyasi })),
);
const AdminLogin = lazy(() => import("./pages/AdminLogin").then((m) => ({ default: m.AdminLogin })));
const AdminDashboard = lazy(() => import("./pages/AdminDashboard").then((m) => ({ default: m.AdminDashboard })));
const Login = lazy(() => import("./pages/Login").then((m) => ({ default: m.Login })));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword").then((m) => ({ default: m.ForgotPassword })));
const ResetPassword = lazy(() => import("./pages/ResetPassword").then((m) => ({ default: m.ResetPassword })));
const Malzemeler = lazy(() => import("./pages/Malzemeler").then((m) => ({ default: m.Malzemeler })));
const MalzemeKategori = lazy(() => import("./pages/MalzemeKategori").then((m) => ({ default: m.MalzemeKategori })));
const TeklifAl = lazy(() => import("./pages/TeklifAl").then((m) => ({ default: m.TeklifAl })));
const MusteriPaneli = lazy(() => import("./pages/MusteriPaneli").then((m) => ({ default: m.MusteriPaneli })));
const CategoryPage = lazy(() => import("./pages/CategoryPage").then((m) => ({ default: m.CategoryPage })));

/**
 * Geliştirme-yalnız yüzeyler (`/technical-preview`, `/test`).
 *
 * `import.meta.env.DEV` üretimde sabit `false` olduğu için bu üçlü ifade ölü
 * dala düşer ve Rollup dinamik import'u tamamen atar: `dist/` içinde ne
 * `DevRoutes` chunk'ı ne de oradan ulaşılan `TestHowWeWork` /
 * `TechnicalPreview` ağacı kalır. Sayfalar diskte durur, `npm run dev`'de
 * erişilebilir olmayı sürdürür.
 */
const DevRoute = import.meta.env.DEV
  ? lazy(() => import("./routes/DevRoutes"))
  : null;

const ProtectedRoute = lazy(() =>
  import("./components/ProtectedRoute").then((m) => ({ default: m.ProtectedRoute })),
);
const CustomerProtectedRoute = lazy(() =>
  import("./components/CustomerProtectedRoute").then((m) => ({ default: m.CustomerProtectedRoute })),
);
const GlobalToasts = lazy(() =>
  import("./components/GlobalToasts").then((m) => ({ default: m.GlobalToasts })),
);

const CustomCursor = lazy(() =>
  import("@/components/ui/CustomCursor").then((m) => ({ default: m.CustomCursor })),
);
const ScrollDebugPanel = lazy(() =>
  import("@/components/ScrollDebugPanel").then((m) => ({ default: m.ScrollDebugPanel })),
);

/* The route loader is a SHELL STATE now, not a library default. It used to be
   a bare `w-8 h-8 border-2 border-primary animate-spin` square — a spinner
   that belonged to no part of the design language and said nothing. The
   replacement is the shell's datum sweep with a mono status line; under
   `prefers-reduced-motion` the sweep stops and the status line carries the
   whole message. `.shell-boot` is used because this renders BEFORE any
   `PageShell` exists, so it has to bring its own ground. */
/* `bare`: the route that resolves here mounts no shared header (the panels,
   and the AuthLayout routes below), so the loader must not hold the header's
   place open for it (`shell-boot.css`). */
const PageLoader = ({ bare = false }: { bare?: boolean }) => (
  <div className="shell-boot" data-bare={bare || undefined}>
    <ShellLoading label="YÜKLENİYOR" detail="Sayfa hazırlanıyor." fullHeight={false} />
  </div>
);

/**
 * Landing için Suspense fallback'i.
 *
 * `index.html`'deki app-shell (`#hero-shell`) hero'yu ilk baytta boyuyor ve
 * giriş sekansı (Precision Born) da onun içinde yaşıyor. Opak `PageLoader`
 * buraya konduğu sürece landing'de sekansın ve hero'nun üstünü kapatıp ekranı
 * boş bir spinner'a düşürüyordu (ölçüldü: sekansın ortasında ekran tamamen
 * boşalıyordu). Sekans sürerken zaten gösterilecek bir hero var — fallback
 * hiçbir şey boyamamalı.
 *
 * Bastırma koşulu elemanın VARLIĞINA değil, sekansın GERÇEKTEN çalışmasına
 * bağlı: eski hâlinde `#hero-shell` `/` rotasında hiç kaldırılmadığı için
 * Suspense fallback'i o rotada kalıcı olarak devre dışıydı.
 */
/** Public routes rendered by `AuthLayout` (`navigation={false}`). */
const BARE_PUBLIC_ROUTES = ["/giris", "/sifremi-unuttum", "/reset-password"];

const PublicRouteLoader = () => {
  const { pathname } = useLocation();
  if (isHeroIntroActive()) return null;
  return <PageLoader bare={BARE_PUBLIC_ROUTES.includes(pathname)} />;
};


// Page transition handled by PageTransition component

const AnimatedRoutes = () => {
  const location = useLocation();

  const isPanel = useMemo(() => {
    return location.pathname.startsWith("/admin") || location.pathname.startsWith("/musteri-paneli");
  }, [location.pathname]);

  const panelRoutes = (
    <Suspense fallback={<PageLoader bare />}>
      <Routes location={location}>
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route
          path="/admin"
          element={
            <ProtectedRoute>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/musteri-paneli"
          element={
            <CustomerProtectedRoute>
              <MusteriPaneli />
            </CustomerProtectedRoute>
          }
        />
        {/* `shell={false}`: the panel branch keeps its own chrome. Giving an
            admin 404 the public navigation and the site footer would be this
            phase reaching into a shell `USER_INPUTS.md` §N puts out of scope. */}
        <Route path="*" element={<NotFound shell={false} />} />
      </Routes>
    </Suspense>
  );

  /* `ShellRouteBoundary` is INSIDE the transition and OUTSIDE `<Routes>`: a
     page that throws while rendering loses its own body and keeps the header,
     the footer and the navigation, and leaving the route clears the error
     because the boundary resets on `resetKey`. Before Phase 04 a route crash
     took the whole document down to the app-level `ErrorBoundary` card in
     `src/main.tsx`, with no way back except a reload. */
  const publicRoutes = (
    <PageTransition>
      <ShellRouteBoundary resetKey={location.pathname}>
      <Suspense fallback={<PublicRouteLoader />}>
        <Routes location={location}>
          <Route path="/" element={<Index />} />
          {/* DEV_ONLY_ROUTES:START — üretim derlemesinde `DevRoute` null olur,
              üç <Route> de hiç oluşturulmaz ve istekler `*` üzerinden 404'e
              düşer. Sözleşme e2e/shared-shell-accessibility.spec.ts'te. */}
          {DevRoute && <Route path="/technical-preview" element={<DevRoute view="technical-preview" />} />}
          {DevRoute && <Route path="/test" element={<DevRoute view="test" />} />}
          {/* DEV_ONLY_ROUTES:END */}
          <Route path="/sss" element={<SSS />} />
          <Route path="/gizlilik-politikasi" element={<GizlilikPolitikasi />} />
          <Route path="/kvkk" element={<KVKK />} />
          <Route path="/cerez-politikasi" element={<CerezPolitikasi />} />
          <Route path="/hakkimizda" element={<Hakkimizda />} />
          <Route path="/iletisim" element={<Iletisim />} />
          <Route path="/malzemeler" element={<Malzemeler />} />
          <Route path="/malzemeler/:slug" element={<MalzemeKategori />} />
          <Route path="/blog" element={<Blog />} />
          <Route path="/blog/:slug" element={<BlogDetail />} />
          <Route path="/kabiliyet-profilleri" element={<KabiliyetProfilleri />} />
          <Route path="/kabiliyet-profilleri/:slug" element={<KabiliyetProfilDetay />} />
          <Route path="/kalite-dosyasi" element={<KaliteDosyasi />} />
          <Route path="/hizmetler/kategori/:slug" element={<CategoryPage />} />
          <Route path="/kabiliyetler/kategori/:slug" element={<CategoryPage />} />
          <Route path="/endustriyel/kategori/:slug" element={<CategoryPage />} />
          <Route path="/hizmetler/:slug" element={<ServiceDetail />} />
          <Route path="/kabiliyetler/:slug" element={<ServiceDetail />} />
          <Route path="/endustriyel/:slug" element={<ServiceDetail />} />
          <Route path="/giris" element={<Login />} />
          <Route path="/sifremi-unuttum" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/teklif-al" element={<TeklifAl />} />
          <Route path="/cad-dashboard" element={<Navigate to="/teklif-al" replace />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
      </ShellRouteBoundary>
    </PageTransition>
  );

  return isPanel ? panelRoutes : publicRoutes;
};

const AppContent = () => {
  const location = useLocation();

  // Konami Code easter egg
  useEffect(() => {
    const KONAMI = ["ArrowUp","ArrowUp","ArrowDown","ArrowDown","ArrowLeft","ArrowRight","ArrowLeft","ArrowRight","b","a"];
    let idx = 0;
    const handler = (e: KeyboardEvent) => {
      if (e.key === KONAMI[idx]) {
        idx++;
        if (idx === KONAMI.length) {
          document.body.style.transition = "filter 0.3s";
          document.body.style.filter = "hue-rotate(45deg)";
          setTimeout(() => {
            document.body.style.filter = "hue-rotate(0deg)";
            setTimeout(() => { document.body.style.filter = ""; }, 500);
          }, 2000);
          idx = 0;
        }
      } else {
        idx = 0;
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const isPanel = useMemo(() => {
    return location.pathname.startsWith("/admin") || location.pathname.startsWith("/musteri-paneli");
  }, [location.pathname]);

  /* Toasts mount after `load` and an idle slice, not with the first paint:
     nothing on any route can raise one before the reader has acted, and the
     two toaster libraries were 5.7 KB gzip of every first visit. shadcn's
     `toast()` keeps its queue in module state, so a call that ever did land
     earlier is shown when the toaster mounts. */
  const toastsReady = useAfterLoadIdle();

  const content = (
    <>
      <a
        href="#main-content"
        className="shared-skip-link fixed z-[10005] -translate-y-24 bg-background px-4 py-3 text-sm font-semibold text-foreground shadow-lg focus:translate-y-0"
      >
        Ana içeriğe geç
      </a>
      <div id="shared-header-host" />
      <ScrollToTop />
      <AnimatedRoutes />
      {/* ── PER-ROUTE CHROME, DECIDED (Phase 04) ─────────────────────────
          Three global layers used to differ per route with no stated reason
          (`reports/baseline/shell-inventory.md` §4). Each is now settled:

          GlobalToasts — EVERY public route, `/` included. It was suppressed
            only on the landing, which meant a toast fired from the landing's
            band 13 RFQ hand-off had no surface to render into and was lost
            silently. A-A redesign: still everywhere, but mounted after load
            + idle (see `toastsReady`) instead of with the first paint.

          ChatBot — no longer a floating launcher (2026-10-29). The fixed
            button covered the last letters of every lead line at 1440 and
            the hero part, the spec grid and body copy at 375. The chat is
            opened from the pages where a question is asked — the SSS hero
            and the contact studio (`shell/ChatLauncher.tsx`, `ChatEntry`) —
            and the chunk still loads on intent.

          ScrollProgress — removed from every route. See the import block. */}
      {toastsReady && (
        <Suspense fallback={null}>
          <GlobalToasts />
        </Suspense>
      )}
      {import.meta.env.DEV && (
        <Suspense fallback={null}>
          <ScrollDebugPanel />
        </Suspense>
      )}
    </>
  );

  return isPanel ? content : <SmoothScrollProvider>{content}</SmoothScrollProvider>;
};

/* No QueryClient or Tooltip provider: nothing in the app uses React Query or
   the Radix tooltip, and both sat in the entry chunk of every page. */
export const App = () => (
  <BrowserRouter>
    <PointerCursor />
    <AppContent />
  </BrowserRouter>
);

const PointerCursor = () => {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(hover: hover) and (pointer: fine)");
    const update = () => setEnabled(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  if (!enabled) return null;
  return (
    <Suspense fallback={null}>
      <CustomCursor />
    </Suspense>
  );
};
