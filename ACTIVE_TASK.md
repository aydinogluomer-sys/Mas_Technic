# ACTIVE_TASK.md
> Her session başında oku. Bitince güncelle.

---

## Aktif Paket — Landing kalan hatalar (2026-11-05)
**Branch:** `claude/landing-kalan-hatalar` · paket: `docs/landing-redesign/22-kalan-hatalar-uygulama-paketi.md` (sahibin izlenmeyen klasöründe) · rapor: `reports/performance/p0-kapanis-2026-11-05.md`.

Durum: **P0 ve P1 kapandı** (1.1–1.5, 1.7; 2.1–2.6). P1 kapısı (temiz snapshot, 7c48acb): kritik 227 geçti, 10 atlandı; görsel 145 geçti, 18 atlandı; bundle geçti; tekerlek 59,9 fps. Bellek baskısında iki kırmızı (1440 tam sayfa golden, menü rota testi `ERR_INSUFFICIENT_RESOURCES`), ikisi de tek başına koşunca geçti. **§6/§7 palet portu da uygulandı** (yalnızca landing): `src/styles/landing-tones.css`, rapor `reports/performance/palet-kapanis-2026-11-07.md`. §5: tekerlek, axe, CLS ve goldenler tutuyor; Lighthouse mobil tutmuyor (73, LCP 3,97 s, hedef 90 ve 2,5 s). Tam test takımının 6 regresyon kulvarı ve smoke'lar koşulmadı. Açık: iç sayfaların palete geçip geçmeyeceği sahibin kararı. Kalan: 3.1 ve 3.2 sahibin kararıyla en sona bırakıldı, sonra NEXUS filmi.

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

### Lead posterleri — Round 8 (2026-10-30)
Sahip, atipo'nun Round 8 örnek sayfasını göstererek: "Tüm yaptıklarını geri al ve … agresif, tüm ekranı kaplayan (oversized) İsviçre tarzı (Swiss grid) tipografik poster tasarımını görsel olarak değil; gerçek HTML metinleri, CSS Grid ve clamp() kullanarak birebir kodla." Hedef: 05, 08, 12, 14. Plan onaylandı; onay görseli (scratchpad, Round 8 Four ile, A/B varyant, 24 kare) → "Varyant A'yı uygula; woff2'yi doğrudan commit et; kısa ekranlarda (`max-height: 720px`) tavanı ve dikey boşlukları sıkıştır."

| Commit | Kapsam |
| --- | --- |
| d2f740a | Günün iki lead tasarımı (editöryal blok a0af7c7, kelime yığını 75084b2 ve hash satırları) geri alındı; tasarımdan bağımsız test düzeltmeleri (hash inişi + Lenis sınırı, adlı bekleyen istekler, `laidOut()`, header beklemesi, drift tipi, menü saati, footer yaklaşması) tutuldu. |
| bbf878d | Round 8 Four (sahibin lisansı; Font Squirrel kiti, 10 KB woff2) `public/fonts`'ta, `--tl-font-poster`, `font-display: block` + boşta ısıtma, `Poster Fallback` = Impact büyük harf tablosuyla (`metrics.mjs` poster rolü); kit `.references/fonts/` (gitignore). Lead = tek ekranlık poster: başlığın cümle parçaları master sütunları dolduran satırlar (`--fit × 1cqi`, önceden hesaplanmış `poster-fit.ts`, `scripts/fonts/poster-fit.mjs`; tr/en/de, ru/zh sarmalı maksi satıra düşer), aksan/çengel payları `--above/--below`, indeks kaydı mono 700 20px (sorular sans), telefonda kelime yığını, kısa ekran kırılımı; rampa mekanizması aynı, kayma kaldırıldı; `lead-travel.ts` boyutu kelimeden okur; süreç gövdesinin liste kuralları gövdeye kapatıldı (postere sızıyordu). Testler: acts (doldurma + plato sınırları `--lead-pad`'den), tipografi muafiyeti (`tl-poster-word/-text`), font bekçisi Round 8, travel seat tavanı, grid eksenleri poster satırları. |
| a40dec2 | Golden'lar temiz snapshot'tan (26 kare), `docs/lean/06` dördüncü yüz + poster kuralları, `docs/lean/07` poster hareket sözleşmesi, bu bölüm, `reports/performance/landing-poster-{before,after}`. |

**Doğrulama** (temiz snapshot: HEAD + bu dosyalar, `C:\Users\Trade Bilisim\snap-mas`, `.env` kopyalanmış, preview 4199; sahibin commit'lenmemiş index.html/index.css/package.json/use-theme dışarıda)
- `npm run build` geçti; tsc yalnızca bilinen WBSView hatası; landing bütçesi PASS: bootstrap 81,6 / 145, hydrated 162,7 / 172 KiB gz (önce 163,0).
- acts + grid eksenleri: critical-1280/375 16 geçti, 2 beklenen atlama; desktop-1440-short + landscape-844 12 geçti, 2 atlama (844'teki eski iki marjinal kırmızı kapandı).
- footer travel + tipografi kapısı: desktop-1280, mobile-375, tablet-768 27/27.
- Görsel suite dört genişlikte: 33+33+39+33 geçti; `rfq` kabuk golden'ı ve A2 sohbet girişi snapshot'ta `.env` yokken düşüyordu (Supabase URL derlemede gömülü; tabanda da aynı), `.env` ile 4/4.
- Golden'lar: 26 kare değişti, hepsi beklenen — `landing-fullpage` ×4, `shell-footer-*` 5 rota × 4 genişlik (footer posteri her sayfada), `navigation-open` 1280/1440 (yalnız saat: korunan sabit-saat düzeltmesi 09:00, eski kare 18:15'te alınmıştı).
- Kabuk erişilebilirliği (axe, desktop-1280 + mobile-375): 15 geçti, 16 atlama, 1 kırmızı — 94 rota sözleşmesi `/sss`'te iki script isteğinin (landingRich, cssVar) sürücüde 21 s "bekliyor" görünmesi (a0af7c7'de adlandırılan önceden var olan sürücü yarışı); tek başına 2,7 dk'da geçti. Axe ihlali yok.

**Performans** (`scripts/perf-landing.mjs`, 3 soğuk koşu medyanı, taban = d2f740a temiz snapshot 4195 / sonra = 4199, `reports/performance/landing-poster-{before,after}.*`)
- Mobil: FCP 920 → 896, LCP 1480 → 1488, CLS 0 → 0, TBT≈ 2155 → 2223 ms (bu makinede gürültü ±80), aktarım 751 → 612 KiB, yüklemeden önceki JS 118,5 → 120,8 KiB (fit tablosu + bileşen).
- Masaüstü: FCP 272 → 280, LCP 408 → 416, CLS 0, TBT≈ 443 → 392 ms.
- Çalışma anında ölçüm yok: kelime yığınının +359…+1420 ms'lik TBT maliyeti geri gelmedi.

**Sahibe not:**
- Depo public; lisanslı woff2 sahibin kararıyla commit'lendi (zip `.references/fonts/`'ta, izlenmiyor). Lisans hassasiyeti için depo Private'a çekilebilir.
- Round 8 Four tek kesim ve tasarlanmış eğik; küçük "ı" yok (posterler büyük harf). Rusça/Çince lead'ler eski iki satırlı sarmalı biçimde kalır (yüzde glif yok).
- Kısa masaüstü (1440×650): tavan 28svh; poster tek ekran, uzun satırlar sağda boşluk bırakır.
- Varyant B (indeks Round 8) uygulanmadı: 56px altında "M" harfi "IVI" okunuyor.

### Lead posterleri, ikinci tur — gutter, asimetri, not, yaklaş → otur → bekle → bırak (2026-11-01)
Sahibin bbf878d incelemesi (2026-10-31): yazılar kolon çizgisinin üstünde (gutter yok), her satır sütunu dolduruyor (kütle %33/33/33), küçük yazı mono, uzak ve gövdenin tekrarı, posterler duruyor. "Bulgularını ve isteklerimi harmanlayan bir plan" → plan onaylandı → onay prototipi (scratchpad `poster-proto/`, Chrome) → "Uygula". Uygulama beş mercekli bir incelemeden geçti (iş akışı, 39 ajan, her bulguya iki şüpheci): 17 bulgu, 6'sı şüphecilerden geçti; geçerli olanların hepsi düzeltildi.

| Commit | Kapsam |
| --- | --- |
| d8ca010 | Sahne (`.tl-poster-stage`, CSS sticky, adlı view timeline `--lead`): satırlar kendi satırlarında kayarak gelir (contain 0–70%, gutter'da kırpılır), oturur, bekler (70–100%), sayfayla gider. Gutter (`--poster-gutter` 24/16/12), sıkı satır arası (em taşmaları), kompozisyonlar 05 The Fight · 08 Mockingbird · 12 Float · 14 Synthix, GROUP (`groupFits`) ve STACK (`canStack`: 2–3 kelime, 05'te boyları yakın; telefonda yalnız dik ekran). Not (`PosterNote`): 05 kayıt satırı, 08 dört sektör ailesi (menüden türetilmiş linkler), 12 üç SSS kapısı + "Tüm sorular"; 7 anahtar dört dilde; plaka posterden kalktı. Her yükseklikte tek ekran (`--poster-room`/`--poster-fit-cap`), tabandaki satır kırılır, yedek diller aynı odada. Footer yolculuğu kademeye uyarlandı (temasta sol kenar, butonların yanında aralık boyu belirler, iniş sayfa bitmeden tamamlanır). Ray aleti bronz anında; lead bantlarının yer tutucusu artık 900px kuralını yeniyor. |
| 6d9ca98 | Testler: acts (not yapısı, rampa kendi aralığında, yaklaş/otur/bekle/bırak, satır başına beklenen dolum payı, sahne tam bir ekran, dinlenmede tutulmaz), grid eksenleri (sahne/baş/not çizgilerde, gutter ≥ 12 px), footer yolculuğu (temasta sol kenar, sütunu aşmaz, istifte tavan), tipografi muafiyeti (`tl-poster-line`), grid probu, Firefox/WebKit smoke speci. |
| ddba168 | Golden'lar temiz snapshot'tan, `docs/lean/06` (ikinci tur kuralları) ve `07` (evre mimarisi, footer uyarlaması), bu bölüm, `reports/performance/landing-poster2-{before,after}`. |

**Doğrulama** (çalışma ağacı derlemesi, preview 4173; golden'lar temiz snapshot'tan)
- `npm run build` geçti; tsc yalnızca bilinen WBSView hatası; claims-gate PASS; landing bütçesi PASS: bootstrap 81,6 / 145, hydrated 163,0 / 172 KiB gz (önce 162,7).
- Landing paketi: critical-1280 77 geçti, 1 atlama; critical-375 76 geçti, 2 atlama. Acts + grid eksenleri desktop-1440-short, landscape-844, tablet-768: 30 geçti, 6 beklenen atlama.
- Footer yolculuğu + tipografi kapısı: desktop-1280, mobile-375, tablet-768 27/27.
- Smoke speci Chromium'da (1440, 390) 2/2. Firefox/WebKit bu makinede kurulu değil (depo tarayıcı kurmaz); CI koşacak.
- Kabuk erişilebilirliği (desktop-1280 + mobile-375): 15 geçti, 16 atlama; 94 rota sözleşmesi toplu koşuda bir rotada 7 uygulama parçasının 20 s "bekliyor" görünmesiyle kırmızı (bilinen sürücü yarışı), tek başına 1,3 dk'da geçti. Landing axe speci (toleranssız) iki kritik koşuda yeşil.
- Elle ölçüm (scratchpad `verify-posters.mjs`): sahne yaklaşma ve beklemede tepede tutuluyor, satırlar gutter'da 0 px kaymayla oturuyor; oturmuş poster 1440×900, 1440×650, 1280×800, 1280×540, 768×1024, 375×812, 375×667, 932×430, 844×390, 720×450, 667×375, 640×400'de tek ekranda (tr; en/de dik ve masaüstü boyutlarda; ru beş boyutta). Footer butonlarla 0,2 px içinde hizalı oturuyor.
- Golden'lar temiz snapshot'tan (`git archive` 6d9ca98 + `.env`, preview 4194, sunulan sayfanın snapshot olduğu koşudan önce doğrulandı; sahibin commit'lenmemiş dosyaları dışarıda): dört genişlikte 146 geçti, 20 kare değişti, hepsi beklenen — `landing-fullpage` ×4 (posterler dinlenmede), `shell-footer-*` 5 rota × 768/1280/1440 (kademeli oturmuş cümle), 375'te yalnız `shell-footer-journal` (gutter'ın yuvarlamasıyla oturmuş cümlede piksel altı kayma; 375'te footer satırları kademesiz).

**Performans** (`scripts/perf-landing.mjs`, iç içe iki geçiş, profil başına 6 soğuk koşunun medyanı; taban = d49879a temiz snapshot 4195, sonra = 6d9ca98 temiz snapshot 4194; `reports/performance/landing-poster2-{before,after}.*`)
- Mobil: FCP 1096 → 1046, LCP 1532 → 1456, CLS 0 → 0, TBT≈ 2541 → 2676 ms (bu makinede koşudan koşuya ±400), aktarım 612 → 612,9 KiB, yüklemeden önceki JS +0,9 KiB (fit tablosu, not bileşeni).
- Masaüstü: FCP 288 → 302, LCP 442 → 434, CLS 0, TBT≈ 798 → 660 ms.
- Sahne ve satır hareketi saf CSS (scroll timeline): kaydırmada script yok, yüklemede yeni ölçüm yok.

**Sahibe not:**
- Yeni 7 anahtarın RU/ZH çevirilerine bir bakın (`Kontrol planı. Kurulum onayı. …`, üç SSS sorusu, "Tüm sorular", "Sektör aileleri", "Diğer sorular").
- Kısa ve yatay ekranlarda satırlar ekranın odasıyla sınırlanır; poster bütün kalır, uzun satırlar sağda boşluk bırakır (1440×650'deki gibi).
- İngilizce ve Almanca ilk cümleler 4–5 kelime olduğu için yığılmaz, tek satır kalır; yığın yalnız 2–3 kelimelik cümlelerde.
- Küçük yazı artık Round 8 (ilk turdaki "Varyant B uygulanmadı" notunun yerini alır: prototipte onaylandı; M'nin "IVI" okunması fontun karakteri, 24 px altına inmez).

### Lead posterleri, üçüncü tur — Round 8 örnekleri + Datum + kayan bant numarası (2026-11-02/03)
Sahibin sorunu: poster bitip gövde gelince eskiz çizgileri kayboluyor. Önerilen **Datum** prototipi onaylandı (claude.ai/artifact/1mpH8orG5HeMf4my6RcvKw). Sahip "Uygula" dedi, prototipteki kayan bant numaralarını da istedi ve üç Round 8 örneğiyle bir Gemini promptu verdi: "birebir uygulama, doğru uygulama ile yap". Plan: `docs/landing-redesign/16-poster-mimarisi-datum-plani.md` (sahibin izlenmeyen klasöründe).

| Commit | Kapsam |
| --- | --- |
| 7993e6b | **05 STAIR** ("Master the urban jungle"): başlık tek boy satırlarda, merkezler örnekten ölçüldü, blok sağa sola salınıyor. Önde üst etiket "Kanıtla ilerleyen üretim", sonda künye olarak kayıt satırı. Yeni başlık dört adımı sayıyor (`Karardan|parçaya: analiz,|…`, dört dil). **08 CREDITS** ("The rumble jungle"): koyu zeminde ortalı blok. İkinci cümle ve her ailenin numarası ile pafta sayısı omuzlarda, taban çizgisinde; üzerine gelinen dışındakiler soluklaşıyor. **12 INDEX** (Gemini'nin İsviçre gridi): başlık sol üstte, altında 3/4/5 kolon: protokol, aşağıdaki dört soru (her biri sorusunu açar), kapılar. **Datum:** beklemenin içinde (`contain 78–96%`) çizilir. 05'te raydan, 08'de ortadan, 12'de oktan inen kılavuzla (anchor positioning) iki yana. Bırakınca gövdenin üst kenarı olarak kalır; 05'in adım ayraçları ve 12'nin kaynaklar ayracı ondan aşağı uzar. Dinlenmede gövdenin üst kenarı. **Kayan numara:** her bandın numarası header'ın altında tutulur; lead bantlarında yalnız koşarken, mürekkebi bronzda döner. Fit'ler yeniden üretildi. |
| e7c5e08 | Testler: üç kompozisyonun küçük register'ı (08'in sayıları 13'e toplanıyor, 12'nin konuları kendi sorularını açıyor), datum (başta çizilmemiş, sonda kenardan kenara, yazının altında, bırakmada gövdenin 0–32 px üstünde), uzatma çizgileri, kayan numara; hold/fill/dinlenme/grid eksenleri yeni kaplarla. |
| 50fd4ec | Grafit başlıktan sonraki kâğıt bandın beyaz numarası yerinde kalır (kâğıda kaymasın). |
| 8fac522 | 35 golden temiz snapshot'tan; sonra dört genişlikte tüm görsel takım 146 geçti. |
| 5b0f709 | **Sahibin Figma geçişi** (figma.com/design/pUZ9wIOD1vTujaYNgZXkxQ). Posterler canlı siteden Figma'ya kuruldu: Round 8 tarayıcının glif konumlarında vektör olarak. Sahip orada düzenledi, düzenleme ölçülüp koda işlendi. Satırlar dikeyde uzatıldı (`--stretch` 05 1,24 · 08 1,14 · 12 1,58; `scale`). 05: KALİTE VE merkezi, üst etiket ve künye hizaları. 08: omuz sayıları ve "pafta pafta." etiketi kalktı (başlıkta ekran okuyucuya kalır), numaralar sol üst omuzda, sıra Yüksek Teknoloji · Endüstriyel Sistemler · Seri Üretim · Enerji & Altyapı, blok ekranı dolduruyor. 12: ikinci satır aşağıda, girintili, %95 genişlikte. Datum sahnenin tabanında, yani gövdenin üst kenarı. 1440×900'de 05 satırları 1 px içinde, 08/12 birkaç px içinde. |
| 69c58fc | landing-fullpage ×4 temiz snapshot'tan (5b0f709); kabuk, iç sayfa, wave-b ve navigasyon kareleri 375/1440'ta değişmeden 38/38. |
| f0e95a7 | **İkinci Figma turu.** 05 masaüstünde (≥1181) satır satır Figma'daki gibi yerleşip çiziliyor (`--x5/--y5/--sx5/--sy5`, hepsi S cinsinden); KARARDAN uzun, ortadaki satırlar geniş; altında merdiven kalıyor. 08 (sahibin isteği): "pafta pafta." sağ omuzda geri; her ailenin sektörleri küçük puntoyla, ilk iki satırın sağında, son ikisinin solunda; 1181 altında altyazı. 12: kapılar solda ikinci satırın girintisinde, protokol 8. kolonda, konular sağda, satır aralığı 1,14. Datum gövdeye teğet: çizgiler alt kenarından boşluksuz büyüyor, 12'nin soru listesi datuma çıkıyor. 1440×900'de 05 1 px, 12 3 px içinde. |
| eaaa6aa | landing-fullpage ×4 temiz snapshot'tan (f0e95a7); diğer kareler 375/1440'ta 38/38; tipografi sayımı build'de 375 ve 844'te geçiyor (dev'deki kırmızı stil dosyasının geç gelmesi). |
| d4c0dd5 | **Ölçülü kompozisyonlar (2026-11-04).** Sahip Figma'da yalnız yerleştirme yaptığını söyledi; yüzle ölçüldü, öneri Figma'ya kondu ("Öneri · ölçülü"), sahip "12A" ile hepsini seçti. ≥1181'de her poster tek boy, yüzün kendi oranı, eşit satır adımı; `--stretch` ve `--x5/--sx5` kalktı. 1440×900: **05** 182 px / adım 160, **08** 153 px / adım 165 (eksen ≈746), **12** üç satır 215 px / adım 194 (`technicalFaqLead`, dört dilde kendi kırılımı; Almanca dört satır). Küçük yazı tek adım (`--poster-small-line`, 36 px). 12 artık merdiven; telefon yığını ve `canStack`/`groupFits`/kelime fit'leri silindi. Sapmalar: 08'in numaraları öneriden 6 px yukarıda (04, üç satırlık sektör bloğundan ayrılsın diye). 08'de RU/ZH'de numara ve sektörler satır altında; 600 px altı yükseklikte sektörler gizli (gövde hepsini sayıyor). Yeni test: tek boy, `scale` yok, eşit adım. |
| (bu commit) | landing-fullpage ×4 temiz snapshot'tan (d4c0dd5, `git archive`); diğer tüm görsel testler 375/1440'ta değişmeden 70 geçti, 12 atlandı. landing-acts, grid eksenleri, poster smoke ve tipografi sayımı 320/375/390/768/844/1280/1440-kısa/1440'ta geçti; son düzeltmelerden sonra kırmızı olan testler yeniden koşuldu. |

**Gemini promptundan alınmayanlar** (plan §1): `skewX` (yüz zaten −11° eğik, eğim ~21°'ye çıkardı), `font-weight: 400` (yüz 500), display'de `overflow:hidden`/`text-overflow:clip` (Ç/Ş/İ keser), harf aralığı, sabit `vw` boyları (ölçülmüş fit kullanılıyor), tek yöne merdiven (örnek zikzak). Gövdeler baştan yazılmadı: mimari posterlerde, gövde datumla bağlanıyor.

**Doğrulama**
- **Testler (dev, 1440/1440-kısa/375/768/844):** landing-acts + grid eksenleri 63 geçti. İlgili landing ve iç sayfa testleri geçti; tek kırmızı dev'e özgü (GRID OVERLAY rozeti bir footer linkini örtüyor).
- **Kapılar:** build, iddia kapısı (301 kontrol) ve landing bütçesi PASS. Lint'te yeni hata yok (satır 79'daki önceden var).
- **Golden'lar:** temiz worktree (50fd4ec) build'inden; sunulan giriş betiği snapshot'ınkiyle eşleşti. landing ×4 beklenen değişim. İç sayfa ve footer karelerinde içerik kıpırdamıyor: yapışkan numara rayına ayrı bir katman veriyor ve yazının kenar yumuşatması değişiyor (7f9609d'de aynı kareler geçiyor).
- **Performans** (`reports/performance/landing-poster3-ab.md`, 3 iç içe çift, 9'ar koşu): mobil eşit, LCP eşit, CLS 0. **Masaüstü TBT her çiftte +0,4–0,5 s**: zengin profilde 05/08 satırları ve etiketleri, datumlar, kılavuz, uzatma çizgileri ve `:has()` altındaki numara mürekkebi. Henüz ayrıştırılmadı; sıradaki kaldıraçlar raporda.

**Sahibe not (ölçülü tur):** 12'nin yeni satır kırılımları EN/DE/RU/ZH için benim seçimim; bir bakın. Performans A/B'si bu turda tekrarlanmadı, masaüstü TBT notu açık.

**Sahibe not:**
- Yeni metinler: 05'in başlığı ve üst etiketi, 08'deki "{{n}} pafta", 12'nin protokolü, "Bu paftadaki yanıtlar" ve dört konu adı. RU/ZH çevirilerine bir bakın.
- 12'nin referans görseli (Gemini'nin "3. görsel"i) bu konuşmaya gelmedi. Kompozisyon Gemini'nin tarifinden kuruldu; görseli gönderirseniz ona göre düzeltilir.
- 3. görsel dik Round 8 ile dizilmiş. Elimizde yalnız eğik "Four" kesimi var, jenerik bloğu bu kesimle dizildi.
- 08'de gövdenin dikey çizgisi yok (plaka yapışkan ve kendi çerçevesi var); datumu var.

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
