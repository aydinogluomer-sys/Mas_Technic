import { LEAD_TIME_STATEMENT, PUBLIC_CITY, QUOTE_RESPONSE_TIME } from "@/content/claims";
import { CAD_ACCEPTED_EXTENSIONS } from "@/utils/cadFiles";
import { servicePages, type ServicePageData } from "./servicePages";

/**
 * ".step, .stp, .stl, .obj, .iges, .igs, .3mf"
 *
 * Elle yazılan liste SolidWorks, DXF, DWG ve PDF’i kabul ettiğimizi söylüyordu;
 * `validateCadFile` dördünü de reddediyor. §J
 * `ACCEPTED_CAD_FORMATS: DERIVE_FROM_CURRENT_WORKING_IMPLEMENTATION`.
 */
const CAD_EXTENSION_LIST = CAD_ACCEPTED_EXTENSIONS.map((ext) => `.${ext}`).join(", ");

export interface FaqEntry {
  question: string;
  answer: string;
  keywords: string[];
}

/* ═══════════════════════════════════════════════════════════════════════════
   BU DOSYA BİR YAYIN YÜZEYİDİR — 09a-C2

   `ChatBot.tsx` `findBestFaqMatch()` sonucunun `answer` alanını doğrudan
   ekrana yazar ve yanıtlar YERELDİR: hiçbir ağ çağrısı, hiçbir moderasyon
   katmanı yok. Buradaki bir cümle, ziyaretçiye şirket politikası olarak
   söylenir. Bu yüzden yayın eşiği bir sayfa metniyle aynıdır, daha düşük
   değil.

   Aynı sebeple `collectServiceFaqs()` `servicePages.ts` içindeki HER `faq`
   girdisini buraya taşır: o dosyadaki bir teslim süresi iddiası, düzeltilmemiş
   bir sohbet yanıtıdır.

   09a-C2’de kaldırılanlar: üretim/teslim süreleri, ödeme ve vade koşulları,
   iade/değişim taahhüdü, çalışma saatleri ve `İstanbul merkezli` — sonuncusu
   §A `PUBLIC_CITY: İzmir` ile ve bu dosyanın kendi adres yanıtıyla
   çelişiyordu. Süre gerektiren yerlerde tek kaynak `@/content/claims`:
   yetkili olan `QUOTE_RESPONSE_TIME`, olmayan yerde `LEAD_TIME_STATEMENT`.
   ═══════════════════════════════════════════════════════════════════════════ */
export const staticEntries: FaqEntry[] = [
  {
    question: "Teklif nasıl alabilirim?",
    answer: "Teklif almak için [Teklif Al](/teklif-al) sayfamızı ziyaret edebilirsiniz. CAD dosyanızı yükleyerek hızlı teklif alabilirsiniz. Alternatif olarak sales@mastechnic.com adresine mail atabilirsiniz.",
    keywords: ["teklif", "fiyat", "maliyet", "ücret", "para", "ne kadar", "kaç tl", "bütçe", "hesap"],
  },
  {
    question: "İletişim bilgileriniz nelerdir?",
    answer: "📞 Telefon: +90 (536) 564 51 94\n📧 E-posta: sales@mastechnic.com\n📍 Adres: Ataşehir Mah., 8287. Sok. No: 4, 35620 Çiğli/İzmir\n\nDetaylı bilgi için [İletişim](/iletisim) sayfamızı ziyaret edin.",
    keywords: ["iletişim", "telefon", "adres", "email", "mail", "nerede", "konum", "ulaşım", "numara"],
  },
  {
    question: "Hangi sektörlere hizmet veriyorsunuz?",
    answer: "Havacılık & uzay, savunma sanayi, otomotiv, medikal, robotik, enerji, denizcilik, hidrolik ve daha birçok sektöre hizmet veriyoruz. Detaylar için [Yüksek Teknoloji](/endustriyel/kategori/yuksek-teknoloji) ve diğer sektör sayfalarımıza bakabilirsiniz.",
    keywords: ["sektör", "endüstri", "havacılık", "otomotiv", "medikal", "savunma", "hangi sektör"],
  },
  {
    question: "Prototip üretimi yapıyor musunuz?",
    answer: `Evet! Tek parçadan başlayarak prototip üretimi yapıyoruz. ${LEAD_TIME_STATEMENT} Detaylar için [Prototip Üretim](/endustriyel/prototip-uretim) sayfamıza bakın.`,
    keywords: ["prototip", "numune", "tek parça", "deneme", "örnek", "sample"],
  },
  {
    question: "Hangi CNC hizmetleri sunuyorsunuz?",
    answer: "CNC frezeleme (3-4-5 eksen), CNC tornalama, hassas mikro işleme, derin delik & raybalama, lazer kazıma, yüzey işlemleri, montaj ve daha fazlası. Talaşlı imalat hizmetlerimiz için [Talaşlı İmalat](/hizmetler/kategori/talasli-imalat) sayfamızı inceleyin.",
    keywords: ["cnc", "hizmet", "servis", "ne yapıyorsunuz", "neler sunuyorsunuz", "frezeleme", "tornalama"],
  },
  {
    question: "Teslimat süreniz ne kadar?",
    answer: `${LEAD_TIME_STATEMENT} Bir işin terminini çoğu zaman tezgâh değil malzemenin gelişi belirler; bu nedenle tedarik durumu üretim planlanmadan önce, teklif aşamasında değerlendirilir.`,
    keywords: ["teslimat", "süre", "zaman", "ne zaman", "kaç gün", "hızlı", "acil", "termin"],
  },
  {
    question: "Hangi malzemelerle çalışıyorsunuz?",
    answer: "Alüminyum (6061, 7075), paslanmaz çelik (304, 316), karbon çelik, titanyum, pirinç, bakır, PEEK ve POM/Delrin gibi mühendislik malzemeleriyle çalışıyoruz. [Malzeme Kütüphanesi](/malzemeler) sayfamızda detayları bulabilirsiniz.",
    keywords: ["malzeme", "metal", "alüminyum", "çelik", "titanyum", "plastik", "pirinç", "bakır", "paslanmaz"],
  },
  {
    question: "Minimum sipariş adedi var mı?",
    answer: "Minimum sipariş adedi 1 (tek parça) olarak belirlenmiştir. Prototipten seri üretime kadar esnek üretim planlaması yapıyoruz.",
    keywords: ["minimum", "adet", "sipariş", "kaç adet", "en az", "miktar"],
  },
  {
    question: "Kalite sertifikalarınız nelerdir?",
    answer: "ISO 9001:2015 ve ISO 14001:2015 yönetim sistemi belgelerimiz bulunmaktadır. Her iş için kontrol planı oluşturulur; ölçüm kaydı teslimat dosyasına eklenir, akredite üçüncü taraf CMM ölçümü talebe bağlı olarak sağlanır.",
    keywords: ["kalite", "sertifika", "iso", "standart", "belge", "rapor"],
  },
  {
    question: "Tolerans değerleriniz nedir?",
    answer: "Standart çalışma aralığımız ±0.01 mm olup ulaşılabilir tolerans; geometri, malzeme ve ölçü zincirine göre teknik incelemede belirlenir. Detaylar için [Tolerans & Hassasiyet](/kabiliyetler/tolerans-hassasiyet) sayfamızı inceleyin.",
    keywords: ["tolerans", "hassasiyet", "doğruluk", "precision", "accuracy"],
  },
  // ── Kargo & Teslimat ──
  // L01: anlaşmalı kargo firması, DHL/FedEx/UPS ilişkisi, sigortalı gönderim ve
  // "düzenli sevkiyat" bölgeleri USER_INPUTS.md'de yetkilendirilmemişti;
  // yanıtlar mekanizmaya (teklifte belirlenen sevkiyat koşulu) indirildi.
  {
    question: "Kargo ile gönderim yapıyor musunuz?",
    answer: "Sevkiyat yöntemi ve ambalaj siparişin koşullarına göre teklifte belirlenir; yurt içi ve yurt dışı gönderim seçenekleri teklif aşamasında birlikte netleştirilir.",
    keywords: ["kargo", "gönderim", "sevkiyat", "gönderi", "paket", "ulaştırma", "dhl", "fedex", "ups", "nakliye"],
  },
  {
    question: "Yurt dışına teslimat yapıyor musunuz?",
    answer: "Yurt dışı teslimat talepleri teklif aşamasında değerlendirilir; teslim şekli (ör. DDP / FCA) ve gerekli ihracat belgeleri siparişin koşullarına göre birlikte belirlenir.",
    keywords: ["yurt dışı", "ihracat", "export", "uluslararası", "avrupa", "amerika", "gümrük"],
  },
  // ── İade ──
  // "Garanti veriyor musunuz?" girdisi kaldırıldı: koşulsuz bir uygunluk
  // garantisi ve ücretsiz yeniden üretim taahhüdü veriyordu; USER_INPUTS.md’de
  // bunu yetkilendiren bir alan yok. Bu kaldırma doğru ve kalıcıdır.
  //
  // Ancak yalnızca yanıtı kaldırmak yetmedi: "garanti veriyor musunuz" sorusu
  // varsayılan yanıta düşmüyor, 0.67 skorla DFM tasarım-desteği yanıtına
  // yanlış yönleniyordu. Sitenin ticari olarak en yüklü sorusuna kendinden
  // emin ve yanlış bir cevap, cevapsızlıktan kötüdür. `garanti`/`güvence`
  // artık burada ANAHTAR KELİME olarak duruyor: anahtar kelime dizisi
  // eşleştirici girdisidir, yayımlanan metin değil — hiçbir bileşen render
  // etmez.
  //
  // 09a-C2: yanıtın kendisi de değişti. "Teknik şartnameye uymayan ürünlerde
  // ÜCRETSİZ İADE/DEĞİŞİM yapılmaktadır. Teslimat sonrası 7 iş günü içinde …"
  // bir garanti taahhüdüydü — Phase 06’da kaldırılan girdinin aynısı, bu kez
  // "garanti" kelimesi kullanılmadan yazılmıştı. USER_INPUTS.md’de iade,
  // değişim veya ayıp bildirimi süresini yetkilendiren bir alan yok; §D
  // kabiliyet değerleri verir, taahhüt değil. Bir ticari POLİTİKA iddiası
  // "teklifle birlikte" diye yumuşatılamaz — okuyucuya bir sayı değil bir
  // politika söyleniyor — bu yüzden iddia kaldırıldı. Yerine, sitenin başka
  // yerlerinde zaten yayımlanan MEKANİZMA geçti: kontrol planı, ölçüm kaydı
  // ve koşulların siparişe göre kararlaştırıldığı gerçeği. Soru duruyor;
  // yalnızca cevap artık verilmemiş bir sözü vermiyor.
  {
    question: "İade veya değişim yapılabiliyor mu?",
    answer: "Uygunluk, kontrol planında tanımlanan koteler ve teslimat dosyasındaki ölçüm kaydı üzerinden değerlendirilir. Bir uygunsuzluk tespit ederseniz ölçüm sonuçlarıyla birlikte sales@mastechnic.com adresine bildirin; nasıl ilerleneceği siparişin koşullarına göre birlikte kararlaştırılır.",
    keywords: [
      "iade",
      "değişim",
      "geri gönderme",
      "uyumsuz",
      "hatalı",
      "kusurlu",
      "return",
      "warranty",
      "sorumluluk",
      "garanti",
      "güvence",
    ],
  },
  // ── Ödeme ──
  // 09a-C2: iki yanıt da ödeme ve KREDİ koşulu yayımlıyordu — "açık hesap
  // (anlaşmalı müşteriler), vadeli ödeme", "%50 ÖN ÖDEME … kalan %50
  // teslimatta", "AÇIK HESAP ve 30–60 GÜN VADE imkânı sunuyoruz". Bunlar
  // teslim süresi değil, sözleşme koşuludur ve USER_INPUTS.md’de hiçbir alan
  // bunları yetkilendirmiyor; §J yalnızca teklif SLA’sını verir. Soruların
  // ikisi de gerçek ve duruyor: eşleştirici bir soruyu cevapsız bıraktığında
  // 0.6 eşiğinin altına düşen bir başka yanıta savrulur, ki bu kaldırılan
  // yanıttan da kötüdür.
  {
    question: "Ödeme yöntemleriniz nelerdir?",
    answer: "Ödeme koşulları siparişe göre teklifte belirlenir; kurumsal fatura ve e-fatura kesiyoruz. Hangi yöntemle ilerleyebileceğimizi teklif aşamasında netleştiriyoruz.",
    keywords: ["ödeme", "havale", "eft", "kredi kartı", "fatura", "e-fatura", "vade", "peşin", "taksit", "banka"],
  },
  {
    question: "Peşin ödeme zorunlu mu?",
    answer: "Yayımlanan sabit bir ödeme koşulumuz yok. Koşullar siparişe göre teklifte belirlenir ve teklif aşamasında birlikte netleştirilir.",
    keywords: ["peşin", "ön ödeme", "avans", "vade", "vadeli", "taksit", "ödeme koşulları"],
  },
  // ── Dosya Formatları ──
  {
    question: "Hangi CAD dosya formatlarını kabul ediyorsunuz?",
    /* 09a-C3: "En çok tercih edilen format STEP’tir." kaldırıldı. Listenin
       kendisi türetiliyordu ama bu cümle bir format adını ELLE yazıyordu —
       §J’ye göre yayımlanan hiçbir format adı elle yazılmaz. Üstelik bir
       TERCİH SIRASI `CAD_ACCEPTED_EXTENSIONS`ta kodlanmış bir bilgi değil,
       yani türetilebilir de değildi; dizideki sıra tesadüftür. Türetilmiş
       liste okuyucuya ne göndereceğini zaten söylüyor.
       Anahtar kelimeler aynen KALIR: onlar eşleştirici girdisidir, ekrana
       basılmaz, ve `step`/`iges` yazan ziyaretçiyi bu doğru cevaba taşırlar. */
    answer: `Teklif akışında doğrudan yükleyebileceğiniz formatlar: ${CAD_EXTENSION_LIST}. Listede olmayan bir format veya ölçülendirilmiş teknik resim için dosyayı sales@mastechnic.com adresine iletebilirsiniz.`,
    keywords: ["dosya", "format", "cad", "step", "iges", "stl", "obj", "3mf", "çizim", "3d", "model"],
  },
  // ── Çalışma Saatleri ──
  // 09a-C2: "Pazartesi – Cuma: 08:00 – 18:00" ile "Acil siparişler için hafta
  // sonu da üretim yapılabilmektedir" kaldırıldı. Phase 07 aynı çalışma saati
  // bloğunu `/iletisim` sayfasından, "hiçbir alan bunları yetkilendirmiyor"
  // gerekçesiyle çıkarmıştı; hafta sonu üretimi ise bir kapasite taahhüdüdür.
  // Bir olguyu bir yüzeyden kaldırıp diğerinde bırakmak, bu fazın düzeltmek
  // için var olduğu hatanın ta kendisi. Yerine yetkili olan tek süre geçti.
  {
    question: "Çalışma saatleriniz nedir?",
    answer: `Teklif ve teknik sorularınız için sales@mastechnic.com adresine her zaman yazabilirsiniz; teklif dönüş süremiz ${QUOTE_RESPONSE_TIME}dür. Telefon ve adres bilgisi [İletişim](/iletisim) sayfamızda.`,
    keywords: ["çalışma", "saat", "mesai", "açık", "kapalı", "hafta sonu", "cumartesi", "pazar", "zaman"],
  },
  // ── Yüzey İşlemleri ──
  {
    question: "Hangi yüzey işlemlerini yapıyorsunuz?",
    answer: "Anodizasyon, mekanik yüzey işlemleri (kumlama, vibrasyonlu yüzey bitirme, parlatma), kimyasal işlemler (pasivasyon, fosfatlama) ile boya ve koruyucu kaplamalar. [Yüzey İşlemleri](/hizmetler/kategori/yuzey-islemleri) sayfamızda detayları bulabilirsiniz.",
    keywords: ["yüzey", "anodizasyon", "kaplama", "boyama", "krom", "nikel", "kumlama", "eloksal", "pasivasyon", "finishing"],
  },
  // ── Seri Üretim ──
  {
    question: "Seri üretim yapıyor musunuz?",
    answer: "Evet, tek parçadan seri üretime kadar çalışıyoruz. Seri üretimde birim maliyet avantajı ve tutarlı kalite sağlıyoruz. [Seri İmalat](/kabiliyetler/seri-imalat) sayfamızı inceleyin.",
    keywords: ["seri", "seri üretim", "toplu", "adet", "büyük sipariş", "volume", "mass production"],
  },
  // ── Teknik Destek ──
  {
    question: "Tasarım desteği veriyor musunuz?",
    answer: "Evet! DFM (Design for Manufacturing) analizi ile tasarımınızı üretime uygun hale getirmenize yardımcı oluyoruz. Maliyet ve süre optimizasyonu için öneriler sunuyoruz.",
    keywords: ["tasarım", "dfm", "design", "destek", "mühendislik", "optimizasyon", "danışmanlık"],
  },
  {
    question: "Teknik çizim yapıyor musunuz?",
    answer: "Evet, 3D modelleme ve 2D teknik çizim hizmeti sunuyoruz. Müşterilerimizin taslak çizimlerinden üretime hazır CAD dosyaları oluşturabiliyoruz.",
    keywords: ["çizim", "teknik çizim", "modelleme", "3d model", "2d", "cad tasarım"],
  },
  // ── Müşteri Paneli ──
  {
    question: "Müşteri paneli nedir?",
    answer: "Müşteri panelimizden siparişlerinizi takip edebilir, tekliflerinizi görüntüleyebilir, kalite raporlarına erişebilir ve destek talebi oluşturabilirsiniz. [Giriş Yap](/giris) sayfasından hesabınıza erişin.",
    keywords: ["müşteri paneli", "panel", "portal", "hesap", "giriş", "login", "sipariş takip", "dashboard"],
  },
  // ── Genel Bilgiler ──
  // 09a-C2: "İstanbul merkezli" yanlıştı. §A `PUBLIC_CITY: İzmir`, footer,
  // JSON-LD, `/iletisim` ve bu dosyanın kendi adres yanıtı (Çiğli/İzmir)
  // hepsi İzmir diyor. Değer artık ledger’dan geliyor.
  {
    question: "MAS Technic nedir?",
    answer: `MAS Technic, ${PUBLIC_CITY} merkezli hassas CNC imalat firmasıdır. Prototipten seri üretime, havacılık-savunma-otomotiv-medikal başta olmak üzere birçok sektöre hizmet vermekteyiz. [Hakkımızda](/hakkimizda) sayfamızda detayları bulabilirsiniz.`,
    keywords: ["mas technic", "kimsiniz", "firma", "şirket", "hakkında", "nedir", "tanıtım"],
  },
  {
    question: "Makine parkurunuz nedir?",
    answer: "3, 4 ve 5 eksen frezeleme, C/Y eksenli ve kayar puntalı tornalama, derin delik işleme ile tel ve dalma erozyon proses ailelerimiz vardır; hangisinin kullanılacağı parçanın geometrisine göre belirlenir. Akredite üçüncü taraf CMM ölçümü talebe bağlıdır. [Makine Parkuru](/kabiliyetler/makine-parkuru) sayfamızı inceleyin.",
    keywords: ["makine", "parkur", "tezgah", "ekipman", "kapasite", "eksen", "freze", "torna"],
  },
];

// ── servicePages FAQ'larından otomatik toplama ──
export function collectServiceFaqs(pages: readonly ServicePageData[] = servicePages): FaqEntry[] {
  const entries: FaqEntry[] = [];
  for (const page of pages) {
    if (!page.faq) continue;
    for (const f of page.faq) {
      // Soru ve cevaptan otomatik keyword çıkar
      const combined = `${f.question} ${f.answer}`.toLowerCase();
      const words = combined
        .replace(/[^\wğüşöçıİĞÜŞÖÇäÄß\u0400-\u04FF]/g, " ")
        .split(/\s+/)
        .filter((w) => w.length > 3);
      const uniqueWords = [...new Set(words)];
      entries.push({
        question: f.question,
        answer: f.answer,
        keywords: uniqueWords,
      });
    }
  }
  return entries;
}

export const allFaqEntries: FaqEntry[] = [
  ...staticEntries,
  ...collectServiceFaqs(),
];

/**
 * Soru kalıbı kelimeleri: hemen her SSS sorusunda geçen, konu taşımayan
 * yardımcı fiiller ve soru edatları.
 *
 * Bunlar skora girdiğinde eşleştirici konuyu değil kalıbı eşliyor:
 * "garanti veriyor musunuz" sorusu `veriyor` + `musunuz` üzerinden
 * "Tasarım desteği veriyor musunuz?" yanıtını 0.67 ile kazanıyordu. İki
 * tarafta da elenirler; hepsi elenirse ham kelimelere geri düşülür, böylece
 * tek başına "nerede" gibi bir girdi sessizleşmez.
 */
const QUESTION_FORM_WORDS = new Set([
  // soru eki
  "musunuz", "misiniz", "mısınız", "müsünüz", "mudur", "mıdır", "midir", "müdür",
  // "…yapıyor musunuz / veriyor musunuz / var mı" kalıbı
  "veriyor", "veriyorsunuz", "yapıyor", "yapıyorsunuz", "var", "yok",
  // L01 — the same pattern words of the English matcher ("do you offer …")
  "you", "your", "does", "can", "the", "what", "which", "how", "are", "have",
  // L3 — the same for German questions ("Haben Sie eine …", "Bieten Sie … an")
  "haben", "sie", "ihr", "ihre", "ihren", "eine", "einen", "ein", "der", "die", "das", "den",
  "ist", "sind", "gibt", "es", "wie", "was", "welche", "welcher", "welches", "kann", "können",
  "bieten", "an", "wir", "ich",
  // L4 — and for Russian ("Есть ли у вас …", "Какие … вы предлагаете")
  "вы", "вас", "ваш", "ваши", "у", "ли", "есть", "какие", "какой", "какая", "как", "что", "можно",
  "мне", "мы", "я", "это", "на", "в", "и", "по", "для", "предлагаете", "делаете",
]);

// ── Basit TF-IDF benzeri skor hesaplama ──
/* L5 — Chinese is written without spaces, so a run of Han characters is cut
   into overlapping two-character pieces ("交货期" → 交货, 货期); a keyword such
   as 交期 or 报价 then matches the way a word does. Text with no Han
   characters takes exactly the path it took before. */
const HAN_RUN = /[\u4e00-\u9fff]+/g;
const QUESTION_FORM_BIGRAMS = new Set(["你们", "贵司", "是否", "可以", "能否", "哪些", "什么", "多少", "怎么", "如何", "有没", "没有", "请问", "我们", "提供"]);
function hanBigrams(text: string): string[] {
  const out: string[] = [];
  for (const [run] of text.matchAll(HAN_RUN)) {
    for (let i = 0; i + 2 <= run.length; i++) out.push(run.slice(i, i + 2));
  }
  return out;
}

function normalize(text: string): string[] {
  const lowered = text.toLowerCase();
  const words = lowered
    .replace(/[^\wğüşöçıİĞÜŞÖÇäÄß\u0400-\u04FF]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2);
  const han = hanBigrams(lowered);
  const all = han.length ? [...words, ...han] : words;
  const topical = all.filter((w) => !QUESTION_FORM_WORDS.has(w) && !QUESTION_FORM_BIGRAMS.has(w));
  return topical.length > 0 ? topical : all;
}

export interface MatchResult {
  entry: FaqEntry;
  score: number;
}

/* Chinese input: a keyword found inside the question is a strong signal (the
   keywords are the words a buyer types: 报价, 交期, 证书); the bigram overlap
   with the stored question ranks entries with the same number of hits. Two-
   character bigrams that straddle words (们接, 受哪) would otherwise drown the
   real ones, so the word-ratio score used for spaced languages does not fit. */
function findHanMatch(userInput: string, entries: readonly FaqEntry[]): MatchResult | null {
  const lowered = userInput.toLowerCase();
  const inputPieces = new Set(normalize(userInput));
  let best: MatchResult | null = null;
  for (const entry of entries) {
    const hits = entry.keywords.filter((k) => k.length >= 2 && lowered.includes(k.toLowerCase())).length;
    const questionPieces = normalize(entry.question);
    const overlap = questionPieces.filter((w) => inputPieces.has(w)).length / Math.max(questionPieces.length, 1);
    const score = hits > 0 ? Math.min(1, 0.6 + 0.15 * (hits - 1) + 0.25 * overlap) : overlap;
    if (score > (best?.score ?? 0)) best = { entry, score };
  }
  return best && best.score >= 0.6 ? best : null;
}

export function findBestFaqMatch(userInput: string, entries: readonly FaqEntry[] = allFaqEntries): MatchResult | null {
  if (/[\u4e00-\u9fff]/.test(userInput)) return findHanMatch(userInput, entries);
  const inputWords = normalize(userInput);
  if (inputWords.length === 0) return null;

  let bestMatch: MatchResult | null = null;

  for (const entry of entries) {
    // Hem keywords hem de soru metninde arama yap
    const questionWords = normalize(entry.question);
    const allTargetWords = [...entry.keywords, ...questionWords];

    let matchCount = 0;
    for (const iw of inputWords) {
      if (allTargetWords.some((tw) => tw.includes(iw) || iw.includes(tw))) {
        matchCount++;
      }
    }

    const score = matchCount / inputWords.length;

    if (score > (bestMatch?.score ?? 0)) {
      bestMatch = { entry, score };
    }
  }

  return bestMatch && bestMatch.score >= 0.6 ? bestMatch : null;
}
