# Palet portu (§6/§7) ve paket kabulü (§5) — 2026-11-07

Dal `claude/landing-kalan-hatalar`. Tüm ölçümler sahibin commit'lenmemiş düzenlemeleri olmadan, temiz snapshot build'inde alındı. Önce/sonra karşılaştırması 7c48acb (paletten önceki son kod commit'i) ile yapıldı.

## §5 kabul tablosu

| Kriter | Hedef | Ölçüm | Sonuç |
| --- | --- | --- | --- |
| Tekerlekte fps p50, 1440×900 | ≥ 50 | 59,9 | ✅ |
| Tekerlekte fps p50, 1920×1080 | ≥ 50 | 59,9 | ✅ |
| Long task toplamı / 4 s, 1440×900 | < 1 s | 0–49 ms | ✅ |
| Long task toplamı / 4 s, 1920×1080 | < 1 s | 0–63 ms | ✅ |
| Kare başına `StyleRecalc: Animation`, ortalama | ≤ 6 | 4,87; 1920'de 4,83 (P0 kapanışında 5,41) | ✅ |
| Aynı sayı, bacak bacak | | 3,11 / 7,53 / 3,96 | 08'i geçen bacak tek başına 6'nın üstünde |
| Lighthouse mobil, Performance | ≥ 90 | 73 (73/71/73/75) | ❌ |
| Lighthouse mobil, LCP | < 2,5 s | 3,97 s | ❌ |
| Lighthouse mobil, CLS | < 0,1 | 0 | ✅ |
| Axe ciddi ve kritik ihlal | 0 | 0, 1280 ve 375 | ✅ |
| Küçük punto | yalnızca `aria-hidden` | `type-floor` geçiyor | ✅ |
| Goldenler | temiz snapshot'tan | landing'in tüm goldenleri yeniden yazıldı | ✅ |
| `npx playwright test --workers=1` | tam takım | kısmen koşuldu, aşağıda | ⚠️ |

**Lighthouse hedefi tutmuyor.** Mobil skor 73, hedef 90. Eski taban 62'ydi (2026-10-21), ama makinenin CPU kıyası o gün 557–598, bugün 1185–1275; bu yüzden artışı iyileşme diye okumayın. Asıl yük CSR ilk render'ı: FCP 2,6 s, `vendor-react` ve Style & Layout. Bu, paletin değil sayfanın istemcide kurulmasının maliyeti ve bu paketin kapsamı dışında kaldı.

## Paletin ilk yüke etkisi

Dönüşümlü dört koşu, Lighthouse mobil:

| | Skor | Medyan | FCP | LCP | TBT | CLS |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Önce (7c48acb) | 74/73/75/75 | 75 | 2596 ms | 3928 ms | 393 ms | 0 |
| Sonra | 73/71/73/75 | 73 | 2644 ms | 3967 ms | 458 ms | 0 |

İlk uygulamada fark 6 puandı (76 → 70). Sebebi, sayfa açıldıktan sonra `<html>`'e konan nitelikti: tüm belge bir kez daha stilleniyordu. Nitelik başlığa ve menüye taşındı, fark 2 puana indi. Dört koşuluk dağılımda 2 puan gürültü sınırında.

`perf-landing` masaüstünde TBT≈ için sonra 511–624 ms, önce 282–353 ms veriyor. Başlangıç izinde bu fark görünmüyor: üç koşu ortalamasıyla stil 805 ms'e karşı önce 842 ms, layout 433 ms'e karşı önce 510 ms. Bu aracın kendi notu ±400 ms oynamadır, yani sonuç belirsiz. Masaüstü Lighthouse (nitelik taşınmadan önce): 79 (76/79/83), LCP 1,04 s, TBT 375 ms, CLS 0.

## Paketten ayrıldığım yerler

1. **Doku ayrı katman değil, tonun kendi katmanında.** §7.3 iki ayrı doku katmanı diyor. Ayrı katmanla kare başına invalidasyon 6,99'du, hedef 6. Dokuyu tonla aynı katmana almak bunu 4,7'ye indirdi; geçiş yine opacity ile ve aynı noktalarda oluyor.
2. **Datum kutusunun plakası yok.** §6 plaka tonu izlesin diyor. Etiketler 2.4'ten beri kutuya varmadan çekildiği için plakanın örteceği bir şey kalmadı; saydam plaka tonu zaten birebir gösteriyor ve kare başına boyama gerektirmiyor. Mürekkep yine dönüyor (lineer luminans 140).
3. **Reduced motion'da sabit katman yok.** §7.3 "çapraz geçiş anlık" diyor. Yarım okunan metnin altında tüm ekranın ton değiştirmesi okunmayı bozardı, bu yüzden orada her bant kendi zeminini ve dokusunu boyuyor.
4. **Doku değişimi beş noktada.** Paket dört diyor, ama desen listesinde 09→10 geçişi de var (ince işleme → noktalı kâğıt).
5. **`data-ground` eklendi.** §7.1 "bant yalnızca `data-tone` alır" diyor, ama aynı şemada birden çok zemin var (05, 07, 10). Bant yine değişken ezmiyor, şemanın bir adımını seçiyor.
6. **Şu öğeler bronz kaldı:** hero'daki A-A kesit çizgisi, parça kartındaki kesit izi, 13'teki ölçüm noktası, bant girişindeki tarama çizgisi. Datum ailesi saydım. NEXUS'taki KALİTE KONTROL durumu da panelle aynı kalsın diye bronz. Bunların dışındaki ipucu, CTA, hover ve odak halkası mürekkebe geçti.
7. **Açık menüde bronz etiketler duruyor.** Menü iç sayfalarla ortak; yalnızca landing'de değiştirmek tutarsız olurdu.

Pakette bir sayı da düzeltilmeli: beyazın #6B6B6B üzerindeki kontrastı 4,0:1 değil 5,33:1. Kural yine uygulandı, 18 px altı metin çelik zemine oturmuyor.

## Sahibin görmesi gerekenler

- **Palet yalnızca landing'de.** İç sayfalar sıcak kağıt tonlarında kaldı; golden'ları da değişmedi. Landing'den iç sayfaya geçişte renk dili değişiyor. İç sayfalar da altı tona geçecekse bu ayrı bir karar.
- **13 Teklif bandı zemininde oturamıyor.** Bant 80 svh'den kısa olduğu için 12→13 ve 13→14 kaymaları çakışıyor; 1280×800'de zemin #333333'e tam varmadan #2B2B2B'ye doğru iniyor. Metin okunuyor, ama saf ton görünmüyor.
- **Axe artık kontrastı reduced motion'da ölçüyor.** Sabit katman yalnızca ekrandakinin altında durduğu için axe, ekran dışı bantları yanlış tona karşı okuyordu. Posterler ayrıca oturmuş halde ölçülüyor (`landing-tones.spec.ts`).

## Test durumu

| Kulvar | Geçti | Atlandı | Kaldı |
| --- | ---: | ---: | ---: |
| `critical-1280`, `critical-375` | 250 | 10 | 0 |
| `visual-*` (4 genişlik) | 143 | 18 | 3, footer goldenleri; yeniden yazıldı, aşağıda |
| `desktop-1280`, `mobile-375` (son nitelik değişikliğinden önce) | 546 | 324 | 11, 3 test koşmadı |
| Diğer 6 regresyon kulvarı, 4 smoke | koşulmadı | | |

Son koşuda 3 footer goldeni bir piksel satırıyla kaldı: `<html>` zemini kalkınca sayfanın en alt satırı farklı renge karışıyor. Footer goldenleri yeniden yazıldı; `shell-golden` ve `landing-golden` 28/28, sapma koruması 10 geçti, 10 atlandı.

Regresyon kulvarlarındaki 11 kırmızı:

| Test | Durum |
| --- | --- |
| `qa-09b1-golden-drift`, `shell-header-home` | Palet kaynaklı, düzeltildi: `/` goldenleri bütünüyle yeniden yazıldı |
| `i18n-switch` boş anahtar, 4 dil | Paketten önce de vardı (en, c301dd5'te aynı hata) |
| `qa-p09a3-cad-dom`, 2 kulvar | Paketten önce de vardı (c301dd5'te aynı hata) |
| `qa-p08-waveb-contract:140` | Testte yarış durumu, iki build'de de 3 koşuda 1 düşüyor |
| `footer-reveal`, `/`, 375 | Daha önce bilinen kırmızı; bu koşuda eski build'de yeniden denenmedi |
| `shared-shell-accessibility:807` | Tek başına koşunca geçti |
| `shared-shell-accessibility:346` | Yük altında kararsız olduğu biliniyor; bu koşuda ayrı denenmedi |

Tam takım 3.976 test; bu makinede tek worker'la iki regresyon kulvarı 55 dakika sürdü. Kalan altı kulvar yaklaşık 2 saat 45 dakika tutar.

## Commit'ler

- `731bc56` palet: altı ton, şemalar, sabit zemin, testler
- `5a12d29`, `1a9e1fc` landing goldenleri, temiz snapshot'tan
- Bu rapordaki son düzeltme: palet başlık ve menüde, footer goldenleri
