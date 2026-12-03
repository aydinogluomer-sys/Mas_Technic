/* ══════════════════════════════════════════════════════════════════════════
   WORK ENVELOPES, READ FROM A PAGE’S OWN SPEC ROWS (iç pafta seti, M03/M08)

   The envelope module draws what the page already publishes and nothing
   else. Three shapes are recognised:

     box       "Maks. Parça Boyutu (5 Eksen)" = "800×500×500 mm"
     plate     "Maks. Parça Boyutu"           = "1500×800 mm"
     cylinder  "Maks. Torna Çapı" = "Ø500 mm (standart), Ø32 mm (Swiss)"
               "Maks. Torna Boyu" = "1000 mm (standart), 300 mm (Swiss)"
               paired by the name in brackets.

   A row that does not parse is left out rather than guessed at, and a page
   with no such row gets no module. `source` keeps the row the numbers came
   from, so the module can print it beside the drawing.
   ══════════════════════════════════════════════════════════════════════════ */

export type Envelope =
  | { kind: "box"; name: string; dims: [number, number, number]; source: string }
  | { kind: "plate"; name: string; dims: [number, number]; source: string }
  | { kind: "cylinder"; name: string; d: number; l: number; source: string };

type Spec = { label: string; value: string };

const BOX_LABEL = /^Maks\. Parça Boyutu(?:\s*\(([^)]+)\))?$/;
const DIMENSIONS = /^(\d+)\s*×\s*(\d+)(?:\s*×\s*(\d+))?\s*mm$/;
const NAMED_LENGTH = /Ø?\s*(\d+)\s*mm\s*\(([^)]+)\)/g;

const title = (name: string) => name.charAt(0).toLocaleUpperCase("tr") + name.slice(1);

function named(value: string): Map<string, number> {
  const out = new Map<string, number>();
  for (const match of value.matchAll(NAMED_LENGTH)) out.set(match[2].trim().toLocaleLowerCase("tr"), Number(match[1]));
  return out;
}

export function envelopesOf(specs: readonly Spec[]): Envelope[] {
  const out: Envelope[] = [];
  for (const spec of specs) {
    const label = spec.label.trim().match(BOX_LABEL);
    const dims = spec.value.trim().match(DIMENSIONS);
    if (!label || !dims) continue;
    const name = label[1] ? title(label[1].trim()) : "Maks.";
    const source = `${spec.label}: ${spec.value}`;
    if (dims[3]) out.push({ kind: "box", name, dims: [Number(dims[1]), Number(dims[2]), Number(dims[3])], source });
    else out.push({ kind: "plate", name, dims: [Number(dims[1]), Number(dims[2])], source });
  }

  const diameter = specs.find((spec) => spec.label.trim() === "Maks. Torna Çapı");
  const length = specs.find((spec) => spec.label.trim() === "Maks. Torna Boyu");
  if (diameter && length) {
    const lengths = named(length.value);
    for (const [name, d] of named(diameter.value)) {
      const l = lengths.get(name);
      if (l) out.push({ kind: "cylinder", name: title(name), d, l, source: `${diameter.label}: ${diameter.value} · ${length.label}: ${length.value}` });
    }
  }
  return out;
}

/** Does a part fit an envelope? Orientation-free for a box: both sorted. */
export function fits(envelope: Envelope, part: number[]): boolean {
  if (part.some((value) => !(value > 0))) return false;
  if (envelope.kind === "cylinder") return part[0] <= envelope.d && part[1] <= envelope.l;
  const limit = [...envelope.dims].sort((a, b) => b - a);
  const sorted = [...part].sort((a, b) => b - a);
  return sorted.every((value, index) => value <= (limit[index] ?? 0));
}
