import { useMemo, useRef, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { Link } from "@/i18n/LocaleLink";
import { useTranslation } from "react-i18next";
import { stripLocale } from "@/i18n/locale";
import { upper } from "@/i18n/upper";
import { sheetSetFor, type SheetEntry } from "./sheet-set";

/* ══════════════════════════════════════════════════════════════════════════
   SHEET SET NAVIGATION (iç pafta seti, M01)

   When a detail or category page ends, the reader stays inside the family:
   the previous and the next sheet, each with its plate and up to two values
   its own page publishes, around the sheet being read. The tick strip above
   is the whole family, one tick per sheet, categories taller; it is drawing
   furniture and hidden from assistive tech, because the line above it says
   the same thing in words.

   DOM order is current, previous, next: on a phone the sheet being read
   stays on top; from 768 up the CSS lays them out previous, current, next,
   which is also the Tab order of the two links. ← and → move focus between
   them while focus is inside the set; nothing navigates on its own.
   ══════════════════════════════════════════════════════════════════════════ */

const pad = (value: number) => String(value).padStart(2, "0");

const KIND: Record<string, string> = {
  hizmetler: "HİZMET",
  kabiliyetler: "KABİLİYET",
  endustriyel: "SEKTÖR",
};

export function ShellSheetSet() {
  const location = useLocation();
  const pathname = stripLocale(location.pathname);
  const { t, i18n } = useTranslation();
  const lang = i18n.resolvedLanguage ?? i18n.language;
  const set = useMemo(() => sheetSetFor(pathname), [pathname]);
  const prevRef = useRef<HTMLAnchorElement>(null);
  const nextRef = useRef<HTMLAnchorElement>(null);
  if (!set) return null;

  const prefix = pathname.split("/")[1];
  const kindOf = (entry: SheetEntry) => t(entry.kind === "category" ? "KATEGORİ" : KIND[prefix] ?? "SAYFA");
  const current = set.entries[set.at];
  const prev = set.entries[set.at - 1];
  const next = set.entries[set.at + 1];

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "ArrowLeft" && prevRef.current) { prevRef.current.focus(); event.preventDefault(); }
    if (event.key === "ArrowRight" && nextRef.current) { nextRef.current.focus(); event.preventDefault(); }
  };

  const body = (entry: SheetEntry, direction: ReactNode) => (
    <>
      <span className="shell-set-plate" aria-hidden="true">
        <img
          src={entry.image.src}
          srcSet={entry.image.srcSet}
          sizes="(max-width: 767px) 100vw, 33vw"
          width={entry.image.width}
          height={entry.image.height}
          alt=""
          loading="lazy"
          decoding="async"
          style={{ objectPosition: entry.position }}
        />
      </span>
      <span className="shell-set-text">
        <span className="shell-set-dir">
          {direction} · {t("PAFTA")} {pad(entry.no)}/{pad(set.of)} · {kindOf(entry)}
        </span>
        <span className="shell-set-title">{t(entry.title)}</span>
        {entry.values.length > 0 && (
          <span className="shell-set-values">
            {entry.values.map((value) => <span key={value}>{value}</span>)}
          </span>
        )}
      </span>
    </>
  );

  return (
    <nav
      className="shell-set"
      aria-label={`${t(set.family)} — ${t("pafta seti")}`}
      onKeyDown={onKeyDown}
      style={{ "--n": set.of } as CSSProperties}
    >
      <p className="shell-set-line">
        <span><strong>{t("PAFTA")} {pad(current.no)}/{pad(set.of)}</strong> · {upper(t(set.family), lang)}</span>
        <span aria-hidden="true">← →</span>
      </p>
      <div className="shell-set-ticks" aria-hidden="true">
        {set.entries.map((entry, index) => (
          <i key={entry.path} data-kind={entry.kind} data-at={index === set.at || undefined} />
        ))}
      </div>
      <div className="shell-set-cards">
        <div className="shell-set-card" data-dir="now" aria-current="page">{body(current, t("BU PAFTA"))}</div>
        {prev ? (
          <Link ref={prevRef} className="shell-set-card" data-dir="prev" to={prev.path}>
            {body(prev, <><span aria-hidden="true">←</span> {t("ÖNCEKİ")}</>)}
          </Link>
        ) : (
          <span className="shell-set-end" data-dir="prev">{t("SETİN BAŞI")}</span>
        )}
        {next ? (
          <Link ref={nextRef} className="shell-set-card" data-dir="next" to={next.path}>
            {body(next, <>{t("SONRAKİ")} <span aria-hidden="true">→</span></>)}
          </Link>
        ) : (
          <span className="shell-set-end" data-dir="next">{t("SETİN SONU")}</span>
        )}
      </div>
    </nav>
  );
}
