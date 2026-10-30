# ACTIVE_TASK.md
> Her session başında oku. Bitince güncelle.

---

## Aktif Program — Üç İmza (2026-10-21)
**Branch:** `claude/uc-imza` (`claude/uzayan-bantlar` 5cfca46'dan) · plan: `docs/landing-redesign/13-uc-imza-plani.md`
(sahibin izlenmeyen klasöründe) · kaynak: Gemini önerisi; sahip "bana sorma, ne öneriyorsun" → kararlar planda → "uygula".

Sıra:
1. 10 düzeltmesi ✅
2. Gerçek Lighthouse ✅
3. Sizin parçanız ✅
4. Performans — sıradaki
5. İç sayfalar — iç pafta seti 1–6 ✅, zemin perdeleri ✅, footer kapanışı ✅ (aşağıda)
6. Hero'da 3B A-A (bayrak arkasında, 4'ten sonra)

Yapılmayanlar: 09 nokta bulutu, ses, ham kütükten talaş, Rust.

| Commit | Kapsam |
| --- | --- |
| 16de09d | 10 kalite kartları şeridin satırlarını paylaşıyor (subgrid). Belge çerçevesi alt etikete 8 px binmiyor; Q-06 telefonda tam okunuyor. 4 landing golden'ı. |
| 616f74e | `reports/performance/lighthouse-2026-10-21.md`: Lighthouse 13.5.0, üç koşunun medyanı. Masaüstü 64, mobil 62, CLS 0. En büyük maliyet stil/yerleşim. Makinenin CPU puanı ≈580, mutlak değerler karamsar. |
| 446e80a | `/teklif-al` önizlemesi pafta diline geçti. Yedi formatın hepsi önizleniyor (IGES: OCCT, 3MF: three). İzo/ön/üst/yan görünüşler, mürekkep kenarlar, çelik kipi. Taşınabilir A-A kesiti: stencil kapak, 45° tarama. Başlık bloğunda kutu, alan, üçgen ve kapalı yüzeyde hacim. 3MF okuyucusu ayrı parça; `vendor-three` aynı boyutta. |

**Doğrulama (temiz snapshot build):**
- 16de09d: hedefli landing testleri 54 geçti, 2 beklenen atlama; landing golden'ları 4/4.
- 446e80a: CAD önizleme + RFQ formu testleri desktop-1280 ve mobile-375'te 38 geçti (10 telefon WebGL atlaması); son build'de tekrar 22/22.
- `check-landing-bundle` geçti, `claims-gate` geçti. tsc yalnızca bilinen `/admin/WBSView.tsx` hatasını veriyor.

### İç sayfalar — landing dili + bölüme göre imza (2026-10-24)
Sahip: "asıl amacım Hizmetler, Kabiliyetler, Endüstriyel ve Kurumsal altındaki tüm sayfalarda değişiklik olması idi". Plan: `docs/landing-redesign/14-ic-sayfalar-plani.md`. İki ortak şablon (`ServiceDetail` ~49 rota, `CategoryPage` 15 rota) ve ortak kabuk değişti; bütün iç sayfalar birlikte etkilendi.

**Ortak**
- **Alt bilgi açılışı:** "Toleransı siz yazın, gerisini ölçelim." landing'deki maksi rampayla açılıyor. Stiller `band-lead.css`'e taşındı; landing'de değişiklik yok.
- **Başlık sonrası rampa:** grafit başlıktan sonraki ilk kâğıt bant sıcak rampayla başlıyor. Plakayla açılıyorsa plaka iki zemin arasında köprü oluyor.

**Bölüm imzaları** (Gemini fikri → landing dili; plakada, kaydırmaya bağlı, saf CSS)

| Bölüm | İmza | Plakada ne oluyor |
|---|---|---|
| Hizmetler | TAKIM YOLU | Zikzak pasolar çiziliyor |
| Kabiliyetler | TARAMA | Geçilen yer gri ton + ölçü ızgarası + prob noktaları |
| Endüstriyel | KESİT A-A | Negatif (X-ray) görünüm + 45° tarama şeridi |
| Kurumsal | PAFTA | Blog, Blog yazısı ve Kabiliyet profilinde çerçeve kalemle çiziliyor |

**Ek olarak**
- Kategori sayfaları ilk girdilerinin görseliyle bir plaka kazandı.
- Detay sayfalarının süreç adımları okuma sırasıyla çiziliyor.

**Doğrulama** (temiz snapshot)
- **Testler:** kritik 176/176; kabuk erişilebilirlik (94 rota, axe) 23/23; kontrast ve tablo erişimi geçti; yeni `e2e/inner-pages-moments.spec.ts` 23/23.
- **Golden'lar:** 45 iç sayfa golden'ı yeniden alındı ve dört genişlikte incelendi. Alt bilgi yakalamaları artık sabit menüyü gizliyor.
- **Kapılar:** landing bütçesi 164,6/172 KiB gz; iddia kapısı geçti.
- **Performans:** `reports/performance/inner-pages-2026-10-24.md`. Stil hesabı ~+60 ms; gerisi bu makinenin gürültüsü içinde.

**Sahibe ait yeni konu:** 10'daki Q-03 "OHSAS 18001" standardı 2021'de geri çekildi, yerini ISO 45001 aldı. Belge geçerliyse bile jüri ve müşteri eski bir standart görür. `USER_INPUTS.md` / `claims.ts` sahibin kararı; dokunulmadı.

### İç pafta seti — 1–4. adım (2026-10-25)
Öneri: "İç Pafta Seti" (claude.ai/artifact/U9ekUQgWQPvw5SFeWXDkWF), sahip: "uygula". Altı adım: doğruluk, performans, sektör içeriği, gramer + konum, aile modülleri, Kurumsal modüller. 5–6 onaylandı ve uygulandı (aşağıdaki bölüm). Sahibe açık konular: `docs/landing-redesign/15-icerik-dogrulama-listesi.md`.

| Commit | Kapsam |
| --- | --- |
| a20d3f8 | 1. Doğruluk: detay sayfası iddia defterinden geçiyor (yasaklı satırlar düşüyor), TÜBİTAK/KOSGEB ve "25+ yıl" çıktı, çelişen kategori metinleri düzeldi. |
| 810dc40 | 2. Performans: plaka framer'sız. (Aynı commit'teki `content-visibility` d91a150'de geri alındı.) |
| 709d80f | 3. Sektör: 12 sektör sayfası kendi parça fotoğrafını gösteriyor; kadrajlar 1440/375'te ölçüldü. |
| d91a150 | `content-visibility` geri alındı: tablo odak durağı, `#madde` inişi ve malzeme CTA'sı bozuluyordu. |
| 2be2b78 | CMM ifadeleri iddia defterine eşitlendi (4 yer; "Optik CMM 0.1µm" doğrulanmamıştı). |
| cb8b8d5 | 4. Gramer + konum: `useShellArrival` (ray damgası, G4 tablo, G2 dizin), header'da `PAFTA nn/NN · aile › sayfa · bant`. Kodlanmış yol düzeltmesi (basınçlı döküm "PAFTA DIŞI" idi). |
| 9ffffef | Anlar testi (123/123), 53 iç golden yeniden alındı ve her genişlikte incelendi. |
| e35495c | Performans: detay ve kategori şablonları ekran dışı bantları güvenle atlıyor; tablo bandı, hukuk ve malzeme sayfaları kapsam dışı. Rota yükleyicisi artık hiçbir şeyi kaydırmıyor: soğuk yüklemede CLS 0.132 → 0. |
| 38a4106 | İlk çizim testleri: atlama kapsamı ve kısılmış ortamda kayma < 0.01. Sonraki-adım golden'ı kararlı hale geldi. |

**Doğrulama** (temiz snapshot, HEAD + kendi dosyalarım)
- iç sayfa anları 123/123 (13 beklenen atlama); 75 iç rotada bant numaraları 01…N.
- geniş regresyon (584): yeni hata yok. Önceden var olanlar, b2cf8e4'te de düşüyor: `footer-reveal /` mobil, 09b2 kararsız, `design-system-typography` (`p.shell-lede` 16.56/16 px). Yükte kararsız: menü axe, 94 rota sözleşmesi, footer azaltılmış hareket (tek başına geçiyor), çerez taraması (ağ).
- landing ve navigasyon golden'ları değişmeden geçti.
- iddia kapısı geçti (301 kontrol).
- Performans: `reports/performance/inner-pafta-2026-10-25.md` ve 2026-10-26 eki. Aynı oturumda detay sayfası 72 → 77, CLS her koşuda 0. Kritik 176/176, landing bütçesi PASS.

### İç pafta seti — 5–6. adım: aile ve Kurumsal modüller (2026-10-26)
Sahip: "5. ve 6. pafatayı da onayla" (prototip claude.ai/artifact/JzBCgqonkMXYo7n3nyc9h7). On üç modül, her biri sayfanın kendi verisiyle:

| Modül | Nerede | Ne yapıyor |
|---|---|---|
| M01 Pafta seti | 48 detay + 15 kategori | Ailede önceki / bu / sonraki pafta, plaka küçüğü, 2 yayımlanabilir değer; numara geçiş perdesiyle aynı; ← → odak taşır |
| M02 Karşılaştırma | karşılaştırma tabloları | Sütun başlığı düğme: seçilen sütun öne, diğerleri meta mürekkebe (kontrast korunur); tablo her genişlikte tablo kalır (qa-p08 sayımı) |
| M03 Çalışma zarfı | frezeleme, tornalama, mekanik yüzey | Teknik değer satırlarından ölçekli görünüşler; satır ↔ ölçü vurgusu |
| M04 Operasyon şeması | 20 hizmet sayfası | Süreç adımları datum üzerinde; ölçüm adımı bronz çerçeve |
| M05 Tolerans bandı | tolerans-hassasiyet | ISO 2768 tablosundan alet; ±0.01 mm standartla oran; tabloda okunan hücre işaretli |
| M06 Kontrol zinciri | kalite-kontrol | Aşama tablosunun üstünde zincir (dekoratif; tablo kayıt olarak kalır) |
| M07 Gereksinim sicili | 17 sektör | Sayfanın özellik satırları sicil; seçilenler teklif formuna düzenlenebilir not olarak gider (yalnız router state; URL ve depo yok) |
| M08 Zarf kontrolü | zarfı olan hizmetler | Parça kutusu ↔ yayımlanan zarflar; "kabul değildir" notu; ölçüyle teklif bağlamı |
| M09 Malzeme haritası | /malzemeler | Yapışık morph sahnesinin yerine tek grafik; aile kontrolüne bağlı; sayı basılmaz |
| M10 Belge paftaları | kalite dosyası | Dört PDF A-serisi pafta olarak, gerçek dosyaya indirme |
| M11 Okuma aleti | blog yazısı | Okunan bölüm, ilerleme, bağlantı kopyalama; telefonda yapışık şerit |
| M12 Ölçüm zinciri | hakkımızda | Altı adım zincir; kayıt damgaları; resimde kapanır |
| M13 Koordinat paftası | iletişim | Datum + yayımlı adres; harita yüklenmez; koordinat gelene kadar ölçek/kuzey yok |

Hepsi `useShellArrival` gramerine bağlı (G1/G2/G4), azaltılmış harekette dinlenme hâlinde. Testler: `e2e/inner-pafta-modules.spec.ts` (147/147, her modülde axe, 320'de taşma denetimi).

Commit'ler: d87a229 (modüller), 4260825 (testler), 484f4a1 (morph sahnesi, ön-yükleyicisi ve 80 karelik dizi silindi — hiçbir yerden bağlanmıyordu; tek commit, geri alınabilir; yarıçap sicili artık boş, `none` satırıyla), cad05b3 (20 golden, her biri beklenen|gerçek|fark olarak görüldü).

**Doğrulama** (temiz snapshot, HEAD + kendi dosyalarım)
- critical-1280/375: 176 geçti, 4 beklenen atlama.
- Geniş regresyon (anlar, paylaşılan kabuk erişilebilirliği, kaydırma bölgeleri, kontrast, iddia taraması, RFQ formu, depolama, malzeme, footer, tipografi, yarıçap sicili): 440 geçti, 8 düştü — sekizi de önceki koşularda (s18/s21/s27) aynen olan ön-hatalar: footer-reveal "/" ×6, tipografi `p.shell-lede` 16.56/16 px ×2.
- İddia kapısı: 0 doğrulanmamış iddia, 301 kontrol yeşil. `npm run build` geçti; e2e tip denetimi temiz (uygulama tip denetiminde tek hata dokunulmamış `src/components/admin/WBSView.tsx`).
- Golden incelemesi M10'da iki kusur buldu, düzeltildi: 375'te "PDF · 101 KB" / "İNDİR ↓" kelime içinden kırılıyordu; 768'de iki sıra dev pafta sayfayı 1070→1628 px uzatıyordu (şimdi 600 px'ten itibaren tek sıra, 865 px).

**Performans** (Lighthouse mobil, dönüşümlü A/B, `reports/performance/inner-pafta-2026-10-25.md`)
- `/malzemeler` 65 → 72, LCP 5,2 → 4,0 s.
- `/hizmetler/cnc-frezeleme` 70 → 65 (n=7, dağılımlar 59–79 / 60–78 neredeyse tümüyle örtüşüyor; yön, ölçülmüş kayıp değil). Kritik yolda ≈ +10 KB gz. Asıl kaldıraçlar değişmedi: `servicePages.ts` bölünmesi, başlık menüsündeki framer, fontlar.

### İç sayfa zeminleri — zebra yerine perdeler (2026-10-28)
Sahip: "Landing page dışındaki tüm sayfalarda section renkleri landing page'deki gibi olsun. açık-koyu, açık-koyu… bölünmüş duruyor." Önce/sonra paftası "İç Sayfa Perdeleri" (claude.ai/artifact/3GYsugvTcquGbAb2ENW8Gu), sahip: "Bunu uygula".

**Kural** (`docs/lean/17` §3): iç sayfa üç perde — grafit hero · TEK kâğıt gövde · grafit footer. Zemin yalnız rampada değişir: ilk gövde bandının tepesi ve footer lead'i. Bantları kıl çizgisi ve ray numarası ayırır.

| Ne | Nerede |
|---|---|
| Sis paritesi silindi (her çift kâğıt bant `--tl-fog`); `--tl-fog`/`--tl-fog-hover` token'ları da | `polish-round2-surfaces.css`, `design-tokens.css` |
| `/malzemeler` KAYIT bandı `tone="paper"` (kâğıt perdenin ortasındaki tek grafit bant) | `Malzemeler.tsx` |
| İletişim stüdyosu da hero sonrası rampayı açıyor; rampa `--tl-void` yerine hero'nun kendi grafitiyle başlıyor | `shell-moments.css` §1 |
| Kâğıt perdesi olmayan sayfada (404) footer lead'i düz grafit, beyaz mürekkep; landing `bands` yerleşimiyle hariç | `band-lead.css` |

Commit'ler: 9e4d54f (değişiklik + belgeler), 733d00a (`e2e/inner-grounds.spec.ts`), 74ce683 (35 golden).

**Doğrulama** (temiz snapshot, HEAD + kendi dosyalarım)
- Yeni sözleşme: 94 rota (her footer'lı kabuk rotası, `/` hariç, + 404), 1440, azaltılmış hareket: 94/94. HEAD'de örnek altı rotanın altısında da düşüyor ve zebrayı basıyor.
- Kritik 1280/375: 176 geçti, 4 beklenen atlama (landing-acts dahil; 404 kuralı landing'e değmiyor).
- Geniş regresyon (13 spec, 804 test): 483 geçti, 11 düştü. Hepsi ön-hata ya da yük kararsızlığı:
  - footer-reveal `/` ×6 ve tipografi `p.shell-lede` ×2: bilinen ön-hatalar.
  - 94 rota sözleşmesi: tek başına geçti.
  - footer-reveal `/malzemeler` mobil-375: tek başına 3/3 geçti.
  - `qa-09b1-golden-drift`: HEAD'de de düşüyor. Spec `/` için `hideForeignOverlays({ require: false })` çağırıyor, `overlays.ts` bunu yasaklıyor (2026-10-01'den beri); seri mod yüzünden 9 vakası koşmuyor. Sahibe/sonraki işe not.
- Golden'lar: yalnız 5 yakalama düştü (sis ile kâğıt arasındaki ~9 birimlik fark 0.2 eşiğinin altında). Bu yüzden hepsi temiz derlemeden yeniden yazıldı ve HEAD ile piksel piksel karşılaştırıldı: 35'i bu değişikliğin izi (bankaya), 24'ü gürültü / landing başlığının zamanlamaya bağlı pafta göstergesi (geri alındı). Seçilmiş kümeyle beş görsel suite 80/80.
- `npm run build` geçti, e2e tip denetimi temiz, landing bütçesi 162,8/172 KiB gz (değişmedi).

**Performans:** Lighthouse mobil, dönüşümlü A/B, n=6. Makine bugün yavaştı: taban 52/58, önceki günlerde 65–72.
- Detay sayfası 52 → 50; malzemeler 58 → 56. Dağılımlar örtüşüyor.
- Lighthouse'un stil kalemi malzemelerde +355 ms gösterdi. Chrome'un kendi sayaçlarıyla 10 çift ölçüldü (4x CPU, sonuna kadar kaydırma): stil 2663 → 2726 ms; çift farkların medyanı +15 ms, −313 ile +780 arasında iki yöne dağılıyor; stil hesabı sayısı ve DOM düğüm sayısı aynı. Ölçülebilir maliyet yok.

### Footer kapanışı — cümle butonların yanına oturuyor (2026-10-29)
Sahip: "Toleransı siz yazın" kaybolmasın; üste çarpsın, aşağı sürüklensin, "gerisini ölçelim"i alsın ve footer'daki yerine otursun. Fikir sohbette anlatıldı ("Temas → Taşıma → Geçme → Oturma"), sahip: "Uygula". Ardından: "SONRAKİ ADIM ve Yazıları İncele olmasın, o araya girsin; Hemen Teklif Al ve Bize Ulaşın ile hizalansın."

| An | Ne olur |
|---|---|
| Temas | İlk satır header'ın hemen altındaki datuma değer, altına hiç girmez; sütuna sıkışır, kısa bir basılma ve değdiği yerde kıl çizgisi. |
| Taşıma | Sayfa akarken satır aşağı çekilir (kaydırmanın 0,45'i). |
| Geçme | Yükselen ikinci satır altına oturur, tek blok olurlar. |
| Oturma | Dönüşüm satırının ilk hücresine (`.shell-footer-seat`) oturur. Butonların yanında (>1180px) üst kenar "Hemen Teklif Al"ın, alt kenar "Bize Ulaşın"ın hizasında. Hücreler alt alta gelince butonların hemen üstünde, sol kenarlarıyla aynı hizada. |

- **Nasıl:** `src/components/shell/lead-travel.ts`. Lead'in `cover` aralığında tek `ViewTimeline`, yol keyframe'e örneklenir. Tarayıcı kaydırmaya karşı koşar (compositor), kaydırmada script çalışmaz, geri kaydırınca geri sarılır. Modül tembel yüklenir (2,4 KiB gz).
- **Hareket azaltma / Firefox:** cümle aynı yere hareketsiz yerleşir (`attachLeadSeat`), lead yalnız rampa kalır. Footer herkes için aynı biter.
- **Kaldırılan:** "SONRAKİ ADIM / Yazıları incele". `/blog` KURUMSAL sütununda (Teknik Günlük) duruyor.
- **Belgeler:** `docs/lean/07` "Footer kapanışı" bölümü.

**Doğrulama** (temiz snapshot t3, HEAD + kendi dosyalarım)
- Yeni sözleşme `e2e/footer-lead-travel.spec.ts`: 7 genişlik × 4 test, 28/28.
- Kritik 1280/375: 176 geçti, 4 beklenen atlama.
- Kabuk (anlar, footer-reveal, malzeme footer'ı, zeminler, kabuk erişilebilirliği, kontrast, tipografi; 4 genişlik): 246 geçti, 7 düştü. Hiçbiri bu değişiklikten değil:
  - footer-reveal `/` ×2 ve tipografi ×2: HEAD derlemesinde de düşüyor.
  - footer-reveal `/malzemeler` 375: tek başına 3/3 geçti.
  - 94 rota sözleşmesi: `/kvkk` istekleri yük altında zamanında bitmedi.
  - Kabuk erişilebilirliğinde "footer'da hiçbir şey oynamaz": yakalanan, tema kenarlık rengi geçişleri (`border-*-color`). HEAD'de de 8 yüklemenin 2'sinde 331 geçiş görüldü; önceden var olan bir yarış, dokunulmadı. Aynı testteki yukarı-çık okuması React çizmeden yapılıyordu (HEAD'de de); artık butonu bekliyor.
- Golden'lar: temiz derlemeden yeniden çekildi, HEAD ile piksel piksel karşılaştırıldı. 24'ü bu değişikliğin izi (beş footer çekimi ve landing tam sayfa, dört genişlikte; rampa kısaldığı için hepsi 430–620 px kısaldı); 16'sı gürültü / header zamanlaması, geri alındı. Görsel suite 78/80: biri yazı tipi ağ koruması, biri profile-scope bandında tek satır; ikisi de tek başına geçti.
- `npm run build` geçti; landing bütçesi 163,0/172 KiB gz (önce 162,8).

**Performans** (Chrome sayaçları, `/sss`, 412 px telefon profili, 4× CPU, dönüşümlü A/B, HEAD'in temiz derlemesine karşı)
- İlk hal yüklemede bağlanıyordu: yüklemedeki stil +270 ms (16 çiftin 13'ü). Bağlanma, lead bir ekran yaklaşınca yapılacak şekilde ertelendi (IntersectionObserver); fark gürültüye indi (+77, 16'nın 10'u).
- Bağlanma adımı 166 ms stil tutuyordu. Neden `.tl-footer:has(> .tl-lead[…])` kuralıydı: Chrome, özniteliği değişince neredeyse bütün sayfayı yeniden stillendiriyordu (tek başına 126 ms). Hücreye konan `data-held` ile değiştirildi; adım 28 ms stil + 59 ms script (modül ve yol hesabı, bir kez).
- Son hal, sonuna kadar kaydırma: stil 2011 → 2025 ms, çift farkların medyanı +85, 10 çiftin 5'i pozitif. Ölçülebilir maliyet yok. Yerleşim −4 ms.

### Awwwards mikro-denetim — 47 madde (2026-10-29)
Sahip: "projenin bütününü incele, SOTD seviyesinde olmaması gereken mikro hataları tek tek listele" → 47 numaralı madde (A–E) + F fikirleri → "47 maddenin hepsini uygula". Jüri ölçütleri: Design 40 / Usability 30 / Creativity 20 / Content 10; tat: thenewindustrials, bb-b, terminal-industries. F bölümü kapsam dışı.

| Commit | Kapsam (madde) |
| --- | --- |
| 7da637d | Baş: rota başına canonical/og/twitter (vercel origin), 404 başlığı + noindex, favicon/apple-touch/og-default, sitemap + robots, landing'e özel preload (1–8, 42–46). |
| be02049 | Krom: yüzen widget yok (sohbet akış içi `ChatEntry`, "yukarı çık" yok), başlıkta NEXUS yok, `/teklif-al`'da "Görüşme planla", menüde pafta notu (saat/adres), legal satır tek satır (36–39). |
| ffc8822 | Dört dilde yeni anahtarlar. |
| e9c4b2b | Yazım (apostrof, NBSP+birim, en dash), sayılan gerçekler (blog/SSS/malzeme/kategori), 16/18/20 okuma token'ları, 44px dokunma hedefleri, her bağlantıda hover, `@media (hover: hover)`, mobil hero (9, 11–22, 25, 29, 32, 33, 35, 41). |
| b455fb3 | Landing: kanıt şeridi ve NEXUS numaralı sicil (ikon yok), NEXUS basılı iş emri paftası (karartma barları, telefonda bloklar), sektör lead'inde plaka; iç sayfalar: datum çizgisi aileyi imzalıyor (takım yolu/tarama/kesit A-A/pafta), kategori plakası triptik, belge paftaları gerçek ilk sayfa; 7–8px kalıntıları 9/10px (23, 24, 26, 28, 30, 31, 34). |
| 8d900e0 | Fontlar kendi sunucudan (36 WOFF2, aynı unicode-range'ler, sembol alt kümesi önce, Space Grotesk tek değişken dosya), index.html'de iki preload, Google istekleri yok; KVKK/Gizlilik/Çerez "yalnızca Çince seçilince Google"; font bekçileri aynı-kaynak; `vercel.json` /fonts immutable (10, 47). |
| f80906a | Temiz build regresyonunun yedi düzeltmesi: lead plakası yalnızca koşarken, satırlar sütunda ortada dinleniyor (320'de axe beyaz zemin okuyordu), dinlenmede 38svh, menü legal/not bağlantıları 44px, menü axe taramaları girişi bekliyor, iki sözleşme veriyi izliyor (NBSP, sabit olmayan launcher). |
| f514ee4 | Golden bankası temiz snapshot'tan yeniden (108/112), datum kelimesi telefonda çekiliyor, font ön yüklemeleri kaldırıldı (mobilde LCP görseliyle yarışıyordu), drift kontrolü sahibi spec'in hazırlığını izliyor (10/10), ölçüm raporları `reports/performance/landing-audit-*`, bu bölüm ve `docs/lean/17`. |

**Uygulanmayan:** 40 (OHSAS 18001 → ISO 45001) — `USER_INPUTS.md` OHSAS 18001 diyor; ISO 45001 uydurulamaz, sahip kararı.

**Doğrulama:** her commit öncesi `npm run build`; tsc yalnızca bilinen WBSView hatası. Temiz snapshot (HEAD + düzeltmeler, 4197→4199) üzerinde: 11 spec regresyonu 618 geçti / 30 kırmızı → düzeltmeler (f80906a) → yeniden koşular 110/6 ve 111/3 → kalan kırmızılar aşağıdaki ön-var olanlar; menü axe 9/9. Golden'lar temiz snapshot'tan yeniden bankalandı: 112 yakalamanın 108'i değişti (hepsi programın yaptığı değişiklikler; `golddiff` sınıflandırması scratchpad'de), 375 hero'ları datum kelimesi düzeltmesiyle ikinci kez. Yükleme ölçümü (`scripts/perf-landing.mjs`, 3 soğuk koşu medyanı, `reports/performance/landing-audit-*`): mobil FCP 980→912 ms, LCP 1352→1484, TBT≈ 1334→1266; masaüstü FCP 256→268, LCP 416→408, TBT≈ 880→835; yüklemeden önceki JS masaüstünde 228→117 KiB. İki font ön yüklemesi mobilde LCP görseliyle yarıştığı için (FCP +150, LCP +230) kaldırıldı.

**Bilinen/ön-var olan kırmızılar:** `i18n-switch` "header actions" (1440'ta `.lang-switch--header` yok) ve ona bağlı dil testleri; `design-system-typography` "delivery failure" testi dev sunucuda çalışmaz (chunk adı); `landing-acts` landscape-844'te iki marjinal eşik (0.258 ≥ 0.26; başlık altı 58 < 96).

### Lead başlıkları — editöryal blok (2026-10-30)

Sahip: "Kalan yapılması gerekenleri yap. 'Karardan parçaya…', 'Çalıştığımız sektörler…', 'Üretime geçmeden önce…', 'Toleransı siz yazın…' yazıları Awwwards tarzı editöryal, agresif büyük puntolar olsun. Bu kısımları daha şık yap."

| Commit | Kapsam |
| --- | --- |
| a0af7c7 | Dört lead tek blok: serifin display kesimi (Newsreader opsz 72, 4 dosya / 72 KB, yalnız lead'ler — `--tl-font-serif-display`), başlık çizgisi (sütun boyunca saç çizgisi, lead'in mürekkebinde; satırlar kayarken çizgi durur), iki satır bir satır arayla (koşarken satır arası .06em, dolgu 72svh — rampa yine yaklaşık bir ekran), .94 aralık / −.04em, sektör plakası çizgiye asılı; kapanış cümlesi `data-closing` ile satırları arasındaki ekranı ve kendi dokunma çizgisini koruyor (yolculuk ikinci satırın kendi başına yükselmesini ister). Boyutlar: telefonda koşarken 19vw (64→74 px @390; masaüstü 12.5vw'de kalır — okuma hızı tavanı), dinlenmede 11vw (telefon 15vw), italik satır 6cqw içeriden, dengeli sarma, plato %22–78. Okuma sonu `--lead-read-end` (.78; ≤520 px yükseklikte .6, keyframe'ler o medyada yeniden tanımlı); `landing-acts.spec` ve `lead-travel.ts` değeri oradan okur. |

**Kapanan ön-var olan kırmızılar (sözleşme düzeltmeleri, kod değil):** `landing-acts` landscape-844 (okuma sonu .6; tutuş kalıntısı x'e izinli); `i18n-switch` başlık eylemleri (header portalı ~1.2 s sonra bağlanıyor, test anahtarı bekliyor); `design-system-typography` teslimat kontrolü dev sunucuda modül yolunu da tutuyor; `technical-landing` oran testi 1440×650'de atlanmış (`content-visibility: auto`) bantları görünüme getirip ölçüyor (NEXUS satırı HEAD'de 56.8 → yerleşince 32); `shared-shell-accessibility` 94 rota yürüyüşü bekleyen istekleri adlandırıyor ve yanıt gelince yerleşmiş sayıyor — adlar toasts tembel import'unun 7 chunk'ıydı, 1 s içinde yanıtlanmış, sürücü 20 s'de "finished" bildirmemiş; HEAD ve bu derlemede dönüşümlü düştü; 95 sitemap rotası aynı dinleyicilerle sondalandı, bekleyen 0. Yanıt-üzerine-yerleşme ile ve bekleme sonunda adlandırınca HEAD'de /iletisim'de aynı 7 chunk 20 s boyunca hiç yanıt almamış çıktı: tembel import'un fetch'leri Playwright sayfasında koşu başına bir rotada takılıyor; önceden var olan, açıklanmamış kırmızı — test artık neyin takıldığını söylüyor. `navigation-open` golden'ı saati sabitliyor (menü notundaki atölye saati dakikada bir değişiyordu; 00:54 ↔ 23:31 tek farktı); `qa-09b1` vaka listesi tiplendi (tsc e2e temiz).

**Doğrulama:** `npm run build` geçti; tsc app yalnızca bilinen WBSView hatası, tsc e2e temiz. Temiz snapshot (HEAD + lead dosyaları, 4206) üzerinde: paket 1 (perde, footer yolculuğu, iç zeminler, anlar, grid eksenleri; 8 görünüm) 336 geçti / 3 kırmızı → plato %22–78 ve tutuş kalıntısı → paket 2 (perde, dil anahtarı, tipografi kapısı, font bekçisi, landing kompozisyonu, hareket grameri) 344 / 1 (oran testi, önceden var; düzeltildi, üç masaüstü projede yeşil) → paket 3 (drift kontrolü 10/10, axe kabuk taraması, menü, modüller) 264 / 1 (rota yürüyüşü; yukarıda). Golden: 26 yakalama yeniden (landing tam sayfa ×4 — dinlenen lead'ler daha uzun; footer'lar ×20 — oturmuş cümle display kesiminde; menü ×2 — saat), `golddiff` sınıflandırması scratchpad'de; menü golden'ları sabit saatle yeniden alındı. Hız (`perf-landing.mjs`, 3 soğuk koşu medyanı, üç ardışık önce/sonra çifti, HEAD 4203 vs 4206): mobil FCP 1432/988/892 → 1044/992/920, LCP 1588/1556/1440 → 1768/1496/1496, TBT≈ 2866/2478/2128 → 2635/2217/2080; masaüstü FCP 340/344/292 → 364/348/268, LCP 472/500/424 → 532/552/404, TBT≈ 924/926/868 → 1372/1260/690 — ilk iki çift yüklü makinede; Chrome'un stil/yerleşim sayaçları 8 eşleşmiş çiftte eşit (stil 1604/1604 ms, yerleşim 2243/2111). Masaüstüne özel font preload denendi (`media="(min-width: 1181px)"`, 4207): TBT 1128 vs 1137, fark yok, eklenmedi. Transfer masaüstünde +23 KiB (display kesimi). Raporlar `reports/performance/landing-lead-*`.

**Sahibe not:** Rusça ve Çince lead'ler display kesimine düşmez (Newsreader'ın Kiril'i yok; eskisi gibi metin kesimi ve fallback'ler). Ray etiketleri İngilizce (`rail-labels.ts`, mevcut karar). 40. madde (OHSAS → ISO 45001) hâlâ sahip kararı.
### Lead başlıkları — kelime yığını (2026-10-30)

Sahip: "atipofoundry.com/fonts/round-8 sitesinden bir taste kazan. Büyük yazıların olduğu kısımda kelimeleri bütün şeklinde almanı istemiyorum. Section'da büyük boşluklar var. Onları dolduracaksın şık bir şekilde. O kadar puntosu yüksek olsun ki şuanki scroll mekaniği devam etsin ama öbek şeklinde değil, tek kelime tek kelime section'da boşluklar olmadan o kısmı doldursun istiyorum."

| Commit | Kapsam |
| --- | --- |
| (bu commit) | Üç landing lead'i kelime yığını: satır başına bir kelime, tek boyut (en uzun kelime sütunu doldurur; `BandLead` ölçüp `--lead-fit` yazar — başlık yeniden boyutlanınca, font gelince, dil değişince yeniden), satır arası .9, aralık yok, sola yaslı, sağı düzensiz; koşarken sığandan çeyrek geniş (`--lead-over: 1.25`), dolgu 72→24svh, kayma mekaniği aynı; dinlenmede tam sığar, plato = yığın (`--lead-pad: 28svh`, dolgu uzunluğunda gradyan durakları); sektör plakası yığın boyunda dik şerit (`contain: size`), dinlenmede de var; kapanış cümlesi iki satır / yolculuk olarak kaldı. `landing-acts.spec`: `fitLeads` (görünüme getir, `data-fit` bekle), kelime sayısı metinden, plato = dolgu kutusu + iki bronz durak. Dünkü blok (a0af7c7) bu yığının yerini aldı: başlık çizgisi ve display kesimi kaldı, girinti ve dengeli sarma gitti. Ölçüm kararlı: kesirli genişlik, yalnız sütun genişliği değişince, 0.5 px altı yazılmaz (tam sayı `scrollWidth` ile sayfa yüksekliği her karede 1 px salınıyor, Lenis'in debounce'u yerleşmiyor, kaydırma sınırı 0 kalıyordu — zengin profilde tekerlek çalışmıyordu). Yığın sayfa yüksekliğini değiştirince `mas:layout` olayı: `SmoothScrollProvider` Lenis sınırını ve ScrollTrigger'ları bir sonraki karede yeniler. Display kesimine lead kelimelerine göre ölçülmüş fallback (`Newsreader Display Fallback`: roman %99.53, italik %90.54 Georgia; metin kesiminin %91.22'si yığınları font gelmeden onda bir büyük kuruyor, font gelince sayfa 665 px kısalıyordu). Zengin profil dışında lead bantlarının yer tutucu yüksekliği 300vh (900 px değil). Satır boyu okuma sözleşmesiyle sınırlı (`--lead-line-max`: okunan satırın üstü başlığı 24 px geçmeli; 1440×650 ve yatay telefonda kelimeler sütundan küçük, sağ düzensiz). Telefonda kelimeler sütunun 1.6 katı (kaymayla okunur), lead en az 120svh, yığın ortada. Satır kutuları tam piksel (`round(.9em, 1px)`; kesirli yığın footer'ı alt-piksel kaydırıyordu). Geç gelen font: fit yirmide bir px üstü her değişimi yazar, footer yolculuğu her font partisinde yeniden kurulur (font önbellekte değilken koltuk fallback genişliğiyle ölçülüyordu). Fit, `content-visibility: auto` ile atlanmış bandı ölçmez (geometrisini okumak bandı mount'ta yerleştiriyordu: iki çiftte mobil TBT≈ +1.3 s); bant render olunca gözlemci bildirir, o zaman ölçülür. Fallback yüzüyle alınan ölçüm geçici (`stale`): fontlar yüklendikten sonraki ilk fırsatta, genişlik değişmese de yeniden ölçülür (atlanmış bant fontlar gelirken ölçülemeyince eski fit kalıyordu: 1280'de "Karardan" sütunu %4 aşıyordu). Ölçüm bir sonraki karenin render'ından SONRA okur (kareden önce okumak sayfayı zorla yerleştiriyordu — Chrome sayaçları, mobil 4x, 6 çift: +8 yerleşim, +500 ms yerleşim, +770 ms script; gözlemcinin kendi geri çağrısında ise yeni render olan bandın satırları hâlâ eski yerleşimin, fallback'in kutularıydı — 1280'de "geçmeden" sütunu aşıyordu); yazan bir fit bir kez daha okur, başlık ancak okuma duranla uyuşunca `data-fit` alır → kareden sonra okumayla aynı altı çift +5 yerleşim, +300 ms yerleşim, +460 ms script, +880 ms görev (+1 297'den); kalan, yığınların kendi yerleşimi ve font gelince yeniden ölçüm. `perf-landing.mjs` (3 soğuk koşu, taban a0af7c7 ile dört ardışık çift, yüklü makine): mobil TBT≈ +1 281 / +1 420 / +1 116 / +359 ms, masaüstü +157 / +51 / +353 / +1 030 (sonuncusu aykırı değer: 265→1 295, golden'lar yeni bitmişti); FCP/LCP koşu yayılımı içinde. Raporlar `reports/performance/landing-stack-*`. Hash inişi sayfa yerleşene dek yeniden alınır (`ScrollToTop`: üstteki bantlar görünüme yaklaşınca render olup yer tutucu yüksekliğini bırakıyor, yığın ölçülü boyutunu alıyor; kaydırma çapası tutamıyor — hedefin ilk içeriği transform'daki bir satır; telefonda `#sss` inişi bir an sonra bandın üstünü 316 px geçiyordu). İki saniye boyunca sayfa yüksekliği her değişince iniş yenilenir; okurun ilk hareketi bitirir. Lenis'li iniş önce sınırını yeniler (tembel rota sayfayı yeni büyütmüş, Lenis boyutu debounce'tan sonra okuyor, eski sınırı aşan scrollTo o sınıra kırpılıyordu — 09b-2 parça testlerinin önceden var olan flake'i kökünden kapandı; ölçüldü: madde 3 077 px aşağıda kalıyordu). Son derlemede: derin bağlantı 12/12 (üç telefon profili), çapa/parça spec'leri üç görünümde iki kez, perde ve footer; golden'lar yeşil — 1280'de hakkımızda/günlük footer'ları hariç (yakalama taban derlemede de iki durumlu; sonda: aynı sayfanın kareleri arasında 213k/261k px). |

**Doğrulama:** `npm run build` geçti; tsc app yalnızca bilinen WBSView hatası, tsc e2e temiz. Temiz snapshot (HEAD + yığın dosyaları, 4216): perde (8 görünüm), footer yolculuğu, landing kompozisyonu, hareket grameri, grid eksenleri, iç zeminler, iç anlar: 542 geçti / 1 (derin bağlantı critical-375'te bir kez; 8 tekrarda 8/8); dil anahtarı 7/7; tipografi kapısı yığın satırı sicile yazılınca yeşil (satır boyu lead başına ölçülür — kayıtlı karar). Yoldaki kırmızılar ve düzeltmeleri: koşan yığında 55svh satır arası (eski kural) → 0; Lenis sınırı 0 (ölçüm salınımı) → kararlı ölçüm + `mas:layout`; kısa ekranda başlık altı → `--lead-line-max`; telefonda lead < ekran → 120svh + 1.6×; 375 derin bağlantı / 844 dinlenme → testler görünümde ölçer; font gelince 665 px kayma → ölçülmüş fallback (209 px); footer golden'ları 332 px (375) / 1 px (1280) → kesirli yığın yükseklikleri; satır kutuları tam piksel. Golden: 18 yakalama yeniden (landing tam sayfa ×4 — yığınlar; footer ×14 — oturmuş cümlenin alt-piksel konumu, iki koşuda birebir aynı), piksel sınıflandırması scratchpad'de. Drift kontrolü: `shell-footer-about` 1280'de "iki özdeş kare"ye ulaşamıyor — taban derlemede (a0af7c7) de aynı (sonda: 213k/261k px kare farkları), ortama bağlı, önceden var. Hız: aşağıdaki çift.
## Önceki Program — Uzayan Bantlar (2026-10-19)
**Branch:** `claude/uzayan-bantlar` (`claude/perde-yapisi` b3fbf8f'den) · plan ve prototip:
`docs/landing-redesign/12-uzayan-bantlar-plani.md`, `12-uzayan-bantlar-prototip.html` (sahibin izlenmeyen
klasöründe) · sahip talimatı: "A ile B'yi harmanla … mevcut bölümler uzasın" → "uygula".

Perde dalındaki üç açılış (pafta dışı, tek kelime) kaldırıldı. Perdeye giren bant kendisi uzar:
05, 08, 12 ve landing'de 14 kendi başlığını iki maksi satırda (`BandLead`) taşır. Baş alanı ~2 ekran,
zemini sıcak beş duraklı rampadan geçer (grafit → derin bronz → bronz → kum → kâğıt), metin bronzda döner;
satırlar ekrandan geniş, sağdan sola akar, okuma çizgisinde parlak. Saf CSS (view timeline).
Azaltılmış harekette rampa statik çizilir, başlık bronz platoda sarılır.

| Commit | Kapsam |
| --- | --- |
| 50795c1 | Baş alanları, açılışların kaldırılması, ray aleti (ScrollTrigger), 05/08/12 düzen uyarlamaları |
| 6506c78 | `landing-acts.spec.ts` yeniden, grid ölçümü, footer oranı, footer yakalaması, 8 golden |
| fa58106 | Okunurluk düzeltmesi. Uzun satırların sonu header'ın altında kalıyordu. Satır artık hiç durmadan süzülüyor ve kendi zaman çizelgesi aralıklarına bağlı: ilk harf `contain 8%`'de sol kenarda, son harf `contain 78%`'de header'ın altında. Masaüstü punto 12,5vw, okuma hızı ≤ 1,01× (önce 1,6×). Sahip sabitlemeyi istemedi ("kalıp gibi"). |

**Doğrulama (HEAD + değişiklikler, temiz build):**
- kritik paket 176/176;
- görsel paket 145 + 1 tek başına yeniden koşuda geçti (font koruması);
- perde/axe/technical-landing/motion-grammar hedefli koşu 59/59;
- perf A/B (aynı makinede, taban b3fbf8f → değişiklik → taban, `reports/performance/landing-leads*`):
  - Mobil LCP 1372 ms (taban 1364/1376), CLS 0.
  - Mobil TBT≈ 1476 ms (taban 1383/1373, ~+100 ms).
  - Masaüstü TBT≈ 773 ms (taban 678/701, ~+85 ms).
  - Mobil transfer +152 KiB; tamamı yazı tipi: 05 artık `content-visibility` ön-işleme payında ve baş alanının Newsreader metni ilk yüklemede iniyor. Perde dalındaki açılış 05'i bu payın dışına itiyordu; perdeden önce de (cv-2) bu yazı tipleri yükleniyordu. TBT farkı da büyük olasılıkla bundan.
  - Olası iyileştirme: baş alanı serif yüklemesini ertelemek (sahip kararı).

**Bulunan ve çözülen:**
- axe, ekran dışında sağ kenardan taşan satırlar için var olmayan beyaz zemin ölçüyordu. Satırların dinlenme konumu kaymanın bitişi oldu (sağa hizalı, sütunda kırpılı). Tolerans listesi eklenmedi.
- Baş alanının içinde atlanınca ray aleti eski perdede kalıyordu. Gözlemci yerine ScrollTrigger kullanılıyor.

## Önceki Program — Perde Yapısı (2026-10-18/19)
**Branch:** `claude/perde-yapisi` (eaf9066'dan) · plan: `docs/landing-redesign/11-perde-yapisi-plani.md`
(sahibin izlenmeyen klasöründe, commit'lenmedi) · sahip talimatı: "uygula".

Zebra (bant bant grafit/kâğıt) yerine dört perde: I grafit (02–04) · II kâğıt (05–07) ·
III bronz grafit (08–11) · IV kâğıt (12–13) · 14 footer sert kenar. Perde geçişi üç dev açılışta
(`ActOpening`) yalnızca açılış ekranı tamamen kaplarken olur: CSS view timeline, kaydırmada JS yok.
Yedek ve azaltılmış hareket için `useActOpenings`.

| Commit | Kapsam |
| --- | --- |
| 15db64b | 07 bandı: telefonda görsel bağlantısı kartı taşırıyordu, masaüstünde ikincil görsel tek sütuna düşüyordu, telefonda tablo hücresi taşıyordu (3 sorun da 3626120 kaynaklı, 53bfa49 golden'ında fark edilmemişti) |
| b7bddc6 | Perde özelliği, `--tl-ground-*`, `--tl-green-paper` (NEXUS yeşili kâğıtta 2.24 → 4.97:1), ray aleti, i18n |
| 62441dc | `landing-acts.spec.ts`, grid ölçümü, `freezeVisualState` açılışları sabitler, 5 golden |

**Doğrulama (HEAD + değişiklikler, sahip düzenlemeleri hariç temiz build):** görsel paket 146/146;
landing regresyon (1280/375/768) geçti; kontrast taraması perde bantlarında 0 ihlal;
perf A/B (aynı makinede art arda, `reports/performance/landing-ab-*`):
- Mobil LCP 1408 ms (taban 1424/1396).
- Mobil TBT≈ 2252 ms (taban 2388/1959); gürültü bandı içinde.
- Masaüstü TBT≈ 467 ms (taban 931/468). CLS 0.
- Ölçümler ağır bellek baskısı altında (≈160 MB boş) alındı.

Kritik paket 175/176: kalan `navigation-reachability` ~94 rotayı gezerken iki kez, farklı rotalarda `net::ERR_INSUFFICIENT_RESOURCES` ile düştü. Aynı test bugün önceki kritik koşuda geçmişti; değişiklikler iç rotalara dokunmuyor. Bellek rahatken yeniden koşulmalı.

**Sahibe ait açık konular**
- Kalite kartlarında (10) etiket ile belge çizimi üst üste biniyor, Q-06 metni telefonda kart altında kırpılıyor: perde işinden önce de vardı, dokunulmadı.
- `npm run typecheck` `/admin/WBSView.tsx`'te hata veriyor: node_modules'ta supabase-js 2.117.3 kurulu (package.json ^2.95.3; büyük olasılıkla pnpm kurulumu). `/admin` dokunulmaz alan.
- Sahibin çalışma ağacı düzenlemeleri (koyu shadcn token'ları, html/body zemini) iç sayfa golden'larında 1 piksellik satır farkı üretiyor; commit'lenirlerse o golden'lar yeniden alınmalı.
- Push / PR / deploy yapılmadı.

## Önceki Program — A-A "Okuma Çizgisi" landing yeniden tasarımı (2026-10)
**Branch:** `claude/aa-okuma-cizgisi` · onay: "A-A Okuma Çizgisi" REV 01 (claude.ai artifact) ·
sahip talimatı 2026-10-18: "Tüm önerileri uygula".

| Faz | Kapsam | Durum |
| --- | --- | --- |
| AA-0 | Ölçüm (perf-landing, bundle guard), token'lar, ilk ziyaret diyeti | ✅ 3c906c0 |
| AA-1..3 | Giriş kapağı + kalem inişi, ray aleti, 02 kesit/dock, 05 şemalar, 07 levha, 08 indeks, 09 letterbox, 13 prob | ✅ 6e5b341 |
| AA-4 | Sayfa geçişi "pafta değişimi", menü numara yuvarlanması, `data-stage="three"` bayraklı WebGL sahnesi, legacy ağaç temizliği | ✅ d52f7e5 · df5cbe1 |
| AA-5 | Perf after-run, motion-audit, claims-gate, golden adjudikasyonu, bağımsız QA | ✅ 53bfa49 + rapor commit'i · QA 19/20 (D1 sahibe) |

**Sahibe ait açık kararlar**
- QA D1: 13 RFQ kılavuz çizgisi zengin profil dışında (kısa pencere / reduced motion) bitmiş hâliyle duruyor; uygulayıcı okuması `reports/qa/aa-okuma-cizgisi/adjudication.md`.
- Mobil Lighthouse ≥ 90 doğrulanmadı: LCP 5928 → 1376 ms, CLS 0; TBT üst sınırı `content-visibility` ile 3852 → ~1850–2000 ms. Kalan engel ilk React render’ı ve geç font yerleşimleri. Ayrıntı aynı dosyada.
- WebGL sahnesi varsayılan KAPALI (teslim tanımı CSS/SVG). Açmak için `index.html` `<html data-stage="three">` ya da tek ziyaret için `/?stage=three`; "landing'de canvas yok" kilidi masaüstü Lighthouse sayılarıyla birlikte kaldırılmalı.
- Push / PR / deploy yapılmadı; sahip onayı bekliyor.
- Çalışma ağacındaki sahip düzenlemeleri (index.html html/body/#root stili, package.json @vercel/analytics, use-theme.ts, index.css) bilerek commit'lenmedi.

## Önceki Phase (tarihsel)
**Phase 4.5 — Art Direction QA (Manuel)**

## Tamamlanan
- ✅ Phase 1 — Documentation (22 dosya)
- ✅ Phase 2 — Animation Architecture Centralization
- ✅ Phase 3 — Visual Elevation (entrance, kinetic typo, depth CSS)
- ✅ Phase 4 — Interaction Polish (velocity cursors, hover baseline, page transition)
- ✅ Phase 5 — Performance (will-change, BlurImage priority, Supabase preconnect)

## Şu An
Tüm kod fazları tamamlandı.

### Phase 6 — Teknik Pafta Landing (referans görsele hizalama)
Landing, referans görseldeki 14 bantlı teknik pafta düzenine getirildi.
Yeni bantlar: 04 MARQUEE, 11 REFERANSLAR; 12 SSS ve 13 RFQ ayrı bantlara bölündü.
10 KALİTE DOSYASI sertifika + CMM raporu + doğrulama şeridi olarak yeniden yazıldı.

**Yayın öncesi doğrulanmalı (içerik sahibi onayı gerekir):**
- 03 bandındaki altı rakam (±0.005 mm, 48 saat, 50+, %100 CMM, izlenebilir, %98 teslimat)
- 11 bandındaki referans firma adları — kullanım izni
- 10 bandındaki ISO 9001 / AS9100D / ISO 14001 sertifika iddiaları
- QR doğrulama servisi ve KAYNAKLAR PDF'leri henüz bağlanmadı (placeholder)

## Bekleyen Manuel Görevler (Headless Kısıtı)

### Phase 4.5 — Art Direction QA
`docs/lean/release-checklist.md` → Phase 4.5 bölümündeki her madde canlı tarayıcıda kontrol edilmeli:
- Hero: "Premium Industrial" ilk 3 saniyede net mi?
- Entrance 1.2s altında bitiyor mu?
- Motion ritmi: HIGH → CALM → CONTRAST → CALM var mı?
- CTA'lar (molten) dikkat çekiyor mu?
- Mobile'da premium hissi var mı, Lenis-off kırılıyor mu?

### Browser Verification
- sessionStorage sıfırla → entrance 1.7s'de tamamlanmalı
- Headline t=0.6s'de belirmeli
- hızlı scroll'da skewX ±3deg lean görünmeli
- ScrollTrigger: `ScrollTrigger.getAll().length` route geçişinden sonra artmamalı
- Cursor velocity scale: hızlı scroll'da ring büyümeli
- PageTransition: /teklif-al → molten, diğer → teal

## Aktif Constraint'ler
- `npm run build` her commit öncesi geçmeli
- Supabase schema / `/admin/*` / `/musteri-paneli/*` — dokunma yok
- Lenis mobile'da (<768px) kapalı
- gsap.context() cleanup zorunlu
- Reduced-motion check zorunlu
- Hardcoded renk / Z dışı z-index yok

## Blocker
Yok. Kalan görevler yalnızca canlı tarayıcıda manuel test.

---
*Detay için:* `docs/lean/task-backlog.md`
