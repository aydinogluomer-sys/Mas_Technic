import { useState } from "react";
import { ArrowUpRight } from "lucide-react";

/* ══════════════════════════════════════════════════════════════════════════
   COORDINATE SHEET (iç pafta seti, M13)

   Where the company is, drawn rather than embedded: a datum cross on a grid
   and the published address in the title block. No third-party map loads,
   so the page asks for no consent and stays fast; directions are a plain
   link out. The sheet draws only what is published: no scale bar and no
   north arrow, because those mean something only with real coordinates,
   which the owner has not supplied (`docs/landing-redesign/
   15-icerik-dogrulama-listesi.md`).
   ══════════════════════════════════════════════════════════════════════════ */

export function ShellCoordSheet({ lines, contact }: { lines: readonly string[]; contact: { label: string; value: string }[] }) {
  const [copied, setCopied] = useState(false);
  const address = lines.join(" ");
  const directions = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="shell-coord">
      <svg className="shell-coord-drawing" viewBox="0 0 560 320" aria-hidden="true" focusable="false">
        {Array.from({ length: 15 }, (_, index) => (
          <path key={`v${index}`} className="shell-coord-grid" d={`M${index * 40} 0V320`} />
        ))}
        {Array.from({ length: 9 }, (_, index) => (
          <path key={`h${index}`} className="shell-coord-grid" d={`M0 ${index * 40}H560`} />
        ))}
        <path className="shell-coord-datum" pathLength={1} d="M280 40V280M100 160H460" />
        <circle className="shell-coord-ring" cx={280} cy={160} r={18} />
        <circle className="shell-coord-ring" data-outer="" cx={280} cy={160} r={46} />
        <text className="shell-coord-title" x={338} y={150}>MAS TECHNIC</text>
        <text className="shell-coord-text" x={338} y={176}>{lines[lines.length - 1]?.toLocaleUpperCase("tr")}</text>
        <text className="shell-coord-text" x={24} y={300}>DATUM · YAYIMLI ADRES</text>
      </svg>
      <div className="shell-coord-side">
        <dl className="shell-coord-block">
          <div><dt>Adres</dt><dd>{lines.map((line) => <span key={line}>{line}</span>)}</dd></div>
          {contact.map((item) => (
            <div key={item.label}><dt>{item.label}</dt><dd>{item.value}</dd></div>
          ))}
        </dl>
        <div className="shell-coord-actions">
          <a className="shell-action shell-action--ghost" href={directions} target="_blank" rel="noopener noreferrer">
            <span>Yol tarifi</span>
            <ArrowUpRight className="shell-action-mark" aria-hidden="true" />
          </a>
          <button type="button" className="shell-coord-copy" onClick={copy}>Adresi kopyala</button>
          <span className="shell-coord-copied" aria-live="polite">{copied ? "Kopyalandı" : ""}</span>
        </div>
      </div>
    </div>
  );
}
