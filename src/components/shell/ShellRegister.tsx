import { useId, useState, type CSSProperties } from "react";
import { ShellAction } from "./ShellComposition";
import { rfqContextState } from "@/components/rfq/rfq-context";

/* ══════════════════════════════════════════════════════════════════════════
   REQUIREMENT REGISTER (iç pafta seti, M07)

   A sector page's own capability lines, read as the register of what that
   sector will ask: the requirement, and the page's answer to it. Nothing is
   written for the module; the rows are the page's `features`
   ("Başlık — açıklama").

   A reader ticks the requirements their part carries, and the quote link
   takes them to `/teklif-al` as an editable note (`rfq-context.ts`), so the
   engineer reading the request sees at once which clauses were asked about.
   ══════════════════════════════════════════════════════════════════════════ */

export type ShellRegisterItem = { title: string; detail?: string };

export function ShellRegister({ items, sector }: { items: ShellRegisterItem[]; sector: string }) {
  const id = useId();
  const [picked, setPicked] = useState<Set<number>>(() => new Set());
  const toggle = (index: number) => setPicked((current) => {
    const next = new Set(current);
    if (next.has(index)) next.delete(index);
    else next.add(index);
    return next;
  });
  const chosen = [...picked].sort((a, b) => a - b).map((index) => items[index].title);
  const note = `${sector} · sorulan gereksinimler: ${chosen.join("; ")}`;

  return (
    <div className="shell-register">
      <ol className="shell-register-list" aria-label={`${sector} gereksinim sicili`}>
        {items.map((item, index) => (
          <li key={item.title + index} style={{ "--i": index } as CSSProperties}>
            <span className="shell-register-no" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
            <span className="shell-register-text">
              <span className="shell-register-title" id={`${id}-${index}`}>{item.title}</span>
              {item.detail && <span className="shell-register-detail">{item.detail}</span>}
            </span>
            <label className="shell-register-pick">
              <input
                type="checkbox"
                checked={picked.has(index)}
                onChange={() => toggle(index)}
                aria-labelledby={`${id}-${index} ${id}-pick`}
              />
              <span aria-hidden="true">Teklife ekle</span>
            </label>
          </li>
        ))}
      </ol>
      <span id={`${id}-pick`} hidden>teklife ekle</span>
      <div className="shell-register-context">
        <p className="shell-eyebrow">Teklif bağlamı</p>
        <ul aria-live="polite" aria-label="Teklife eklenen gereksinimler">
          <li>{sector}</li>
          {chosen.map((title) => <li key={title}>{title}</li>)}
        </ul>
        {chosen.length === 0 && <p className="shell-register-empty">Satır seçilmedi. Seçtikleriniz teklif formunun kritik ölçü notuna yazılır.</p>}
        <ShellAction to="/teklif-al" state={chosen.length > 0 ? rfqContextState(note) : undefined} variant="ghost">
          {chosen.length > 0 ? "Bu bağlamla teklif iste" : "Teklif iste"}
        </ShellAction>
      </div>
    </div>
  );
}
