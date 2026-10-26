import type { CSSProperties } from "react";

/* ══════════════════════════════════════════════════════════════════════════
   CHAIN (iç pafta seti, M06 control chain · M12 measurement chain)

   A sequence that leaves a record: the rail is drawn from link to link and
   each link that leaves a record is closed with its stamp (G1 DRAW → LOCK,
   `shell-moments.css`). Wide, the chain runs across; narrow, down the left.

   `decorative` is for a chain drawn over a table that carries the same
   rows (the control-stage table stays the accessible record, and the census
   that counts the route's tables still counts it); otherwise the chain is
   an ordered list and the content itself.
   ══════════════════════════════════════════════════════════════════════════ */

export type ShellChainItem = {
  title: string;
  detail?: string;
  meta?: string;
  /** The record this link leaves, printed as a stamp. */
  stamp?: string;
};

export function ShellChain({
  items,
  ariaLabel,
  decorative = false,
  closing,
}: {
  items: ShellChainItem[];
  ariaLabel?: string;
  decorative?: boolean;
  /** One line under the chain that says how it closes. */
  closing?: string;
}) {
  return (
    <div className="shell-chain" style={{ "--n": items.length } as CSSProperties} aria-hidden={decorative || undefined}>
      <ol className="shell-chain-list" aria-label={decorative ? undefined : ariaLabel}>
        {items.map((item, index) => (
          <li key={item.title + index} style={{ "--i": index } as CSSProperties}>
            <span className="shell-chain-dot" aria-hidden="true">{index + 1}</span>
            <span className="shell-chain-title">{item.title}</span>
            {item.detail && <span className="shell-chain-detail">{item.detail}</span>}
            {item.meta && <span className="shell-chain-meta">{item.meta}</span>}
            {item.stamp && <span className="shell-chain-stamp">{item.stamp}</span>}
          </li>
        ))}
      </ol>
      {closing && <p className="shell-chain-closing">{closing}</p>}
    </div>
  );
}
