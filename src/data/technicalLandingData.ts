import {
  CERTIFICATIONS,
  CMM_COVERAGE_SHORT,
  MAX_AXES,
  MINIMUM_TOLERANCE,
  TOLERANCE_NOTE,
  QUOTE_RESPONSE_TIME,
  QUOTE_RESPONSE_TIME_DISPLAY,
  QUALITY_RESOURCES,
  REFERENCE_LOGOS,
} from "@/content/claims";

/* ══════════════════════════════════════════════════════════════════════════
   THE LANDING’S FACTS NOW COME FROM ONE PLACE

   Every figure below that a buyer could act on is imported from
   `src/content/claims.ts`, which carries the `USER_INPUTS.md` field that
   authorises it. Before Phase 06 this file was the ORIGIN of the six numbers
   in the proof strip, and four of the six were not backed by anything.

   The corrections, each traceable to §D:

     TOLERANS         claimed twice the verified capability → MINIMUM_TOLERANCE
     TEKLİF SÜRESİ    promised narrower than the SLA        → QUOTE_RESPONSE_TIME
     CMM RAPORU       claimed universal in-house coverage   → CMM_COVERAGE_SHORT
     MALZEME          a private, unknown count              → removed
     ZAMANINDA TESL.  an inflated, unaudited rate           → removed

   The two freed slots carry things a buyer can check instead of trust: the
   machining configuration, and the one certification that is both verified
   and publishable.

   No icons (2026-10-29): the six tiles read as a numbered register, the way
   every other index on the site does; a stock pictogram beside "±0.01 mm"
   said nothing the figure did not.
   ══════════════════════════════════════════════════════════════════════════ */

/** The axis count every "{{axes}}" key on the landing reads (claims.ts MAX_AXES). */
export const LANDING_AXES = { axes: MAX_AXES } as const;

export const technicalProof = [
  { value: MINIMUM_TOLERANCE, label: "TOLERANS" },
  { value: QUOTE_RESPONSE_TIME_DISPLAY, label: "TEKLİF DÖNÜŞÜ" },
  { value: CMM_COVERAGE_SHORT, label: "AKREDİTE 3. TARAF CMM" },
  /* Until the owner answers question 5 (traceability; K-032, one gate) the
     cell carries the ledger's neutral entry, on two lines on purpose. */
  { value: "TEKLİFLE|BİRLİKTE", label: "TERMİN" },
  /* "5 EKSEN" read as every job being five-axis; the offer is 3, 4 and 5
     (MAX_AXES). */
  { value: "{{axes}} EKSENE KADAR", label: "CNC İŞLEME" },
  { value: CERTIFICATIONS[0].code, label: CERTIFICATIONS[0].name },
] as const;

/**
 * The note under the strip.
 *
 * It used to soften six numbers, four of which were simply not true — which is
 * not what a qualifier is for. Every number above it is verified now, so the
 * note states the one thing that genuinely varies per job: which tolerance a
 * given geometry can actually hold.
 */
export const technicalProofNote = TOLERANCE_NOTE;

/**
 * 02's subline. One string for the visible line and the Organization JSON-LD
 * (SANAT-YONU §6.2 #1, C024): "5 eksene kadar" from `MAX_AXES`, and no
 * "sıkı" — a quality the ledger has no entry for. The meta copy follows in
 * U50 (`index.html`, the owner's file).
 */
export const heroSubline =
  "MAS TECHNIC, {{axes}} eksene kadar CNC teknolojileri ve kalite kontrol süreçleriyle ham geometriden doğrulanmış hassasiyete ulaştırır.";
export const heroSublineText = heroSubline.replace("{{axes}}", String(MAX_AXES));

export const marqueeItems = [
  "CNC FREZELEME",
  "CNC TORNALAMA",
  "MİKRO İŞLEME",
  "YÜZEY İŞLEMLERİ",
  "KALİTE KONTROL",
  "MONTAJ & BİRLEŞTİRME",
] as const;

/**
 * The hero passport is a DRAWING LEGEND, not a part record.
 *
 * It used to read `ÖLÇÜLER / TOLERANS / YÜZEY / MALZEME / RAPOR NO` about one
 * specific part, with a tolerance the company cannot hold and an inspection
 * report number for a report that does not exist — under a caption admitting
 * the part was only illustrative. Nothing about the pictured part is verified,
 * so the panel now explains the drawing’s own vocabulary, which is what the
 * hero is really about (`PRIMARY_CREATIVE_THESIS:
 * MEASUREMENT_IS_THE_INTERACTION_MODEL`). Every value here is printed on the
 * drawing beside it, so the panel cannot be wrong about anything.
 */
/* The hero’s part card reads an EXAMPLE drawing (it is captioned so). Every
   value is drawing vocabulary for that example: the tolerance is the site’s
   verified floor (`src/content/claims.ts` §D ±0.01 mm), and the drawing number
   is explicitly an example code, never a report number (`claims-gate` blocks
   `MT-20xx-nnnn`, the fabricated-record shape). */
export const heroPartFacts = [
  ["ÖLÇÜLER", "120.00 × 72.00 × 68.00 mm"],
  ["TOLERANS", MINIMUM_TOLERANCE],
  ["MALZEME", "17-4 PH Paslanmaz Çelik"],
  ["ÇİZİM NO", "MT-ÖRNEK-01"],
] as const;

/** The process lead's note (`BandLead`, 05): the record each step leaves,
 *  named as the live pages name them — "Kontrol planı" and "Teslim dosyası"
 *  in Hakkımızda's process, "Kurulum onayı" and "İlk parça kaydı" in the
 *  quality page's control table (`servicePages.ts`). Not the steps, which the
 *  band's body reads out. */
export const technicalProcessRecord = "Kontrol planı. Kurulum onayı. İlk parça kaydı. Teslim dosyası.";

/** The process lead (`BandLead` STAIR, 05): the heading in rows, one key with
 *  `|` where each language breaks its own lines — the four steps below, named
 *  as the body names them. Its kicker is the old heading's second half; its
 *  byline is `technicalProcessRecord`. */
export const technicalProcessLead = "Karardan|parçaya: analiz,|tasarım, üretim,|kalite ve|teslimat.";
export const technicalProcessKicker = "Kanıtla ilerleyen üretim";
/** 12's heading, one key, `|` between its rows (each language breaks its own). */
export const technicalFaqLead = "Üretime|geçmeden önce,|kritik dört yanıt.";

export const technicalProcess = [
  { no: "01", title: "ANALİZ", lines: ["DFM Analizi", "Tolerans Çalışması", "Üretilebilirlik"] },
  { no: "02", title: "TASARIM", lines: ["CAD Optimizasyon", "Proses Planlama", "Takım & Fikstür Tasarımı"] },
  { no: "03", title: "ÜRETİM", lines: ["CNC işleme, {{axes}} eksene kadar", "Proses Kontrol", "Ara Kontroller"] },
  { no: "04", title: "KALİTE & TESLİMAT", lines: ["Kontrol Planına Göre Ölçüm", "Ölçüm Kaydı", "Güvenli Paketleme"] },
] as const;

/* ── NEXUS01: a DEMO workflow, not a portal screenshot ──────────────────────

   The band used to show four portal tiles over a "masked" order table —
   `MT-••••-••12`, `Braket`, `Alüminyum`, `ÜRETİMDE`. Masking a row reads as
   "a real order, hidden", and there is no such order behind it. The contract
   (NEXUS01) forbids exactly that claim. So the band is now five demo steps
   that explain what each stage of a job produces — a document or a decision —
   and nothing on it pretends to be an order, a customer, a quantity, a date,
   a turnover or a performance rate. Every view carries `DEMO` and
   `GERÇEK SİPARİŞ DEĞİLDİR`; there is nothing to download.               */

export const NEXUS_DEMO_LABEL = "DEMO";
export const NEXUS_NOT_REAL_LABEL = "GERÇEK SİPARİŞ DEĞİLDİR";

export const nexusDemoSteps = [
  {
    key: "teklif",
    title: "TEKLİF",
    summary: "Teknik resim veya 3B model incelenir; geometri, tolerans ve kapsam netleşince teklif hazırlanır.",
    document: "Teklif ve teknik değerlendirme notu",
    decision: "Kapsam, malzeme ve adet müşteriyle teyit edilir.",
  },
  {
    key: "onay",
    title: "ONAY",
    summary: "Teklif onaylanınca iş, revizyonu belli olan resimle açılır.",
    document: "Sipariş onayı ve geçerli resim revizyonu",
    decision: "Kontrol planındaki kritik koteler birlikte belirlenir.",
  },
  {
    key: "uretim",
    title: "ÜRETİM",
    summary: "Operasyonlar proses planına göre ilerler; işin hangi aşamada olduğu portalda görünür.",
    document: "Operasyon kaydı",
    decision: "Ara kontrolün sonucu, bir sonraki operasyonun koşuludur.",
  },
  {
    key: "olcum",
    title: "ÖLÇÜM",
    summary: "Kontrol planındaki özellikler ölçülür ve ölçüm kaydı işe bağlanır.",
    document: "Ölçüm kaydı",
    decision: "Parti, kontrol planı tamamlanınca sevkiyata serbest bırakılır.",
  },
  {
    key: "sevkiyat",
    title: "SEVKİYAT",
    summary: "Parçalar teslim dosyasıyla birlikte sevk edilir.",
    document: "Teslim dosyası: ölçüm kaydı ve şartnamede istenen belgeler",
    decision: "Teslim bilgisi işin kaydına eklenir.",
  },
] as const;

export const qualityCertificates = CERTIFICATIONS;

/** brand: markanın kendi yazım biçimi (italik/serif). Bilinmiyorsa boş bırakılır. */
export const referenceLogos = REFERENCE_LOGOS;

/** The FAQ lead's note (`BandLead`, 12): three of the register's other
 *  questions (`/sss`) and the register itself — doors, not answers, and
 *  none of the four this band answers. */
export const technicalFaqMore = [
  { label: "Hangi malzemelerle çalışıyorsunuz?", to: "/sss" },
  { label: "Üretilebilirlik (DFM) incelemesi yapıyor musunuz?", to: "/sss" },
  { label: "Yüzey işleme hizmetiniz var mı?", to: "/sss" },
  { label: "Tüm sorular", to: "/sss", more: true },
] as const;

/** The FAQ lead's index (`BandLead` INDEX, 12), on the 3 / 4 / 5 columns:
 *  where the answers are, the four answered below by topic (each opens its
 *  question), and the doors (`technicalFaqMore`). Topics name the questions;
 *  they state nothing. */
export const technicalFaqIndex = {
  protocol: "Dört yanıt bu paftada. Diğer sorular SSS sayfasında.",
  label: "Bu paftadaki yanıtlar",
  topics: ["Dosya formatları", "Tolerans", "Ölçüm ve kalite", "Teslim süresi"],
} as const;

/** The id of the FAQ band's n-th question (1-based): the index's topics open it. */
export const technicalFaqId = (n: number) => `tl-faq-soru-${n}`;

export const technicalFaqs = [
  [
    "Hangi dosya formatlarını destekliyorsunuz?",
    "STEP, STP, STL, OBJ, IGES, IGS ve 3MF dosyalarını teklif akışında doğrudan yükleyebilirsiniz. Listede olmayan bir format veya ölçülendirilmiş teknik resim için dosyayı e-posta ile iletebilirsiniz.",
  ],
  [
    "Minimum tolerans değerleri nedir?",
    technicalProofNote,
  ],
  [
    "Ölçüm ve kalite kontrol süreçleriniz nelerdir?",
    "Her iş için bir kontrol planı oluşturulur; ara kontroller proses sırasında, son kontrol bu plana göre yapılır. Akredite üçüncü taraf CMM ölçümü talebe bağlı olarak sağlanır ve ölçüm kaydı talep edilirse teslimat dosyasına eklenir.",
  ],
  [
    "Teslim süreniz ne kadardır?",
    `Termin; malzeme tedariki, operasyon sayısı ve kapasite planı incelendikten sonra teklifle birlikte paylaşılır. Teklif dönüş süremiz ${QUOTE_RESPONSE_TIME}dür.`,
  ],
] as const;

/**
 * The four documents in §H, served from `public/belgeler/`.
 *
 * They were rendered as `<li>` with no `href` under `KAYNAKLAR HAZIRLANIYOR`,
 * with four invented file sizes, while the real PDFs sat outside the build the
 * whole time. `scripts/claims-gate.mjs` re-measures every size from disk now.
 */
export const technicalResources = QUALITY_RESOURCES;

export const rfqSteps = [
  { no: "01", title: "YÜKLE", line: "Çiziminizi bize iletin" },
  { no: "02", title: "ANALİZ", line: "DFM ve tolerans analizi" },
  { no: "03", title: "TEKLİF", line: "Net teklif ve teslim tarihi" },
  { no: "04", title: "ÜRETİM", line: "Kalite ve teslim süreci başlar" },
] as const;

/**
 * The drawing footer’s four columns.
 *
 * TWO MIS-TARGETED ENTRIES WERE CORRECTED HERE (Phase 03, task 9 / B14).
 * `["Vizyon & Misyon", "/hakkimizda"]` and `["Kariyer", "/iletisim"]` both
 * promised a page the site does not have and silently delivered a different
 * one. There is no vision/mission page and no careers page, and inventing
 * either would be a fabrication, so the two slots now carry destinations that
 * exist and are labelled as what they are: the technical journal and the FAQ.
 * Every remaining target is either a real route or one of the seven real
 * landing anchors in `src/components/navigation/ia.ts`.
 */
export const footerColumns = [
  {
    title: "ŞİRKET",
    links: [
      ["Hakkımızda", "/hakkimizda"],
      ["Teknik Günlük", "/blog"],
      ["Sertifikalar", "#kalite"],
      ["Sık Sorulanlar", "/sss"],
    ],
  },
  {
    title: "YETENEKLER",
    links: [
      ["CNC Frezeleme", "/hizmetler/cnc-frezeleme"],
      ["Malzemeler", "/malzemeler"],
      ["Toleranslar", "/kabiliyetler/tolerans-hassasiyet"],
      ["Yüzey İşlemleri", "/kabiliyetler/yuzey-islemleri-muhendislik"],
    ],
  },
  {
    title: "KALİTE",
    links: [
      ["Kalite Politikamız", "/kabiliyetler/kalite-kontrol"],
      ["Ölçüm Kayıtları", "#kalite"],
      ["İzlenebilirlik", "#kalite"],
      ["Süreçler", "#surec"],
    ],
  },
  {
    title: "İLETİŞİM",
    links: [
      ["İletişim Bilgileri", "/iletisim"],
      ["Talep Gönder", "/teklif-al"],
      ["Konum", "/iletisim"],
    ],
  },
] as const;
