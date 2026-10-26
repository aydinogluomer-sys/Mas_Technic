import { useMemo, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { materialCategories, type Material } from "@/data/materialsData";

/* ══════════════════════════════════════════════════════════════════════════
   MATERIAL MAP (iç pafta seti, M09) — in place of the pinned morph stage

   Every material on the page's record placed on one chart: across, the
   maximum service temperature; up, the tensile strength; the mark's size is
   machinability, its shape the material class. The family chosen above
   (the page's own family control) brings its members forward and sets the
   rest back. A mark under the pointer, or pinned with a click, reads out
   beside the chart with a link to its family's page.

   The chart is a picture of the register below it: the register is the
   keyboard and screen-reader path to the same records, so the chart is
   `aria-hidden` and its read-out repeats nothing the register lacks. The map
   prints no count of materials — the page publishes none (`Malzemeler.tsx`,
   point 3).
   ══════════════════════════════════════════════════════════════════════════ */

const W = 900;
const H = 440;
const PAD = { left: 64, right: 20, top: 24, bottom: 48 };
const X_MAX = 1000;
const Y_MAX = 1500;
const x = (value: number) => PAD.left + (Math.min(value, X_MAX) / X_MAX) * (W - PAD.left - PAD.right);
const y = (value: number) => H - PAD.bottom - (Math.min(value, Y_MAX) / Y_MAX) * (H - PAD.top - PAD.bottom);

const CLASS_LABEL: Record<Material["category"], string> = { metal: "Metal", plastic: "Plastik", composite: "Kompozit" };

function Mark({ material, dim, picked }: { material: Material; dim: boolean; picked: boolean }) {
  const r = 3 + material.machinability * 1.6;
  const cx = x(material.maxTemperature);
  const cy = y(material.tensileStrength);
  const common = { "data-id": material.id, "data-dim": dim || undefined, "data-picked": picked || undefined };
  if (material.category === "plastic") {
    return <rect className="shell-map-mark" data-class="plastic" {...common} x={cx - r} y={cy - r} width={r * 2} height={r * 2} />;
  }
  if (material.category === "composite") {
    return <path className="shell-map-mark" data-class="composite" {...common} d={`M${cx} ${cy - r * 1.1}L${cx + r * 1.1} ${cy + r * 0.8}H${cx - r * 1.1}Z`} />;
  }
  return <circle className="shell-map-mark" data-class="metal" {...common} cx={cx} cy={cy} r={r} />;
}

export function MaterialMap({ materials, activeKey }: { materials: Material[]; activeKey: string | null }) {
  const [hover, setHover] = useState<string | null>(null);
  const [pinned, setPinned] = useState<string | null>(null);
  const shown = materials.find((item) => item.id === (hover ?? pinned)) ?? null;
  const family = shown ? materialCategories.find((item) => item.subcategoryKey === shown.subcategory) : undefined;
  /* Marks in the chosen family are drawn last, so they sit on top. */
  const ordered = useMemo(
    () => [...materials].sort((a, b) => Number(a.subcategory === activeKey) - Number(b.subcategory === activeKey)),
    [materials, activeKey],
  );
  const markOf = (target: EventTarget) => (target as Element).closest?.("[data-id]")?.getAttribute("data-id") ?? null;

  return (
    <figure className="shell-map">
      <div className="shell-map-frame">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          aria-hidden="true"
          focusable="false"
          onMouseOver={(event) => setHover(markOf(event.target))}
          onMouseLeave={() => setHover(null)}
          onClick={(event) => {
            const id = markOf(event.target);
            setPinned((current) => (id && current !== id ? id : null));
          }}
        >
          {[0, 200, 400, 600, 800, 1000].map((value) => (
            <g key={`x${value}`}>
              <path className="shell-map-grid" d={`M${x(value)} ${PAD.top}V${H - PAD.bottom}`} />
              <text className="shell-map-tick" x={x(value)} y={H - PAD.bottom + 16} textAnchor="middle">{value}</text>
            </g>
          ))}
          {[0, 300, 600, 900, 1200, 1500].map((value) => (
            <g key={`y${value}`}>
              <path className="shell-map-grid" d={`M${PAD.left} ${y(value)}H${W - PAD.right}`} />
              <text className="shell-map-tick" x={PAD.left - 8} y={y(value) + 3} textAnchor="end">{value}</text>
            </g>
          ))}
          <path className="shell-map-axis" pathLength={1} d={`M${PAD.left} ${PAD.top}V${H - PAD.bottom}H${W - PAD.right}`} />
          <text className="shell-map-axis-label" x={W - PAD.right} y={H - 10} textAnchor="end">AZAMİ KULLANIM SICAKLIĞI (°C) →</text>
          <text className="shell-map-axis-label" x={PAD.left} y={PAD.top - 8}>↑ ÇEKME DAYANIMI (MPa)</text>
          <g className="shell-map-marks">
            {ordered.map((material, index) => (
              <g key={material.id} style={{ "--i": index } as CSSProperties}>
                <Mark material={material} dim={activeKey !== null && material.subcategory !== activeKey} picked={material.id === (hover ?? pinned)} />
              </g>
            ))}
          </g>
        </svg>
      </div>
      <figcaption className="shell-map-side">
        <ul className="shell-map-legend" aria-hidden="true">
          <li data-class="metal">Metal</li>
          <li data-class="plastic">Plastik</li>
          <li data-class="composite">Kompozit</li>
          <li>İşaret boyu: işlenebilirlik 1–5</li>
        </ul>
        <div className="shell-map-read" aria-hidden="true">
          {shown ? (
            <>
              <p className="shell-map-read-name">{shown.name}</p>
              <dl>
                <div><dt>Sınıf</dt><dd>{CLASS_LABEL[shown.category]}{family ? ` · ${family.name}` : ""}</dd></div>
                <div><dt>Çekme</dt><dd>{shown.tensileStrength} MPa</dd></div>
                <div><dt>Azami sıcaklık</dt><dd>{shown.maxTemperature} °C</dd></div>
                <div><dt>Yoğunluk</dt><dd>{shown.density} g/cm³</dd></div>
                <div><dt>İşlenebilirlik</dt><dd>{shown.machinability}/5</dd></div>
              </dl>
            </>
          ) : (
            <p className="shell-map-read-empty">Bir işaretin üzerine gelin ya da tıklayın; değerleri burada okunur. Aynı kayıt aşağıda tablo olarak da var.</p>
          )}
        </div>
        {family && (
          <Link className="shell-map-family" to={`/malzemeler/${family.slug}`}>{family.name} teknik sayfası</Link>
        )}
      </figcaption>
    </figure>
  );
}
