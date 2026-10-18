import { useTranslation } from "react-i18next";

/* ══════════════════════════════════════════════════════════════════════════
   05 SÜREÇ — FOUR SCHEMATIC PANELS (A-A redesign)

   The band's photograph (a milling spindle under coolant) is replaced by the
   four steps drawn as a draughtsman would: the part read (ANALİZ), its
   toolpath planned (TASARIM), the tool in the cut (ÜRETİM), the probe on the
   datum (KALİTE & TESLİMAT). Two reasons, one of each kind:

     grammar  the process is a sequence of drawings, so it is DRAWN in
              reading order — `pathLength="1"` strokes the CSS takes from
              dash-offset 1 to 0, panel after panel (G1 DRAW, landing-aa.css);
     truth    the photograph carried a blurred operator at its left edge, the
              STAFF class `USER_INPUTS.md` §I keeps off the landing, and it
              was 99 KB of the first scroll.

   Every stroke is geometry; nothing here states a measured value. The one
   number-like mark (Ø on the bore) is drafting notation, not a capability.
   Mobile shows the panels already drawn (the rich grammar is ≥768 only).
   ══════════════════════════════════════════════════════════════════════════ */

const STEPS = [
  { key: "analysis", label: "ANALİZ", aria: "Parça çiziminin geometri ve tolerans okuması" },
  { key: "design", label: "TASARIM", aria: "Parça üzerinde planlanan takım yolu" },
  { key: "machining", label: "ÜRETİM", aria: "Kesici takımın parçayı işlemesi" },
  { key: "inspection", label: "KALİTE & TESLİMAT", aria: "Ölçüm probunun datum yüzeyine teması" },
] as const;

function Panel({ step }: { step: (typeof STEPS)[number]["key"] }) {
  switch (step) {
    case "analysis":
      return (
        <>
          <path pathLength={1} d="M20 30H120V92H20Z" />
          <path pathLength={1} d="M20 42H120M20 80H120" />
          <circle pathLength={1} cx="62" cy="61" r="15" />
          <circle pathLength={1} cx="62" cy="61" r="10" />
          <path pathLength={1} className="tl-ps-accent" d="M74 50L104 18H132" />
          <text x="108" y="14">Ø</text>
          <path pathLength={1} className="tl-ps-thin" d="M20 104H120M20 99V109M120 99V109" />
        </>
      );
    case "design":
      return (
        <>
          <path pathLength={1} className="tl-ps-thin" d="M20 30H120V92H20Z" />
          <path pathLength={1} className="tl-ps-accent" d="M26 36H114V46H26V56H114V66H26V76H114V86H26" />
          <path pathLength={1} d="M14 104V18M14 104H136" />
          <path pathLength={1} className="tl-ps-thin" d="M14 18L10 26M14 18L18 26M136 104L128 100M136 104L128 108" />
        </>
      );
    case "machining":
      return (
        <>
          <path pathLength={1} d="M58 10H82V58H58Z" />
          <path pathLength={1} className="tl-ps-thin" d="M58 22L82 30M58 34L82 42M58 46L82 54" />
          <path pathLength={1} d="M20 70H120V104H20Z" />
          <path pathLength={1} className="tl-ps-accent" d="M86 64Q96 52 104 58M88 68Q102 62 108 70" />
          <path pathLength={1} className="tl-ps-thin" d="M70 58V70" />
        </>
      );
    case "inspection":
    default:
      return (
        <>
          <path pathLength={1} d="M20 80H120V104H20Z" />
          <path pathLength={1} d="M70 10V62" />
          <circle pathLength={1} className="tl-ps-accent" cx="70" cy="70" r="7" />
          <path pathLength={1} className="tl-ps-thin" d="M20 112H120" />
          <path pathLength={1} className="tl-ps-thin" d="M100 112V118H112V112" />
          <text x="116" y="119">A</text>
        </>
      );
  }
}

export function ProcessSchematics() {
  const { t } = useTranslation();
  return (
    <div className="tl-ps">
      {STEPS.map((step, index) => (
        <svg key={step.key} className="tl-ps-panel" viewBox="0 0 140 136" role="img" aria-label={t(step.aria)}>
          <g className="tl-ps-draw">
            <Panel step={step.key} />
          </g>
          <text className="tl-ps-label" x="0" y="134" aria-hidden="true">{String(index + 1).padStart(2, "0")} {t(step.label)}</text>
        </svg>
      ))}
    </div>
  );
}
