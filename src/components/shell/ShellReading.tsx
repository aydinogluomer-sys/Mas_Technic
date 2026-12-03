import { useEffect, useState, type CSSProperties } from "react";

/* ══════════════════════════════════════════════════════════════════════════
   READING INSTRUMENT (iç pafta seti, M11)

   A long technical article’s contents, made an instrument: the section being
   read is marked (`aria-current="location"`), a rule beside the list fills
   as the article is read, the share of it read and the section’s name read
   out under it, and the page’s link can be copied in one press.

   The aside is sticky from 768 up; below that it falls after the article, so
   `ShellReadingBar` carries the same reading as one line held at the top of
   the article. The bar repeats the aside and is hidden from assistive tech.

   One passive, frame-throttled scroll listener per component reads the
   sections' boxes; nothing is written to the page but two numbers.
   ══════════════════════════════════════════════════════════════════════════ */

type Section = { id: string; no: string; label: string };

/** Where in the sections the reader is: the last section whose top has
 *  passed 30% of the screen, and the share of the run read. */
function useReadingPosition(ids: string[]) {
  const [position, setPosition] = useState({ current: ids[0] ?? "", progress: 0 });
  const key = ids.join("|");
  useEffect(() => {
    const list = key ? key.split("|") : [];
    let frame = 0;
    const read = () => {
      frame = 0;
      const elements = list.map((id) => document.getElementById(id)).filter((node): node is HTMLElement => !!node);
      if (!elements.length) return;
      const line = window.innerHeight * 0.3;
      let current = list[0];
      for (const element of elements) if (element.getBoundingClientRect().top <= line) current = element.id;
      const start = elements[0].getBoundingClientRect().top + window.scrollY;
      const last = elements[elements.length - 1].getBoundingClientRect();
      const end = last.bottom + window.scrollY;
      const progress = Math.min(1, Math.max(0, (window.scrollY + line - start) / Math.max(1, end - start)));
      setPosition((previous) => (
        previous.current === current && Math.abs(previous.progress - progress) < 0.005 ? previous : { current, progress }
      ));
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(read); };
    read();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [key]);
  return position;
}

export function ShellReading({
  items,
  label = "İÇİNDEKİLER",
  ariaLabel,
}: {
  items: Section[];
  label?: string;
  ariaLabel: string;
}) {
  const { current, progress } = useReadingPosition(items.map((item) => item.id));
  const [copied, setCopied] = useState(false);
  const percent = Math.round(progress * 100);
  const currentLabel = items.find((item) => item.id === current)?.label ?? "";

  const copy = async () => {
    const url = `${window.location.origin}${window.location.pathname}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <nav className="shell-contents shell-reading" aria-label={ariaLabel} style={{ "--p": progress } as CSSProperties}>
      <p className="shell-eyebrow">{label}</p>
      <div className="shell-reading-run">
        <i className="shell-reading-rule" aria-hidden="true" />
        <ol>
          {items.map((item) => (
            <li key={item.id}>
              <a href={`#${item.id}`} aria-current={item.id === current ? "location" : undefined}>
                <span aria-hidden="true">{item.no}</span>
                <span>{item.label}</span>
              </a>
            </li>
          ))}
        </ol>
      </div>
      <p className="shell-reading-pct" aria-hidden="true">{`%${percent} · ${currentLabel}`}</p>
      <div className="shell-reading-tools">
        <button type="button" className="shell-reading-copy" onClick={copy}>Bağlantıyı kopyala</button>
        <span className="shell-reading-copied" aria-live="polite">{copied ? "Kopyalandı" : ""}</span>
      </div>
    </nav>
  );
}

/** The same reading, one line held at the top of the article below 768. */
export function ShellReadingBar({ items }: { items: Section[] }) {
  const { current, progress } = useReadingPosition(items.map((item) => item.id));
  const currentLabel = items.find((item) => item.id === current)?.label ?? "";
  return (
    <div className="shell-reading-bar" aria-hidden="true" style={{ "--p": progress } as CSSProperties}>
      <span>{`%${Math.round(progress * 100)}`}</span>
      <span>{currentLabel}</span>
    </div>
  );
}
