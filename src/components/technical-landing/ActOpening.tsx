import { useTranslation } from "react-i18next";

/* ══════════════════════════════════════════════════════════════════════════
   ACT OPENING — the oversized moment between two acts (`landing-acts.css`)

   Taller than the viewport, carrying nothing but the act's number and its
   title in maxi type. While it covers the whole screen its ground mixes
   from the act behind it to the act ahead, so no band text is ever read
   over an in-between tone.

   It is decoration with no information of its own (the bands it introduces
   carry their own headings), so it is `aria-hidden` and not a band: no
   sheet number, no `.tl-band`, no entry in the header's sheet register.
   ══════════════════════════════════════════════════════════════════════════ */

type Act = 1 | 2 | 3 | 4;

const ROMAN: Record<Act, string> = { 1: "I", 2: "II", 3: "III", 4: "IV" };

export function ActOpening({ from, to, title, sheets }: {
  from: Act;
  to: Act;
  /** Turkish key; translated here. */
  title: string;
  /** The PAFTA range the act holds, e.g. "05–07". */
  sheets: string;
}) {
  const { t } = useTranslation();
  const label = t(title);
  return (
    <div className="tl-act" data-act-from={from} data-act-to={to} aria-hidden="true">
      <div className="tl-act-rail">
        <div className="tl-act-rail-label">
          <span>{ROMAN[to]}</span>
          <small>{t("PERDE")}</small>
        </div>
      </div>
      <div className="tl-act-stage">
        <p className="tl-act-kicker">
          {t("PERDE")} {ROMAN[to]} / IV · {t("PAFTA")} {sheets}
        </p>
        <p className="tl-act-title">
          <span className="tl-act-from">{label}</span>
          <span className="tl-act-to">{label}</span>
        </p>
      </div>
      <i className="tl-act-mid" />
    </div>
  );
}
