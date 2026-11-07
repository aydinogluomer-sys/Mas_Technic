import { BAND_PALETTE } from "./band-palette";
import { technicalProof, technicalProofNote } from "@/data/technicalLandingData";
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
            <strong>{t(value)}</strong>
            <span>{t(label)}</span>
          </article>
        ))}
      </div>
      <p className="tl-proof-note">{t(technicalProofNote)}</p>
    </TechnicalSectionFrame>
  );
}
