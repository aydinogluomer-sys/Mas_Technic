import { BAND_PALETTE } from "./band-palette";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { Link } from "@/i18n/LocaleLink";
import { useTranslation } from "react-i18next";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { TechnicalSectionFrame } from "./TechnicalSectionFrame";
import { BandLead, LeadExtLines } from "@/components/shell/BandLead";
import { pad2, SECTOR_SELECT_EVENT, sectorCredits, sectors } from "./sectors";

/* ══════════════════════════════════════════════════════════════════════════
   08 — SEKTÖRLER, desktop rich profile: THE INDEX UNDER THE PROBE

   Thirteen sector sheets as an index on the left and one plate on the right.
   The plate is sticky with its bottom edge ON the A-A line, so as the index
   scrolls under the fixed instrument the row crossing the line becomes the
   active sheet: the row inverts, the plate’s numeral rolls, its name and
   photograph change. A CMM table moving under a fixed probe.

   The band is deliberately NOT a fourth peak (LOCK-008): the selection is
   the only motion — no sheet wipes, no sway, no crossfades — and the
   photograph changes with a .22 s fade.

   FOUR WAYS TO SELECT, ONE STATE
     scroll    the rich layer dispatches `mas:sector-select` on this body
               when the row under the line changes;
     pointer   hovering a row previews it;
     keyboard  focusing a row selects it (Tab walks the thirteen real links);
     arrows    the plate’s two buttons step ±1.
   A pointer or keyboard selection LATCHES: scroll selections are ignored
   until the reader has scrolled 48px from where they chose, so the line never
   snatches a sheet out from under the reader’s hand. Focus never scrolls the
   page programmatically; the browser’s own focus scroll is enough.

   Mobile and tablet never render this file; they keep the native snap track
   (`FinalSections.tsx`). One DOM per profile, never two hidden by CSS.
   ══════════════════════════════════════════════════════════════════════════ */

type Source = "scroll" | "pointer" | "keyboard";
const LATCH_PX = 48;
const DIGITS = "0123456789".split("");
/* The plate photograph is three master columns, square, at most 400px
   tall: ~340 CSS px at 1440, ~400 at 1600+. */
const PLATE_SIZES = "min(calc((min(100vw, 1600px) - 66px) / 4), 400px)";

function DigitColumn({ digit }: { digit: number }) {
  return (
    <i style={{ "--d": digit } as CSSProperties}>
      {DIGITS.map((value) => <b key={value}>{value}</b>)}
    </i>
  );
}

export function SectorIndex() {
  const { t } = useTranslation();
  const bodyRef = useRef<HTMLDivElement>(null);
  const latch = useRef<number | null>(null);
  const [active, setActive] = useState(0);
  const [announced, setAnnounced] = useState(0);

  const select = useCallback((index: number, source: Source) => {
    const next = Math.max(0, Math.min(sectors.length - 1, index));
    if (source === "scroll") {
      if (latch.current !== null) {
        if (Math.abs(window.scrollY - latch.current) < LATCH_PX) return;
        latch.current = null;
      }
    } else {
      latch.current = window.scrollY;
    }
    setActive(next);
  }, []);

  useEffect(() => {
    const body = bodyRef.current;
    if (!body) return;
    const onSelect = (event: Event) => {
      const { index } = (event as CustomEvent<{ index: number }>).detail;
      select(index, "scroll");
    };
    body.addEventListener(SECTOR_SELECT_EVENT, onSelect);
    return () => body.removeEventListener(SECTOR_SELECT_EVENT, onSelect);
  }, [select]);

  /* The live region speaks only once the selection has rested: a scroll
     through eight rows is one announcement, not eight. */
  useEffect(() => {
    const timer = window.setTimeout(() => setAnnounced(active), 500);
    return () => window.clearTimeout(timer);
  }, [active]);

  /* The next two sheets and the previous one are fetched ahead, so a row
     arriving at the line never waits on the network. */
  useEffect(() => {
    for (const index of [active + 1, active + 2, active - 1]) {
      const image = sectors[index]?.image;
      if (!image) continue;
      const preload = new Image();
      preload.decoding = "async";
      preload.sizes = PLATE_SIZES;
      preload.srcset = image.srcSet;
      preload.src = image.src;
    }
  }, [active]);

  const current = sectors[active];
  const name = t(current.title);

  return (
    <TechnicalSectionFrame no="08" id="sektorler" label="SEKTÖRLER" className="tl-sectors tl-sectors--index" labelledBy="tl-sectors-title" palette={BAND_PALETTE.sectors}>
      {/* The heading is the band’s lead; the head block below names the index. */}
      <BandLead
        id="tl-sectors-title"
        poster="sectors"
        ramp="2-3"
        first="Çalıştığımız sektörler,"
        second="pafta pafta."
        families={{ label: "Sektör aileleri", links: sectorCredits }}
      />
      <div className="tl-sectors-body tl-sx" ref={bodyRef} data-active={active}>
        <LeadExtLines />
        <div className="tl-sx-index">
          <div className="tl-sx-head">
            <p className="tl-sx-legend">{t("SEKTÖR İNDEKSİ")} · {sectors.length} {t("PAFTA")}</p>
          </div>
          <ol className="tl-sx-list" id="tl-sx-list">
            {sectors.map((sector, index) => (
              <li key={sector.href}>
                <Link
                  to={sector.href}
                  className="tl-sx-row"
                  data-index={index}
                  aria-current={index === active ? "true" : undefined}
                  onPointerEnter={() => select(index, "pointer")}
                  onFocus={() => select(index, "keyboard")}
                >
                  <span>{pad2(index + 1)}</span>
                  <b>{t(sector.title)}</b>
                  <i aria-hidden="true">→</i>
                </Link>
              </li>
            ))}
          </ol>
        </div>

        <div className="tl-sx-plate">
          <p className="tl-sx-dro" aria-hidden="true">
            <DigitColumn digit={Math.floor((active + 1) / 10)} />
            <DigitColumn digit={(active + 1) % 10} />
          </p>
          <h3 className="tl-sx-name">{name}</h3>
          <p className="tl-sx-meta">{t("ENDÜSTRİYEL")} · {t("PAFTA")} 08/14 · {t("SEKTÖR")} {pad2(active + 1)}/{pad2(sectors.length)}</p>
          <Link className="tl-sx-cta" to={current.href} aria-label={`${name} — ${t("SEKTÖR SAYFASI")}`}>
            {t("SEKTÖR SAYFASI")} <span aria-hidden="true">→</span>
          </Link>
          <figure className="tl-sx-photo">
            {current.image && (
              <img
                key={current.href}
                src={current.image.src}
                srcSet={current.image.srcSet}
                sizes={PLATE_SIZES}
                alt=""
                width={current.image.width}
                height={current.image.height}
                decoding="async"
              />
            )}
          </figure>
          <div className="tl-sx-controls">
            <p aria-live="polite"><span>{pad2(announced + 1)}</span> / {pad2(sectors.length)} {t("SEKTÖR")}</p>
            <div>
              <button
                type="button"
                aria-controls="tl-sx-list"
                aria-disabled={active === 0}
                aria-label={t("Önceki sektör")}
                onClick={() => { if (active > 0) select(active - 1, "pointer"); }}
              >
                <ArrowLeft aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-controls="tl-sx-list"
                aria-disabled={active === sectors.length - 1}
                aria-label={t("Sonraki sektör")}
                onClick={() => { if (active < sectors.length - 1) select(active + 1, "pointer"); }}
              >
                <ArrowRight aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </TechnicalSectionFrame>
  );
}
