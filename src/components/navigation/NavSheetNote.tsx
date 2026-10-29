import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  PUBLIC_ADDRESS_LINES,
  PUBLIC_PHONE,
  PUBLIC_PHONE_HREF,
  SALES_EMAIL,
  SALES_EMAIL_HREF,
} from "@/content/claims";

/* ══════════════════════════════════════════════════════════════════════════
   THE MENU’S SHEET NOTE — the workshop, live, under the family index

   The fullscreen menu’s left column held the four families and then half a
   column of nothing. A drawing’s title block says where and when it was
   read; this is that block: the workshop’s local time (it ticks by the
   minute, so the sheet is visibly current), the published address and the
   direct line. Every figure comes from `src/content/claims.ts`.

   Desktop only (`menu-round2.css`): on a phone the menu is already a full
   scroll, and the same facts are one tap away on the contact page.
   ══════════════════════════════════════════════════════════════════════════ */

const clock = new Intl.DateTimeFormat("tr-TR", { timeZone: "Europe/Istanbul", hour: "2-digit", minute: "2-digit" });

function useWorkshopTime() {
  const [time, setTime] = useState(() => clock.format(new Date()));
  useEffect(() => {
    const tick = () => setTime(clock.format(new Date()));
    tick();
    const id = window.setInterval(tick, 15_000);
    return () => window.clearInterval(id);
  }, []);
  return time;
}

export function NavSheetNote() {
  const { t } = useTranslation();
  const time = useWorkshopTime();
  return (
    <aside className="tl-menu-sheet-note" aria-label={t("Atölye")}>
      <p className="tl-menu-sheet-note-code">{t("ATÖLYE · İZMİR")}</p>
      <p className="tl-menu-sheet-note-time">
        <time dateTime={time}>{time}</time>
        <small>GMT+3</small>
      </p>
      <p className="tl-menu-sheet-note-line">{PUBLIC_ADDRESS_LINES.join(" ")}</p>
      <p className="tl-menu-sheet-note-line">
        <a href={PUBLIC_PHONE_HREF}>{PUBLIC_PHONE}</a>
        <a href={SALES_EMAIL_HREF}>{SALES_EMAIL}</a>
      </p>
    </aside>
  );
}
