import { useId, useMemo, useState, type ReactNode } from "react";
import { ShellAction } from "./ShellComposition";
import { fits, type Envelope } from "./envelope";
import { rfqContextState } from "@/components/rfq/rfq-context";

/* ══════════════════════════════════════════════════════════════════════════
   WORK ENVELOPE + ENVELOPE CHECK (iç pafta seti, M03 + M08)

   The largest part the page publishes, drawn to scale in its views: a box
   as front / top / side, a plate from the top, a turning envelope from the
   side and the end. Every envelope of the same shape is drawn on one scale,
   the selected one solid and the others dashed behind it. Hovering a value
   row lights its dimension in the drawing and the other way round.

   The drawing is decorative (`aria-hidden`); its information is the rows,
   which are text. The check (box and turning envelopes) compares a part's
   size with each published envelope and writes the result last. It is not
   an acceptance: the sentence under it says the decision is the technical
   review's, as the page's own copy does.
   ══════════════════════════════════════════════════════════════════════════ */

type Axis = "x" | "y" | "z" | "d" | "l";

const AXIS_LABEL: Record<Axis, string> = { x: "BOY", y: "EN", z: "YÜKSEKLİK", d: "ÇAP", l: "BOY" };
const AXIS_MARK: Record<Axis, string> = { x: "X", y: "Y", z: "Z", d: "Ø", l: "L" };

/** Drawing units: the largest dimension of the shape family spans 150. */
const SPAN = 150;
const BASE = 100;

function axesOf(envelope: Envelope): [Axis, number][] {
  if (envelope.kind === "cylinder") return [["d", envelope.d], ["l", envelope.l]];
  if (envelope.kind === "plate") return [["x", envelope.dims[0]], ["y", envelope.dims[1]]];
  return [["x", envelope.dims[0]], ["y", envelope.dims[1]], ["z", envelope.dims[2]]];
}

function DimH({ axis, x1, x2, y, value }: { axis: Axis; x1: number; x2: number; y: number; value: number }) {
  return (
    <g data-axis={axis}>
      <path className="shell-env-dim" pathLength={1} d={`M${x1} ${y}H${x2}M${x1} ${y - 4}v8M${x2} ${y - 4}v8`} />
      <text className="shell-env-dim-text" x={(x1 + x2) / 2} y={y + 11} textAnchor="middle">{`${AXIS_MARK[axis]} ${value}`}</text>
    </g>
  );
}

function DimV({ axis, x, y1, y2, value }: { axis: Axis; x: number; y1: number; y2: number; value: number }) {
  return (
    <g data-axis={axis}>
      <path className="shell-env-dim" pathLength={1} d={`M${x} ${y1}V${y2}M${x - 4} ${y1}h8M${x - 4} ${y2}h8`} />
      <text className="shell-env-dim-text" x={x + 6} y={(y1 + y2) / 2 + 3}>{`${AXIS_MARK[axis]} ${value}`}</text>
    </g>
  );
}

/** One orthographic view of a box or plate: `a` across, `b` up. */
function RectView({ a, b, ghosts, scale }: {
  a: [Axis, number];
  b: [Axis, number];
  ghosts: [number, number][];
  scale: number;
}) {
  const w = a[1] * scale;
  const h = b[1] * scale;
  return (
    <svg viewBox="-6 -6 204 132" aria-hidden="true" focusable="false">
      {ghosts.map(([ga, gb], index) => (
        <rect key={index} className="shell-env-ghost" x={0} y={BASE - gb * scale} width={ga * scale} height={gb * scale} />
      ))}
      <rect className="shell-env-body" pathLength={1} x={0} y={BASE - h} width={w} height={h} />
      <DimH axis={a[0]} x1={0} x2={w} y={BASE + 8} value={a[1]} />
      <DimV axis={b[0]} x={w + 8} y1={BASE - h} y2={BASE} value={b[1]} />
    </svg>
  );
}

function Views({ envelope, family }: { envelope: Envelope; family: Envelope[] }) {
  const scale = SPAN / Math.max(...family.flatMap((item) => axesOf(item).map(([, value]) => value)));
  const others = family.filter((item) => item !== envelope);
  const view = (caption: string, drawing: ReactNode) => (
    <figure className="shell-env-view" key={caption}>
      <figcaption>{caption}</figcaption>
      {drawing}
    </figure>
  );

  if (envelope.kind === "cylinder") {
    const ghosts = others.filter((item): item is Extract<Envelope, { kind: "cylinder" }> => item.kind === "cylinder");
    const r = (envelope.d * scale) / 2;
    const l = envelope.l * scale;
    const mid = BASE / 2;
    return (
      <>
        {view("YAN GÖRÜNÜŞ", (
          <svg viewBox="-6 -6 204 132" aria-hidden="true" focusable="false">
            {ghosts.map((item, index) => (
              <rect key={index} className="shell-env-ghost" x={0} y={mid - (item.d * scale) / 2} width={item.l * scale} height={item.d * scale} />
            ))}
            <rect className="shell-env-body" pathLength={1} x={0} y={mid - r} width={l} height={r * 2} />
            <path className="shell-env-axis" d={`M-4 ${mid}H${l + 4}`} />
            <DimH axis="l" x1={0} x2={l} y={BASE + 8} value={envelope.l} />
            <DimV axis="d" x={l + 8} y1={mid - r} y2={mid + r} value={envelope.d} />
          </svg>
        ))}
        {view("UÇ GÖRÜNÜŞ", (
          <svg viewBox="-6 -6 204 132" aria-hidden="true" focusable="false">
            {ghosts.map((item, index) => (
              <circle key={index} className="shell-env-ghost" cx={60} cy={mid} r={(item.d * scale) / 2} />
            ))}
            <circle className="shell-env-body" pathLength={1} cx={60} cy={mid} r={Math.max(r, 1)} />
            <path className="shell-env-axis" d={`M${60 - r - 6} ${mid}H${60 + r + 6}M60 ${mid - r - 6}V${mid + r + 6}`} />
            <DimV axis="d" x={60 + Math.max(r, 1) + 10} y1={mid - r} y2={mid + r} value={envelope.d} />
          </svg>
        ))}
      </>
    );
  }

  const ghosts = others.filter((item) => item.kind === envelope.kind) as Extract<Envelope, { kind: "box" | "plate" }>[];
  const [x, y] = envelope.dims;
  if (envelope.kind === "plate") {
    return view("ÜST GÖRÜNÜŞ", (
      <RectView a={["x", x]} b={["y", y]} ghosts={ghosts.map((item) => [item.dims[0], item.dims[1]])} scale={scale} />
    ));
  }
  const z = envelope.dims[2];
  const box = ghosts as Extract<Envelope, { kind: "box" }>[];
  return (
    <>
      {view("ÖN GÖRÜNÜŞ", <RectView a={["x", x]} b={["z", z]} ghosts={box.map((item) => [item.dims[0], item.dims[2]])} scale={scale} />)}
      {view("ÜST GÖRÜNÜŞ", <RectView a={["x", x]} b={["y", y]} ghosts={box.map((item) => [item.dims[0], item.dims[1]])} scale={scale} />)}
      {view("YAN GÖRÜNÜŞ", <RectView a={["y", y]} b={["z", z]} ghosts={box.map((item) => [item.dims[1], item.dims[2]])} scale={scale} />)}
    </>
  );
}

function Check({ envelopes, kind, title }: { envelopes: Envelope[]; kind: "box" | "cylinder"; title: string }) {
  const id = useId();
  const fields: Axis[] = kind === "box" ? ["x", "y", "z"] : ["d", "l"];
  const [values, setValues] = useState<Record<string, string>>({});
  const part = fields.map((axis) => Number(String(values[axis] ?? "").replace(",", ".")));
  const ready = part.every((value) => value > 0);
  const family = envelopes.filter((item) => item.kind === kind);
  const inside = ready ? family.filter((item) => fits(item, part)).map((item) => item.name) : [];
  const size = kind === "box" ? `${part.join("×")} mm` : `Ø${part[0]} × ${part[1]} mm`;
  const note = `${title} · parça ${size} · ${inside.length > 0 ? `${inside.join(", ")} zarfının içinde` : "yayımlanan zarfların dışında"}`;

  return (
    <div className="shell-env-check">
      <form className="shell-env-form" onSubmit={(event) => event.preventDefault()} aria-describedby={`${id}-how`}>
        <p className="shell-eyebrow">Parçanız sığar mı</p>
        <div className="shell-env-fields" data-count={fields.length}>
          {fields.map((axis) => (
            <label key={axis} htmlFor={`${id}-${axis}`}>
              <span>{`${AXIS_MARK[axis]} · ${AXIS_LABEL[axis]} (MM)`}</span>
              <input
                id={`${id}-${axis}`}
                inputMode="decimal"
                autoComplete="off"
                value={values[axis] ?? ""}
                onChange={(event) => setValues((current) => ({ ...current, [axis]: event.target.value }))}
              />
            </label>
          ))}
        </div>
        <p className="shell-env-how" id={`${id}-how`}>
          {kind === "box"
            ? "Kutu yönden bağımsız kıyaslanır: üç ölçü büyükten küçüğe sıralanır, zarfın sıralı ölçüleriyle karşılaştırılır."
            : "Parçanın en büyük çapı ve boyu, zarfın çapı ve boyuyla karşılaştırılır."}
        </p>
      </form>
      <ul className="shell-env-results" aria-live="polite" aria-label="Zarf kontrolü sonucu">
        {!ready && <li className="shell-env-wait">Ölçüleri girince her zarf için sonuç burada yazılır.</li>}
        {ready && family.map((envelope) => {
          const inside = fits(envelope, part);
          return (
            <li key={envelope.name} data-fit={inside ? "in" : "out"}>
              <span className="shell-env-result-name">
                {envelope.name} · {axesOf(envelope).map(([, value]) => value).join(kind === "box" ? "×" : " × ")} mm
              </span>
              <span className="shell-env-verdict">{inside ? "Yayımlanan zarfın içinde" : "Zarfın dışında"}</span>
            </li>
          );
        })}
      </ul>
      <p className="shell-env-note">
        Sonuç bir kabul değildir. Son karar teknik incelemede verilir: bağlama, ağırlık ve takım erişimi zarfa sığan parçayı da sınırlayabilir.
      </p>
      {/* With a size entered, the quote opens with it written into its
          critical-features note (`rfq-context.ts`). */}
      <ShellAction
        to="/teklif-al"
        state={ready ? rfqContextState(note) : undefined}
        variant="quiet"
      >
        Bu parça için teklif iste
      </ShellAction>
    </div>
  );
}

export function ShellEnvelope({ envelopes, title }: { envelopes: Envelope[]; title: string }) {
  const [at, setAt] = useState(0);
  const [hot, setHot] = useState<Axis | null>(null);
  const envelope = envelopes[Math.min(at, envelopes.length - 1)];
  const family = useMemo(() => envelopes.filter((item) => item.kind === envelope.kind), [envelopes, envelope.kind]);
  const checkKind = envelopes.some((item) => item.kind === "box") ? "box" : envelopes.some((item) => item.kind === "cylinder") ? "cylinder" : null;

  const lit = (event: { target: EventTarget }) => {
    const node = (event.target as Element).closest?.("[data-axis]");
    setHot((node?.getAttribute("data-axis") as Axis | null) ?? null);
  };

  return (
    <section className="shell-envelope" aria-label={`${title} — çalışma zarfı`} data-hot={hot ?? undefined}>
      <div className="shell-env-head">
        <p className="shell-eyebrow">Çalışma zarfı · ölçekli</p>
        {envelopes.length > 1 && (
          <div className="shell-env-seg" role="group" aria-label="Zarf">
            {envelopes.map((item, index) => (
              <button
                key={item.name + item.kind}
                type="button"
                className="shell-env-pick"
                aria-pressed={index === at}
                onClick={() => setAt(index)}
              >
                {item.name}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="shell-env-body-grid">
        <div className="shell-env-views" onMouseOver={lit} onMouseLeave={() => setHot(null)}>
          <Views envelope={envelope} family={family} />
        </div>
        <div>
          <ul className="shell-env-rows" onMouseOver={lit} onMouseLeave={() => setHot(null)}>
            {axesOf(envelope).map(([axis, value]) => (
              <li key={axis} data-axis={axis}>
                <span>{`${AXIS_MARK[axis]} · ${AXIS_LABEL[axis]}`}</span>
                <span>{value} mm</span>
              </li>
            ))}
          </ul>
          <p className="shell-env-source"><span>KAYNAK SATIR</span> {envelope.source}</p>
        </div>
      </div>
      {checkKind && <Check envelopes={envelopes} kind={checkKind} title={title} />}
    </section>
  );
}
