import { BAND_PALETTE } from "./band-palette";
import { Link } from "@/i18n/LocaleLink";
import heroPart from "@/assets/technical-landing/hero-manifold-v1.webp";
import heroPart480 from "@/assets/technical-landing/hero-manifold-v1-480.webp";
import heroPart800 from "@/assets/technical-landing/hero-manifold-v1-800.webp";
import heroPart1200 from "@/assets/technical-landing/hero-manifold-v1-1200.webp";
import heroPartAvif from "@/assets/technical-landing/hero-manifold-v1.avif";
import heroPartAvif480 from "@/assets/technical-landing/hero-manifold-v1-480.avif";
import heroPartAvif800 from "@/assets/technical-landing/hero-manifold-v1-800.avif";
import heroPartAvif1200 from "@/assets/technical-landing/hero-manifold-v1-1200.avif";
import { HERO_IMAGE_SIZES, heroSrcSet } from "./hero-image";
import { heroPartFacts, heroSubline, LANDING_AXES } from "@/data/technicalLandingData";
import { useTranslation } from "react-i18next";
import { TechnicalSectionFrame } from "./TechnicalSectionFrame";
import { PartDrawing } from "./PartDrawing";
import { useHeroPaintedSignal } from "./useHeroPaintedSignal";

/**
 * Hero ölçümlendirmesi referanstaki teknik resim dilini izler:
 * her etiket parçaya bir kılavuz çizgiyle BAĞLIDIR ve çizgi ucu ya dolu
 * ok (ölçü/datum) ya da nokta (yüzey) ile biter. Kutular ve SVG aynı
 * koordinat uzayını paylaşır — kutu yüzdesi = viewBox koordinatı / 10,
 * böylece çizgiler her ekran genişliğinde etiketlere değmeye devam eder.
 */
const VIEW_W = 1000;
const VIEW_H = 563;

export function TechnicalHero() {
  const { t } = useTranslation();
  useHeroPaintedSignal();
  return (
    <TechnicalSectionFrame no="02" label="HERO" className="tl-hero" labelledBy="tl-hero-title" palette={BAND_PALETTE.hero}>
      {/* A-A — THE STAGE. One subgrid over master columns 1–12 that carries
          the three hero blocks. In the desktop rich profile
          (≥1181 × ≥720, motion allowed) the BAND is 200svh and this stage is
          sticky under the header: the section line descends through the
          part, the part becomes its drawing and the drawing docks into the
          passport (`landing-aa.css`, driven by `rich/landingRich.ts`).
          Everywhere else the stage is in flow and the hero is the hero it
          always was. The geometry is CSS media queries only, never a class
          set after mount, so the first paint is already the final layout. */}
      <div className="tl-hero-stage">
      <div className="tl-hero-copy">
        <h1 id="tl-hero-title" data-testid="technical-hero-title">{t("HAM GEOMETRİDEN")}<br />{t("DOĞRULANMIŞ")}<br />{t("HASSASİYETE")}</h1>
        <p>{t(heroSubline, LANDING_AXES)}</p>
        <Link to="/teklif-al" data-testid="technical-hero-cta">
          {t("TEKLİF AL")}
          <svg viewBox="0 0 40 12" aria-hidden="true"><path d="M0 6h37M31 1l6 5-6 5" /></svg>
        </Link>
      </div>

      <div className="tl-part-stage" aria-label={t("MT-ÖRNEK-01 örnek parça çizimi")}>
        {/* The holder carries the frame AND the section layer above it. The
            frame clips its photograph; the section layer must not be clipped
            by it, because it leaves the frame when it docks into the
            passport. */}
        <div className="tl-part-holder">
        {/* Çerçeve görselin en-boy oranını birebir taşır: parça kırpılmaz ve
            ölçü etiketleri her ekran genişliğinde parçanın üstünde kalır. */}
        <div className="tl-part-frame">
          <picture className="tl-part-picture">
            <source
              type="image/avif"
              srcSet={heroSrcSet({ 480: heroPartAvif480, 800: heroPartAvif800, 1200: heroPartAvif1200, 1672: heroPartAvif })}
              sizes={HERO_IMAGE_SIZES}
            />
            <img
              src={heroPart}
              srcSet={heroSrcSet({ 480: heroPart480, 800: heroPart800, 1200: heroPart1200, 1672: heroPart })}
              sizes={HERO_IMAGE_SIZES}
              alt={t("MT-ÖRNEK-01 örnek parçasının ön ve yan görünüşü")}
              width="1672"
              height="941"
              {...{ fetchpriority: "high" }}
            />
          </picture>
          {/* Revision 4: every picture leads somewhere — the sample part
              opens the capability profiles, where parts like it are read. */}
          <Link className="tl-image-link" to="/kabiliyet-profilleri" aria-label={t("Kabiliyet Profilleri")} />

          {/* Fotoğrafın siyahı rgb(1,1,2), bandın zemini rgb(7,11,13) — arada
              ton farkı olduğu için görsel bir dikdörtgen gibi duruyordu.
              `lighten` her kanalı bant siyahına yükseltir, parçanın parlak
              yüzeylerine hiç dokunmaz: dikiş kaybolur. */}
          <div className="tl-part-blend" aria-hidden="true" />

          {/* Referansta parça benekli bir granit ölçüm plakasının üzerinde
              duruyor. Fotoğrafta o doku yok; plakayı burada üretiyoruz. */}
          <div className="tl-part-ground" aria-hidden="true" />

          <svg className="tl-dimension-lines" viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} aria-hidden="true">
            <defs>
              {/* markerUnits=userSpaceOnUse: uç boyutu çizgi kalınlığından
                  bağımsız kalsın, non-scaling-stroke ile bozulmasın. */}
              {/* Teknik resim oku: uzunluk/genişlik ~3:1 ve hafif içbükey
                  yanaklar. refX uçta olduğu için ok, yolun bittiği noktaya —
                  yani uzatma çizgisine — değer; referansta arada boşluk yok. */}
              <marker id="tl-arrow" viewBox="0 0 18 7" refX="18" refY="3.5" markerWidth="18" markerHeight="7" markerUnits="userSpaceOnUse" orient="auto-start-reverse">
                <path d="M0 0.2 18 3.5 0 6.8 3.6 3.5Z" />
              </marker>
              <marker id="tl-dot" viewBox="0 0 8 8" refX="4" refY="4" markerWidth="7" markerHeight="7" markerUnits="userSpaceOnUse" orient="auto">
                <circle cx="4" cy="4" r="2.7" />
              </marker>
            </defs>

            {/* Koordinatlar fotoğraftaki parçanın ölçülmüş siluetine bağlı:
                üst yüzey y≈124, alt oturma y≈496, sol kenar x≈465,
                sağ kenar x≈810, yükseltilmiş göbek x≈655. */}
            {/* Her kılavuz çizgisi ÖLÇTÜĞÜ etiketle aynı `tl-dim--*` adını
                taşır. Ad, `technical-landing.css` içindeki bağıntı kuralının
                dayanağı: bir ölçüye gelindiğinde o ölçünün çizgisi, kutusu ve
                pasaporttaki karşılığı birlikte aydınlanır, geri kalanı geri
                çekilir. Çizim okumanın kendisi budur — hangi sayı hangi
                yüzeyi anlatıyor. */}
            <g className="tl-dim-line">
              {/* Ø 28 — kutu altından iner, üst yüzeyde ok ile biter */}
              <path className="tl-dim--bore" d="M580 82V120" markerEnd="url(#tl-arrow)" />

              {/* Ø 0.01 — tolerans çerçevesinden çıkıp delik yüzeyine iner */}
              <path className="tl-dim--tol" d="M786 82L742 146" markerEnd="url(#tl-arrow)" />

              {/* 72 — gerçek ölçü çizgisi: uzatma çizgileri + çift ok */}
              <path className="tl-ext tl-dim--height" d="M285 124H480M285 496H500" />
              <path className="tl-dim--height" d="M325 130V490" markerStart="url(#tl-arrow)" markerEnd="url(#tl-arrow)" />

              {/* ⊥ 0.01 A — kutudan dirsekle parçanın alt oturma yüzeyine.
                  Yol, 72 ölçü çizgisinin alt okunun altından geçer. */}
              <path className="tl-dim--perp" d="M243 516H330L486 498" markerEnd="url(#tl-dot)" />


              {/* A datumu — kutudan yukarı, datum yüzeyinde ok ile biter */}
              <path className="tl-dim--datum" d="M571 495V466" markerEnd="url(#tl-arrow)" />
            </g>
          </svg>

          {/* `data-dim` yalnızca bağıntının anahtarıdır; hiçbir içeriği
              gizlemez ve yeni bir sekme durağı açmaz. Bağıntı, zaten görünen
              bilgileri BİRBİRİNE bağlayan bir zenginleştirmedir — işaretçisi
              olmayan kullanıcı hiçbir şey kaybetmez. */}
          {/* Every printed tolerance is the verified floor from
              `src/content/claims.ts` (§D ±0.01 mm). The hero used to carry
              ±0.005 in three places — twice the capability MAS TECHNIC has —
              and a surface-finish value that `USER_INPUTS.md` never supplies
              at all; that value and its leader are gone (art direction, U03,
              SANAT-YONU §6.2 #4). Values carry no trailing zeros: a third
              decimal reads as a micrometre claim (the drawing-value class). */}
          <span className="tl-measure tl-measure-top" data-dim="bore">Ø 28 ±0.01</span>
          <span className="tl-measure tl-measure-left" data-dim="height"><b>72</b><b>±0.01</b></span>

          {/* Tolerans çerçeveleri: referansta hücrelere bölünmüş kutular */}
          {/* U+2300 ⌀ IBM Plex Mono’da yok ve minik bir yedeğe düşüyordu;
              U+00D8 Ø hem grotesk hem yedek yüzlerde tam cap yüksekliğinde. */}
          <span className="tl-fcf tl-fcf-top" data-dim="tol" aria-hidden="true"><i>Ø</i><b>0.01</b></span>
          <span className="tl-fcf tl-fcf-bottom" data-dim="perp" aria-hidden="true"><i>⊥</i><b>0.01</b><b>A</b></span>
          <span className="tl-datum" data-dim="datum" aria-hidden="true">A</span>
        </div>
        {/* A-A SECTION LAYER — paint only (aria-hidden, no pointer events).
            `--cut` 0 → 1 moves the section line from the top of the part to
            its datum face; everything above the line is the drawing, the
            hatched strip rides on the line. `--dock` 0 → 1 then carries the
            drawing into the passport slot. Both are transforms of fixed-size
            boxes: nothing here changes layout. The same section stays behind
            where the part stood, drawn in as the moving copy leaves. */}
        <div className="tl-cut-rest" aria-hidden="true">
          <PartDrawing prefix="tl-cd" />
        </div>
        <div className="tl-cut" aria-hidden="true">
          <div className="tl-cut-reveal">
            <div className="tl-cut-drawing">
              <PartDrawing prefix="tl-cd" />
            </div>
          </div>
          <div className="tl-cut-edge">
            <i className="tl-cut-hatch" />
            <span className="tl-cut-label">A-A</span>
          </div>
        </div>
        </div>
      </div>

      {/* PART CARD — after the reference sheet: a title-block card that reads
          the example part on the left (dimensions, tolerance, surface,
          material, drawing number) above its own orthographic drawing. It is
          captioned as an example, so no value in it reads as a record. The
          four `tl-pp-*` groups are the hover-correlation keys the motion
          grammar pins (e2e/landing/motion-grammar.spec.ts). */}
      <aside className="tl-part-passport" aria-label={t("Örnek parça bilgisi")}>
        <p className="tl-pp-eyebrow">{t("ÖRNEK PARÇA — ÇİZİM OKUMASI")}</p>
        <h2>{t("PARÇA BİLGİSİ")}</h2>
        <dl>{heroPartFacts.map(([term, value]) => <div key={term}><dt>{t(term)}</dt><dd>{t(value)}</dd></div>)}</dl>
        <PartDrawing prefix="tl-pp" className="tl-pp-drawing" />
        <p>{t("ÖN · YAN GÖRÜNÜŞ · ÖLÇEKSİZ")}</p>
      </aside>

      {/* THE TITLE BLOCK — under the A-A line, the strip a drawing sheet
          keeps at its foot. Desktop rich profile only (`display:none`
          elsewhere). It repeats the passport’s example framing, so it is
          `aria-hidden`: a screen reader already has every value once. The
          depth cell is the section DRO, written by the rich layer; its
          resting text is the uncut part. */}
      <div className="tl-hero-titleblock" aria-hidden="true">
        <p><span>{t("ÇİZİM NO")}</span><b>{t("MT-ÖRNEK-01")}</b></p>
        <p><span>{t("KESİT")}</span><b>A-A</b></p>
        <p><span>{t("DERİNLİK · Z")}</span><b className="tl-hero-dro">72</b></p>
        <p><span>{t("MALZEME")}</span><b>{t("17-4 PH Paslanmaz Çelik")}</b></p>
        <p className="tl-hero-cue"><span>{t("KAYDIRIN")}</span><b>{t("KESİT İNER")} ↓</b></p>
      </div>
      </div>
    </TechnicalSectionFrame>
  );
}
