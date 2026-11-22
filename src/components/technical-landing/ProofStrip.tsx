import { BAND_PALETTE } from "./band-palette";
import { LANDING_AXES, technicalProof, technicalProofNote } from "@/data/technicalLandingData";
import { TechnicalSectionFrame } from "./TechnicalSectionFrame";
import { useTranslation } from "react-i18next";

const pad2 = (index: number) => String(index + 1).padStart(2, "0");

/** 03 — six verified facts as a numbered register; no pictograms. */
export function ProofStrip() {
  const { t } = useTranslation();
  return (
    <TechnicalSectionFrame no="03" label="PROOF STRIP" className="tl-proof" ariaLabel={t("Üretim kabiliyeti özeti")} palette={BAND_PALETTE.proof}>
      <div className="tl-proof-grid">
        {technicalProof.map(({ value, label }, index) => (
          <article key={label}>
            <small className="tl-proof-no" aria-hidden="true">{pad2(index)}</small>
            {/* A value may break where its key has "|" (the two-line
                lead-time cell until question 5): a line break, not a span,
                because `.tl-proof article span` is the label's style. */}
            <strong>{t(value, LANDING_AXES).split("|").map((part, line) => (line ? [<br key={line} />, part] : part))}</strong>
            <span>{t(label)}</span>
          </article>
        ))}
      </div>
      <p className="tl-proof-note">{t(technicalProofNote)}</p>
    </TechnicalSectionFrame>
  );
}
