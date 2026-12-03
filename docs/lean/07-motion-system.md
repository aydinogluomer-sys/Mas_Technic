# 07 · Motion System — Mas Technic

## Temel İlke
Her animasyon işlevsel: yönlendirme, hiyerarşi, geri bildirim. Dekoratif yok.

---

## Scroll: Lenis → GSAP Sync

```typescript
// SmoothScrollProvider.tsx — tek doğru yer
const lenis = new Lenis({ lerp: 0.065, duration: 1.4, wheelMultiplier: 0.75 })
window.__lenis = lenis
lenis.on('scroll', () => ScrollTrigger.update())
gsap.ticker.add((time) => lenis.raf(time * 1000))
gsap.ticker.lagSmoothing(0)
// Mobile (<768px): Lenis yok, native scroll
// Admin/müşteri panel: Lenis devre dışı
```

## ScrollTrigger Pattern
```typescript
useEffect(() => {
  const ctx = gsap.context(() => {
    gsap.from(el, {
      scrollTrigger: { trigger: el, start: 'top 80%', scrub: 1 },
      y: 60, opacity: 0, duration: 0.8, ease: 'power3.out'
    })
  }, containerRef)
  return () => ctx.revert()
}, [])
```

---

## Hero 4-Phase Choreography

- **Phase 1 (0–45%):** MAS mask grows, content fades up, header hides
- **Phase 2 (45–60%):** PAUSE — section pinned, no change
- **Phase 3 (60–88%):** Horizontal slide — Hero ←, QuickQuote → (100vw each)
- **Phase 4 (88–100%):** Lava pour (`--lava-fill` 0→100%) + heat distortion

---

## Reveal Primitives

| Pattern | Hook | Detay |
|---------|------|-------|
| Clip-Path | `useClipReveal` | `inset(0 100% 0 0)` → `inset(0)`, 0.9s, industrial ease |
| Split Text | `useSplitTextReveal` | Char-bazlı, stagger 0.035s, rotateY 90→0 |
| Batch Stagger | `useStaggeredReveal` | `ScrollTrigger.batch()`, 3 per batch, 0.08s stagger |

---

## Page Transition

```
Mevcut:  exit 0.6s / enter 0.6s, single overlay
Phase 4: exit 0.4s / enter 0.6s, forge-teal (std) / forge-molten (CTA)
```

---

## Mikro-Etkileşimler

- **MagneticButton:** Mouse follow %30, spring stiffness:120 damping:18
- **Card hover:** `translateY(-4px)` + molten border glow, 0.25s industrial ease
- **brutal-link:** `scaleX(0→1)` underline, 0.4s industrial ease

---

## Süre Ölçeği — üç seviye, dördüncüsü yok

| Seviye | Süre | TS | CSS | Ne zaman |
|--------|------|----|-----|----------|
| micro | 0.22s | `MOTION_LEVEL.micro` | `--tl-dur-micro` | Tek bir kontrolün yanıtı: hover, focus, toggle |
| standard | 0.35s | `MOTION_LEVEL.standard` | `--tl-dur-short` | Varsayılan: bir öğe girer, çıkar, çözülür |
| cinematic | 0.62s | `MOTION_LEVEL.cinematic` | `--tl-in` | Sadece anlatı anları: menü açılışı, bant girişi |
| (stagger) | 65ms | `MOTION_STEP` | `--tl-step` | Kardeşler arası gecikme — süre değil |
| reduced | 0 | `MOTION_REDUCED` | — | Kapalı, "hızlı" değil |

Menü (`navigation.css`) aynı üç değeri doğrudan CSS token'larıyla kullanır: `--tl-dur-micro` / `--tl-dur-short` / `--tl-in`.
Ölçeğe oturmayan bir süre yeni bir seviye değil, yanlış sınıflanmış bir
seviyedir; istisna ancak ölçülmüş bir gerekçe yorumuyla kalır
(`ROUTE_TRANSITION.holdDuration`).

Eğrisi iki tane: `MOTION_EASE.enter` (`--tl-ease-out`, GSAP'te `power3.out`)
ve `MOTION_EASE.precision` (kesme/klip). Üçüncüsü yok.

---

## Reduced Motion (Zorunlu)

**Framer Motion kullanan her şey `@/components/shell/motion`'dan `motion`
import eder — `framer-motion`'dan DEĞİL.** Bu primitive, kullanıcı reduced
motion istediğinde reveal'i animasyonun biteceği duruma anında çözer
(`initial=false`, `whileInView` → `animate`, `viewport` düşer, süre 0).

Neden: `whileInView` IntersectionObserver'a bağlıdır ve Framer bu kapıyı
reduced-motion için kaldırmaz. Sonuç, bozulmuş animasyon değil, **kaybolmuş
içerik** olur (defect B28: `/hizmetler/cnc-frezeleme` 186 metin öğesi).

```typescript
// GSAP tarafı — değişmedi
const prefersReduced = usePrefersReducedMotion()
if (prefersReduced) { gsap.set(el, finalState); return }
```
CSS: `@media (prefers-reduced-motion: reduce) { ... }`

Doğrulama: `node scripts/motion-audit.mjs --mode=rest` (içerik gizli mi),
`--mode=enabled` (karşı kanıt: reveal'ler hâlâ çalışıyor mu),
`--mode=guard` (kimse primitive'i atlamış mı).

---

## Motion Ritmi (Section Düzeni)

```
Hero/CNCStory/Industries/FinalCTA → HIGH
HowWeWork/Capabilities          → CALM
Services/Materials              → MEDIUM
Testimonials/FAQ                → LOW (silence zone)
```
En az bir silence zone zorunlu.

---

## Hareket Dilbilgisi — İÇERİK TÜRÜNE göre, banda göre değil

Süre ölçeği bir hareketin NE KADAR sürdüğünü söyler; dilbilgisi NE OLDUĞUNU
söyler. Bir bandın nasıl geldiği, ne taşıdığını anlatmak zorundadır. Aksi
hâlde hareket anlam değil gecikme ekler — nitekim eski katmanda 03, 05, 06,
07, 10, 12, 13 ve 14 aynı `opacity` + `translateY` çiftini kullanıyordu.

Eşleme **türe** bağlıdır: aynı türden içerik taşıyan yeni bir bant yeni bir
dil icat etmez, aşağıdakini konuşur.

| # | Dilbilgisi | İçerik türü | Jest | Nerede (`styles/technical-landing.css`) |
|---|-----------|-------------|------|------------------------------------------|
| G1 | **DRAW → LOCK** | teknik çizgi işi | çizgi çizilir, değeri ucuna basılır | 02 hero kılavuz çizgileri + ölçü kutuları; 10 ıslak imza |
| G2 | **PRINT** | kâğıt kanıt | sayfa yukarıdan aşağı ortaya çıkar, dikey yol YOK | 07 ölçüm raporları, 10 sertifikalar |
| G3 | **EXPOSE → CALIBRATE** | koyu cihaz paneli | panel raydan sağa açılır, sonra sayılar netleşir | 06 NEXUS |
| G4 | **RESOLVE → VERIFY** | veri tablosu | satırlar çözülür, SONUÇ hücresi en son yazılır | 06 iş emirleri, 07 ölçüm tabloları |
| G5 | **REVEAL** | görsel | perde + ≤1.07 ölçek oturması | 05 süreç, 08 sektörler, 09 manifesto |
| G6 | **SETTLE** | düz metin — sessiz varsayılan | opaklık + ≤10px yol, `--tl-dur-short` | 03, 05 adımlar, 11, 12, 13 tabanı, 14 |

Beşinin hiçbirini hak etmeyen her şey G6'dır. G6 bir başarısızlık değil,
varsayılandır.

### Üç zirve — ve bedeli

Sayfada tam olarak üç büyük an vardır. Dördüncüsünü eklemek üçünü birden
küçültür.

1. **02 HERO** — parça kahramandır: karanlıktan çıkar (`tl-part-expose`),
   ölçülür (`tl-draw-measure`), değerleri kilitlenir (`tl-label-lock-*`).
   Sayfanın tek anlamlı etkileşimi de buradadır: bir ölçünün üzerine gelmek o
   ölçünün kılavuz çizgisini ve pasaporttaki karşılığını birlikte aydınlatır,
   kalanı geri çeker. Yeni sekme durağı açmaz — zaten görünen iki bilgiyi
   ilişkilendirir, hiçbirini gizlemez.
2. **09 MANİFESTO** — "Hassasiyet iddia edilmez. **Ölçülür.**" İddia
   canlandırılmaz, ölçülür: sözcüğün altında iki uzatma çizgisi dışarıdan
   içeriye kapanır, sonra sözcük harf aralığını toplayarak yerine oturur.
3. **13 RFQ** — devir teslim: bırakma alanı ortadan dışa doğru açılır.

Zirveleri korumak için **bilinçli olarak susturulanlar**: 03 (dikey yol
kaldırıldı, .62s → .35s), 04 (görüş alanı dışında durdurulur), 11 (altı ayrı
gecikme tek blok geçişine indi), 12 (yol kaldırıldı).

### Mobil = daha az şey, daha yavaş değil

G2–G5 ve iki zirvenin destek katmanları `@media (min-width: 768px)` içindedir.
Mobilde animasyonlu **birim değişir**: tek tek kart/hücre/satır değil, onları
taşıyan kap tek bir sessiz geçişle gelir. Manifesto zirvesi mobilde de durur
ama tek jeste iner (başlığın satır açılışı).

Ölçüldü — `node scripts/motion-audit.mjs --mode=density`:

| | 1280 | 375 |
|---|---|---|
| `transitioned` | 132 | 58 |
| `animated` | 9 | 5 |
| `transformed` | 23 | 15 |

`e2e/landing/motion-grammar.spec.ts` bu farkı bir eşikle değil bir
KARŞILAŞTIRMAYLA sabitler; eşik, ikisi birbirine yaklaşırken bile geçmeye
devam ederdi.

### Bant lead'leri — tek ekranlık posterler (2026-10-30)

Sahip, atipo'nun Round 8 örnek sayfasını göstererek: "agresif, tüm ekranı
kaplayan (oversized) İsviçre tarzı tipografik poster tasarımını görsel olarak
değil; gerçek HTML metinleri, CSS Grid ve clamp() kullanarak birebir kodla."
Bir perdeyi açan bandın lead'i (05, 08, 12, footer) artık bir posterdir
(`band-lead.css`, `docs/lean/06` "The poster face"): başlığın her cümle
parçası master sütunları dolduran bir satır, yanında bandın kendi indeks kaydı.

- **Rampa aynı mekanizma:** lead poster + iki bacak (koşarken 50svh, dinlenmede
  38svh); `contain` aralığında kendi view timeline'ı zemini rampadan geçirir.
  Poster ekranı tam olarak zemin bronzdan geçerken, mürekkebin taraf
  değiştirdiği anda doldurur. Kaydırmada script yok; posterin içinde hiçbir
  şey hareket etmez (eski satır kayması kaldırıldı — poster durur).
  **2026-11-01'de değişti:** 05, 08 ve 12 artık yaklaş → otur → bekle →
  bırak ile okunur (aşağıdaki bölüm); footer bu maddeyle kalır.
- **Ölçüm yok:** satırların boyu önceden hesaplanmış `--fit`'tir
  (`scripts/fonts/poster-fit.mjs` → `poster-fit.ts`); kelime yığını
  tasarımının çalışma anı ölçümü mobil TBT'ye +0,4–1,4 s yazıyordu, burada 0.
- **Dinlenmede:** plato tam posterin arkasında (`--lead-pad`'den
  `100% − --lead-pad`'e); golden'lar ve azaltılmış hareket bunu gösterir.
- **Telefon:** ilk cümle parçasının kelimeleri alt alta, her biri kendi
  kapsayıcısı; SSS soruları gövdede kalır.
- **Footer:** iki satır olduğu gibi yolculuk eder (aşağıda); `lead-travel.ts`
  boyutu artık satırın kelimesinden okur (başlık küçük yazılır).
- **Kısa ekran** (`max-height: 720px`, ≥1024): tavan 28svh, header payı 24 px;
  poster tek ekranda kalır, uzun satır tavana takılıp sağını boş bırakabilir.
- **Zirve değil:** 02 / 09 / 13 zirve olarak kalır.
- **Test:** `landing-acts` — her satırın mürekkebi kutusunun sağ kenarına
  ulaşır, geçmez (tavana takılan satır hariç); poster bacaklar arasında en az
  bir ekran; dinlenmede plato sınırları `--lead-pad`'den okunur.

### Bant lead'leri, ikinci tur — yaklaş → otur → bekle → bırak (2026-11-01)

Sahibin isteği: "Animasyon olacağı için hareket mimarisini kur; her
hareketinde yazıların yerleşim konumu doğru olsun. En son en kusursuz konuma
tamamen yerleşene kadar hafif bir duraksama, tam oturunca aşağı scroll
başlasın." Sahibin incelemesi "poster durur" kararını sitenin "dev başlık
kaydırarak okunur" ilkesine aykırı buldu. 05, 08 ve 12'nin posterleri bir
SAHNE üzerinde durur (`.tl-poster-stage`, `band-lead.css` RUNNING):

| Evre | Lead'in kaydırma ilerlemesi | Ne olur |
|---|---|---|
| Giriş | `entry` | Sahne sayfayla yükselir; ilk satır yoluna çıkar (`entry 60%`'tan). |
| Yaklaşma | `contain 0–70%` | Sahne tutulur. Satırlar yalnız kendi satırlarında yatay kayar: birincisi sağdan, ikincisi soldan (`±70cqi`), not en son (`contain 45–70%`). Kayan yazı başlığın gutter'ında kırpılır (`clip-path`). Zemin aynı aralıkta rampadan geçer; bronz, mürekkebin taraf değiştirdiği yer, yarısında (`contain 35%`). |
| Bekleme | `contain 70–100%` | Hiçbir şey hareket etmez: poster kendi perdesinin zemininde oturmuş durur, okur kaydırmaya devam eder. "Hafif duraksama" budur. |
| Bırakma | `exit` | Sahne kompozisyonu bozulmadan sayfayla gider; gövde aynı zeminde gelir. |

- **Emsal ve kurallar:** tutma CSS `position: sticky`'dir — hero ve
  manifesto da öyle tutulur (`landing-aa.css`; docs/lean/14 "pin yok").
  ScrollTrigger pin yok, kaydırmada script yok, kilitleme ya da snap yok.
  Lead'in boyu `100svh + --lead-approach + --lead-hold` (70 + 30svh;
  telefonda 49 + 21): oturma her genişlikte koşunun %70'inde.
- **Her an doğru konum:** satırların dikey yeri sahne grid'inde sabit;
  yalnız `transform` ve `opacity` değişir, iki satır birbirine binemez.
  Sahnenin ilk satırı header payıdır; tutulduğu sürece yazı header'ın altına
  girmez. Oturma eğrisi `--tl-ease-seat` (`cubic-bezier(.3, .55, .2, 1)`):
  yolun çoğu erken, uzun ve yumuşak bir iniş.
- **Odak:** nottaki bir link odak alırsa not o an oturmuş haline geçer
  (`:focus-within` animasyonu kaldırır); klavyeyle gelen okur görünmez bir
  linkte kalmaz. Not satırlar gibi soluk (.22) başlar, hiç görünmez olmaz:
  linkleri yol boyunca canlıdır, görünmez bir hedef olmaz. Kayan not da
  kendi gutter'ında kırpılır; odak alan linkin notu kırpılmaz, halkası
  gutter'a taşabilir.
- **Her yükseklikte tek ekran:** sahne bir ekran boyundadır; kısa ve yatay
  ekranlarda satırlar ekranın odasıyla sınırlanır (`docs/lean/06`), böylece
  sahne tutulurken poster hep bütün görünür. Rusça/Çince sarmalı satırlar da
  aynı odaya uyar.
- **Dinlenmede** (azaltılmış hareket, scroll timeline'ı olmayan motorlar —
  Firefox): sahne tutulmaz, hiçbir şey hareket etmez; poster 38svh'lik iki
  bacak arasındaki bronz platoda durur (ilk turdaki sözleşme).
- **Ray aleti** (zengin profil): `data-mixed` tetikleyicisi artık bronz
  anında: koşan sahneli lead'de `top+=(--lead-approach / 2) top`
  (`--lead-approach` `@property` ile kayıtlı, piksel olarak okunur, her
  refresh'te yeniden hesaplanır); dinlenmede ve footer'da eskisi gibi lead'in
  ortası ekranın ortasında.
- **Zirve değil:** bekleme kısadır (30svh; hero 100svh, manifesto 80svh
  tutulur). Lead'ler perde açılışıdır; 02 / 09 / 13 zirve olarak kalır.
- **Footer:** sahne ve bekleme yok; Temas → Taşıma → Geçme → Oturma
  yolculuğu (`lead-travel.ts`) sürer. Kompozisyon (Synthix: ikinci satır
  kenardan kenara, birincisi yedi sütunda küçük kademe) ve gutter değişti;
  yolculuk buna üç yerde uyarlandı:
  - temasta sütuna zaten sığan satır sol kenarını korur (yalnız sütundan
    geniş satır sağ kenarından tutulur); kademe satırı sağa savrulup geri
    gelmiyordu;
  - butonların yanında oturan bloğun boyunu butonların aralığı belirler,
    tavan (`--tl-type-lead-seat`) yalnız istif hücresinde bağlar; kısa
    kademe bloğu alçalttığı için 1180–1330 px'te tavan bloğu butonlardan
    2,7 px kısa bırakıyordu;
  - inişin yumuşatması sayfanın sonuna kalan yoldan geniş olamaz
    (`endP`): blok sayfa bitmeden koltuğa tam oturur.
  `measureLead` boyutu satırın kendisinden okur.
- **Test:** `landing-acts` — yaklaşmada sahne tepede tutulur, satırlar
  hareket halinde ve gutter'da kırpılır, birbirine binmez; oturma ve
  beklemede üç örnekte hiçbir parça hareket etmez, 0,5 px'ten fazla kaymaz;
  bırakmada sahne sayfayla gider. Rampa testi bronzu yaklaşmanın ortasında,
  bitişi oturmada ve beklemede arar; ray aleti testi bronzun iki yanında.

### Datum — posterden gövdeye geçiş (2026-11-02)

Sahibin sorunu: eskiz görünümlü bantlarda büyük yazıdan sonra bölümün gövdesi
gelince çizgiler kayboluyor, kopukluk oluyor. Önerilen ve prototipte onaylanan
çözüm (claude.ai/artifact/1mpH8orG5HeMf4my6RcvKw, sahip: "Uygula"): posterin
altına bir referans çizgisi (datum) çekilir, gövdenin çizgileri ondan türer.
Plan: `docs/landing-redesign/16-poster-mimarisi-datum-plani.md`.

| An | Lead'in ilerlemesi | Ne olur |
|---|---|---|
| Bekleme içinde | `contain 78–96%` | Kompozisyonun altına, sahnenin tam tabanına kıl çizgisi çizilir (sahibin Figma düzenlemesi, 2026-11-03) (lead mürekkebinin %34'ü). 05 raydan başlar ve rayla köşe yapar; 08 ortadan iki yana; 12'de "Tüm sorular" okundan bir kılavuz çizgisi iner (`contain 76–83%`), datum oradan iki yana açılır (CSS anchor positioning; desteklemeyen motorda raydan). Çizgi yazının içinden geçmez. |
| Bırakma | `exit` | Sahne sayfayla gider; datum gövdenin üst kenarının tam kendisi olarak kalır. |
| Gövde girişi | çizginin kendi `view()` girişi, `entry 0 + k·70px → 320px + k·70px` | 05'in üç adım ayracı (4, 7, 10. kolonlar) ve 12'nin kaynaklar ayracı (8. kolon) datumdan aşağı sırayla uzar (`LeadExtLines`, `scaleY`). Temsil ettikleri gerçek kenarlıklar bu sırada saydamdır. Yalnız ≥1181px: altında o çizgiler yataylaşır ya da kalkar, asılları durur. 08'in dikey çizgisi yok (plaka yapışkan ve kendi çerçevesi var); datumu var. |

- **Yalnız transform**, script yok, pin yok. Dinlenmede (azaltılmış hareket,
  Firefox) sahnede datum çizilmez; gövdenin üst kenarı ince bir çizgidir
  (datumun dinlenme hâli), dikey çizgiler bugünkü gibi durur.
- **Kayan bant numarası:** raydaki numara bandı geçerken header'ın altında
  tutulur, bandın sonuyla gider (`shell.css`, CSS sticky). Lead'li bantlarda
  yalnız koşarken: bant lead'in timeline'ını kaldırır (`timeline-scope:
  --lead`), numaranın mürekkebi bronzda lead'inkiyle döner. Dinlenmede lead
  bantlarının numarası bandın tepesinde kalır (rampanın her basamağından tek
  renkle geçmesin diye).
- **Kompozisyonların girişi:** tek boy satırlar (05, 08) sırayla gelir, tekler
  sağdan çiftler soldan (`--i`, `--dir`; `contain i·6% → 42% + i·4%`), kendi
  gutter'larında kırpılır; küçük register ve 12'nin indeks kolonları notun
  aralığında (`contain 45–70%`, B ve C birer adım geç). Odak alan link anında
  oturmuş hâline geçer.
- **Test:** `landing-acts` — beklemenin başında datum çizilmemiş, sonunda
  kenardan kenara çizilmiş, yazının altında ve sahnenin içinde; bırakmada
  gövdenin üst kenarı; 05'in ayraçları gövde girince uzamış,
  asılları saydam; 05'in numarası bant boyunca header'ın altında.

### Footer kapanışı — Temas → Taşıma → Geçme → Oturma (2026-10-29)

Sahibin isteği: "Toleransı siz yazın" kaybolmasın; üste çarpsın, aşağı
sürüklensin, "gerisini ölçelim"i alsın ve footer'daki yerine otursun.
Footer lead'inin iki satırı, öbür lead'ler gibi kayıp ekrandan çıkmaz; her
sayfada (`/` dahil) cümlenin kendisini yapar:

| An | Ne olur |
|---|---|
| TEMAS | İlk satır okunarak yükselir, sabit header'ın hemen altındaki datuma değer, altına hiç girmez. Değme onu sütuna sıkıştırır (maksi → iki satırın sığdığı boy). Datuma karşı kısa bir basılma olur, değdiği yere kıl çizgisi çizilir. |
| TAŞIMA | Sayfa akmaya devam ederken satır aşağı çekilir; hızı kaydırmanın 0,45'i. |
| GEÇME | Yükselen ikinci satır gelip altına oturur; o andan sonra ikisi tek blok. |
| OTURMA | Footer'ın dönüşüm satırı bloğun altına yükselir ve blok satırın ilk hücresine (`.shell-footer-seat`) oturur. Eski "SONRAKİ ADIM / Yazıları incele" o hücredeydi; sahibin isteğiyle kaldırıldı, `/blog` KURUMSAL sütununda. Butonların yanında (>1180px) iki satır iki butonu boydan boya kaplar: üst kenar "Hemen Teklif Al"ın üstünde, alt kenar "Bize Ulaşın"ın altında. Hücreler alt alta geldiğinde blok butonların hemen üstünde, sol kenarlarıyla aynı hizada durur. Oradan sayfayla birlikte gider. |

- **Nasıl:** `src/components/shell/lead-travel.ts`.
  - Lead'in `cover` aralığında tek bir `ViewTimeline` var; yol buradan örneklenip keyframe'e çevrilir.
  - Animasyonu tarayıcı kaydırmaya karşı koşar (Chromium'da compositor), bu yüzden datumda tutulan satır dokunmatik kaydırmada titremez. Kaydırmada script çalışmaz; geri kaydırınca yol geri sarılır.
  - Zemin ve mürekkep lead'in kendi rampasıdır: lead ekranı kapladığı sürece tek renktir, satırlar nerede olursa olsun onu miras alır.
  - Bağlanma, lead görüş alanına bir ekran kalınca olur (IntersectionObserver, `100%` marj). Yüklemede bağlanınca, sayfa yerleşmeden ölçüm yapıp fazladan tam sayfa stil geçişi zorluyordu: 4x CPU'da yüklemeye +270 ms stil (16 çiftin 13'ü). Ertelenince fark gürültüye indi.
  - Keyframe'ler doğrusal kesimlerden ayıklanır (≤0,3 px sapma): iz başına ~300 yerine ~30–50.
  - Oturma hücresinin rezervasyonu `:has()` ile değil, hücreye konan `data-held` ile seçilir. `.tl-footer:has(> .tl-lead[…])` kuralı, lead'in özniteliği her değiştiğinde neredeyse bütün sayfayı yeniden stillendiriyordu: 4x CPU'da 126 ms; kimsenin okumadığı bir öznitelikte bu 0 ms. Bağlanma adımının stil maliyeti 166 → 28 ms (4x) indi. Kural: çalışırken değişen bir öznitelik `:has()` argümanına konmaz.
- **Kapı:** yolculuk yalnız hareket serbestse ve `ViewTimeline` ile CSS scroll zaman çizelgesi varsa koşar.
  - Azaltılmış harekette ve Firefox'ta cümle aynı koltuğa hareketsiz yerleştirilir (`attachLeadSeat`), lead yalnız perdeler arası rampa olarak kalır (`band-lead.css` SEATED). Footer herkes için aynı biter.
  - Görsel golden'lar azaltılmış hareketle alınır; bu yüzden bu son hali gösterirler.
  - `index.css` azaltılmış harekette her stil değişikliğini .01 ms'lik bir geçişe çevirir. Oturmuş lead'de `transition-property: none` vardır; yoksa ölçüm bir kare geride kalır. Gözlemci border-box izler, çünkü padding değişikliği içerik kutusunu değiştirmez.
- **Zirve değil:** 02 / 09 / 13 zirve olarak kalır. Bu, footer lead'inin okunma biçimidir: yeni bant, yeni metin ya da yeni iddia yok.
- **Test:** `e2e/footer-lead-travel.spec.ts`. Lead adım adım yürünür ve şunlar denetlenir:
  - header'ın altına girmez;
  - datuma kadar çıkar ve orada tutulur;
  - en az 0,1 vh aşağı çekilir;
  - ikinci satır bloğa alınır;
  - butonlarla hizalı oturur;
  - geri sarılır;
  - azaltılmış harekette yolculuk yoktur.

  Landing'deki doldurma testi (`landing-acts`, 2026-10-30) footer'ın
  satırlarını da ölçer: aynı biçimde dizilirler, yolculuk sonradan gelir.

---

## Performans Kuralları

- Sadece `transform` ve `opacity` animate et
- `width/height/top/left` animate etme (CLS + reflow)
- `will-change: transform` sadece animate edilen elementlerde
- `ScrollTrigger.batch()` — per-element yerine
- Three.js canvas → IntersectionObserver ile lazy

### Phase 05b'de ölçülerek eklenenler

- **Büyük bir ögeyi `clip-path` ile açma — ÜZERİNE perde koy.** `clip-path`
  ögenin kendisini her karede yeniden boyatır; tablo, kaydırma kapsayıcısı
  veya filtreli görsel taşıyan bir panelde bu pahalıdır. Tek renk bir
  `::after` perdesini `scaleX`/`scaleY` ile toplamak aynı görüntüyü verir ve
  kompozitörde kalır. `clip-path` küçük ögelerde kalır (durum rozeti, sonuç
  hücresi) — orada metafor da tam oturuyor: hücre soldan sağa YAZILIR.
- **Kaydırmaya bağlı bir dönüşümün içindeki ögeye ikinci dönüşüm bindirme.**
  `ReverseScrollSection` + `filter` + CSS `transform` dört katmanlı bir yığın
  demektir.
- **Görüş alanı dışında iş yapma.** Sonsuz animasyonlar (`tl-marquee`) iki
  yönlü `.tl-onscreen` sınıfıyla durdurulur. Giriş koreografisinin sınıfı
  (`.tl-inview`) TEK yönlüdür ve öyle kalmalıdır: geri kaydırınca yeniden
  tetiklenen bir giriş, okunmuş içeriği yeniden gizler.
- **Odaklanabilir öge saran her `clip-path` `inset(-8px)` ile biter.**
  `inset(0)` kutuyu tam sınırından keser ve `:focus-visible` halkasını
  (`outline-offset: 4px`) yok eder.
- **Yerleşim animasyonu bir tanedir ve ölçülmüştür:** 09'daki
  `letter-spacing` kapanışı. Metafor onun kendisidir ve `transform` ile
  taklidi sözcüğü bulanıklaştırır. `--mode=cls`: manifesto hiçbir
  `layout-shift` girdisi üretmiyor, çünkü `strong` kendi satırındaki tek
  kutudur. İkinci bir örnek çıkarsa yeniden ölçülmelidir.

### CLS ölçümü nasıl okunur

`--mode=cls` **tek bir toplam basmaz**, çünkü tek bir toplam iddiayı
taşıyamaz. İddia nedensel — "hareket katmanı yerleşim kaydırmasına yol
açmıyor" — ama sayfanın toplam CLS'i hareketle ilgisi olmayan şeyleri de
içerir: giriş kabuğunun devir teslimi, geç gelen bir yazı tipi, yerine oturan
bir görsel. Bu yüzden her genişlik **iki kez** koşulur (hareket açık ve
`prefers-reduced-motion: reduce`) ve koşu iki yarıya bölünür: kaydırma
BAŞLAMADAN önce olan her şey YÜKLEME, sonrasında olan her şey bant
koreografisidir.

Ölçüldü, bu yapı üzerinde üç ardışık koşu:

| ölçüm | 1280 | 375 |
| --- | --- | --- |
| `scrollCost` (nedensel sayı) | 0.00000 / 0.00000 / 0.00000 | 0.00000 / 0.00106 / 0.00000 |
| `clsWhileScrolling`, hareket açık | 0 / 0 / 0 | 0 / 0.00106 / 0 |
| `manifestoEntries` | 0 / 0 / 0 | 0 / 0 / 0 |
| ham `cls`, hareket açık | 0.01915 / 0.02087 / 0.02087 | 0.01102 / 0.01291 / 0.01139 |
| ham `cls`, reduced-motion | 0.08544 / 0.06444 / 0.08207 | 0.01069 / 0.01070 / 0.01069 |

Okunuşu: **bütün landing baştan sona kaydırılırken ve her bandın girişi
oynarken tarayıcı hiçbir kaydırma girdisi bildirmiyor** — hareket açıkken de,
reduced-motion'da da. Raporlanacak sayı budur.

Ham toplam ise tek bir şeyi göstermek dışında işe yaramaz: **hareket açık koşu
reduced-motion koşusundan DAHA AZ kayıyor** (1280'de ~0.02'ye karşı
0.064–0.085). Fark hareket katmanından değil, giriş kabuğunun devir
tesliminden geliyor — reduced-motion yolunda en büyük iki girdi
`div.shell-state` (t≈185ms) ve `div.relative` (t≈541ms), yani landing kendi
koreografisine başlamadan önce. Ham toplamı "hareketin bedeli" diye
raporlamak bu yüzden yanlış olur; üstelik kendisi de tekrarlanabilir değil.

### Kare ölçümü nasıl okunur

`--mode=frames` üç geçiş koşar ve üçünü de basar, çünkü **aynı şeyi
ölçmezler**: 1. geçiş giriş koreografisinin bedelidir (ilk okuyucunun
gördüğü), 2.–3. geçişler `.tl-inview` tek yönlü olduğu için yerleşik
kaydırmadır. Bu yapıda ölçülen — 1280: 489 karede 12 yavaş kare, sonra 1 ve 0.

Ayrıca bu makinenin gürültüsü geniştir: değişmeyen bir yapı üzerinde ardışık
dört geçiş `over32ms` = 16 / 19 / 34 / 34 verdi. Bir farkı ancak bu aralığı
aşıyorsa **ve 1. geçiş 1. geçişle** karşılaştırılıyorsa ciddiye al. Her
sürümün her geçişinde sabit kalan tek sayı `median` = 16.7ms'dir.
