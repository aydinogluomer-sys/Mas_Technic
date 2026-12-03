import { useId, useState } from "react";
import { ShellSpecTable } from "./ShellComposition";

/* ══════════════════════════════════════════════════════════════════════════
   TOLERANCE BAND (iç pafta seti, M05)

   The ISO 2768 table the page publishes, made into an instrument: pick the
   nominal size range and the class, and the ± band is drawn to scale with
   the page’s own standard working range (`MINIMUM_TOLERANCE`) beside it on
   the same scale, their ratio read out. The table below marks the cell the
   instrument is showing; the table stays the full, accessible record.

   Every number comes from the table or the claim; the module computes only
   the band width (2 × T) and the ratio (T / standard).
   ══════════════════════════════════════════════════════════════════════════ */

type Table = { title: string; description?: string; headers: string[]; rows: string[][] };

const parse = (value: string) => {
  const number = Number(value.replace("±", "").replace(",", ".").trim());
  return Number.isFinite(number) && number > 0 ? number : null;
};

const format = (value: number) => String(Number(value.toFixed(3)));

/* Drawing units. The band always spans about the same width; the ticks say
   what that width is. */
const CX = 400;
const HALF = 300;

function Drawing({ tolerance, standard, label }: { tolerance: number | null; standard: number; label: string }) {
  const hatch = useId().replace(/:/g, "");
  const scale = HALF / ((tolerance ?? standard * 10) * 1.15);
  const step = tolerance === null ? standard * 2 : tolerance <= 0.1 ? 0.025 : tolerance <= 0.3 ? 0.1 : tolerance <= 1 ? 0.25 : 0.5;
  const ticks: number[] = [];
  for (let value = -Math.floor(HALF / scale / step) * step; value <= HALF / scale + 1e-9; value += step) ticks.push(Number(value.toFixed(4)));
  const refWidth = Math.max(1.5, 2 * standard * scale);
  const bandHalf = tolerance === null ? 0 : tolerance * scale;
  return (
    <svg className="shell-tol-drawing" viewBox="40 0 720 164" aria-hidden="true" focusable="false">
      <defs>
        <pattern id={hatch} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <path className="shell-tol-hatch" d="M0 0V7" />
        </pattern>
      </defs>
      <path className="shell-tol-axis" d={`M${CX - HALF - 20} 110H${CX + HALF + 20}`} />
      {ticks.map((value, index) => (
        <g key={value}>
          <path className="shell-tol-tick" d={`M${CX + value * scale} 106V114`} />
          {index % 2 === 0 && (
            <text className="shell-tol-tick-text" x={CX + value * scale} y={130} textAnchor="middle">
              {value > 0 ? `+${format(value)}` : format(value)}
            </text>
          )}
        </g>
      ))}
      {tolerance !== null ? (
        <>
          <rect className="shell-tol-band" x={CX - bandHalf} y={40} width={bandHalf * 2} height={56} style={{ fill: `url(#${hatch})` }} />
          <text className="shell-tol-label" x={CX - bandHalf} y={32}>{label}</text>
        </>
      ) : (
        <text className="shell-tol-note" x={CX} y={70} textAnchor="middle">Bu aralıkta bu sınıf tanımlı değil</text>
      )}
      <rect className="shell-tol-ref" x={CX - refWidth / 2} y={76} width={refWidth} height={20} />
      {/* The standard’s key sits under the axis, inside the drawing at every width. */}
      <rect className="shell-tol-ref" x={CX - 92} y={146} width={8} height={8} />
      <text className="shell-tol-note" x={CX - 78} y={154}>{`= ±${format(standard)} mm standart`}</text>
      <path className="shell-tol-nominal" d={`M${CX} 22V104`} />
      <text className="shell-tol-note" x={CX} y={16} textAnchor="middle">NOMİNAL</text>
    </svg>
  );
}

export function ShellToleranceBand({ table, standard }: { table: Table; standard: string }) {
  const ranges = table.headers.slice(1);
  const classes = table.rows.map((row) => row[0]);
  const [range, setRange] = useState(Math.min(3, ranges.length - 1));
  const [klass, setKlass] = useState(Math.min(1, classes.length - 1));
  const reference = parse(standard.replace("mm", "")) ?? 0.01;
  const raw = table.rows[klass]?.[range + 1] ?? "—";
  const tolerance = parse(raw);
  const classCode = classes[klass]?.trim().charAt(0) ?? "";
  const id = useId();

  return (
    <div className="shell-tol">
      <div className="shell-tol-controls">
        <span className="shell-tol-control-label" id={`${id}-range`}>ÖLÇÜ ARALIĞI</span>
        <div className="shell-tol-seg" role="group" aria-labelledby={`${id}-range`}>
          {ranges.map((label, index) => (
            <button key={label} type="button" className="shell-tol-pick" aria-pressed={index === range} onClick={() => setRange(index)}>
              {label}
            </button>
          ))}
        </div>
        <span className="shell-tol-control-label" id={`${id}-class`}>SINIF</span>
        <div className="shell-tol-seg" role="group" aria-labelledby={`${id}-class`}>
          {classes.map((label, index) => (
            <button key={label} type="button" className="shell-tol-pick" aria-pressed={index === klass} onClick={() => setKlass(index)}>
              {label}
            </button>
          ))}
        </div>
      </div>
      <dl className="shell-tol-read" aria-live="polite">
        <div><dt>Genel tolerans</dt><dd>{tolerance === null ? "—" : `${raw} mm`}</dd></div>
        <div><dt>Bant genişliği</dt><dd>{tolerance === null ? "—" : `${format(tolerance * 2)} mm`}</dd></div>
        <div><dt>{`${standard} standarda oranı`}</dt><dd>{tolerance === null ? "—" : `×${Math.round(tolerance / reference)}`}</dd></div>
      </dl>
      <Drawing tolerance={tolerance} standard={reference} label={`${raw} mm · ISO 2768-${classCode}`} />
      <ShellSpecTable
        caption={table.title}
        note={table.description}
        headers={table.headers}
        rows={table.rows}
        marked={[klass, range + 1]}
        rowKey={(row) => String(row[0])}
      />
    </div>
  );
}
