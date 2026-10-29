import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { upper } from "@/i18n/upper";
import { Link, useLocation } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Mail, MapPin, MessageSquareText, Phone } from "lucide-react";
import { PageShell, ShellBreadcrumb, ShellSurfaceBand, ShellTitleBlock } from "@/components/shell";
import { ShellCoordSheet } from "@/components/shell/ShellCoordSheet";
import { ChatEntry } from "@/components/shell/ChatLauncher";
import { JsonLdSchema } from "@/components/JsonLdSchema";
import { BookingDialog, BOOKING_LINK } from "@/components/contact/BookingDialog";
import { usePageMeta } from "@/hooks/use-page-meta";
import "@/styles/contact-studio.css";
import {
  PUBLIC_ADDRESS_LINES,
  PUBLIC_PHONE,
  PUBLIC_PHONE_HREF,
  QUOTE_RESPONSE_TIME,
  SALES_EMAIL,
  SALES_EMAIL_HREF,
} from "@/content/claims";

/* ══════════════════════════════════════════════════════════════════════════
   İLETİŞİM — three routes, one of which is the RFQ

   THE ACCEPTANCE CRITERION THIS PAGE FAILED
   -----------------------------------------
   "Contact page must feel like part of the same system and route naturally
   into RFQ." It did neither. The page was four `border border-border bg-card`
   contact tiles over a `border-primary` panel with a teal header bar, beside a
   quick-message card, an "Online Toplantı Avantajları" checkmark card and an
   "Acil mi?" `bg-primary/5` tile. `/teklif-al` — the site's actual quote flow —
   was not linked from it once.

   Three routes are now the page's structure, in the order a buyer needs them:
   a technical quote (`/teklif-al`), a technical conversation (the booking form
   below), and the direct line. The RFQ is route 01.

   TWO THINGS WERE REMOVED, AND BOTH REMOVALS ARE THE POINT
   --------------------------------------------------------
   1. THE QUICK-MESSAGE FORM. Its submit handler was:

          const handleContactSubmit = (e) => {
            e.preventDefault();
            toast.success("Mesajınız başarıyla gönderildi!");
            setContactForm({ name: "", email: "", message: "" });
          };

      No network call of any kind. It told the reader their message had been
      sent and then discarded it. A form that lies about delivery is worse than
      no form, and the page already offers two paths that genuinely deliver —
      the meeting request below (which does insert into `meetings`) and
      `/teklif-al`. The direct e-mail address is route 03.

   2. THE "AVANTAJLAR" LIST. It promised "30 dakikalık ücretsiz ilk görüşme"
      and "Toplantı sonrası detaylı teklif raporu". Neither is a fact in
      `USER_INPUTS.md`; §D authorises capability figures, not commitments. The
      aside now states what the mechanism actually does.

   Working hours ("Pzt-Cum: 08:00-18:00") are also gone from the published
   copy: no field authorises them and nothing on the page depends on them —
   the booking form's own slot list is the operative information, and it is UI
   rather than a claim. `QUOTE_RESPONSE_TIME` takes the slot in the hero.

   WHAT WAS FIXED WHILE THE FORM WAS REBUILT
   -----------------------------------------
   Every field had a bare `<label>` with no `htmlFor` and no `id` on the
   control, so not one label was programmatically associated (WCAG 1.3.1 /
   3.3.2). They are associated now, the validation error is announced through a
   live region instead of only a toast, and the submit control is disabled
   while a request is in flight.
   ══════════════════════════════════════════════════════════════════════════ */

/* ROUND 2 — THE BOOKING STUDIO. The meeting form wrote a `meetings` row and
   promised a Meet invite that staff then had to send by hand. Availability,
   the invite and the reminders now come from the owner's Google Calendar
   appointment schedule, embedded in `BookingDialog`; the page is one
   composition — booking on the left, the direct line and the quote route on
   the right — instead of hero + three bands + next-step. */

const NEXT_DAYS = 7;

function upcomingWorkdays(count: number) {
  const days: Date[] = [];
  const cursor = new Date();
  while (days.length < count) {
    cursor.setDate(cursor.getDate() + 1);
    const weekday = cursor.getDay();
    if (weekday !== 0 && weekday !== 6) days.push(new Date(cursor));
  }
  return days;
}

export const Iletisim = () => {
  const { t, i18n } = useTranslation();
  usePageMeta({
    title: "İletişim",
    description: "CNC işleme, teklif talebi ve mühendislik desteği için Mas Technic ile iletişime geçin.",
  });

  const location = useLocation();
  const [bookingOpen, setBookingOpen] = useState(false);
  const openBooking = useCallback(() => setBookingOpen(true), []);
  const closeBooking = useCallback(() => setBookingOpen(false), []);

  /* `/iletisim?randevu` opens the dialog directly — the menu, the quote
     studio and the landing link here. `#toplanti` keeps landing on the card. */
  useEffect(() => {
    if (new URLSearchParams(location.search).has("randevu")) setBookingOpen(true);
  }, [location.search]);

  const days = upcomingWorkdays(NEXT_DAYS);
  const lang = i18n.resolvedLanguage ?? "tr";
  const dayFormat = new Intl.DateTimeFormat(lang === "zh" ? "zh-Hans" : lang, { weekday: "short" });

  return (
    <PageShell surface="graphite" className="contact-page" rail={{ no: "C2", label: "İLETİŞİM" }}>
      <JsonLdSchema type="contact" />

      <section className="contact-studio" aria-labelledby="shell-page-title">
        <header className="contact-head">
          <ShellBreadcrumb trail={[{ label: "Ana sayfa", to: "/" }, { label: "İletişim" }]} />
          <p className="shell-eyebrow">{upper(t("İLETİŞİM · İZMİR · TEKLİF DÖNÜŞÜ {{time}}", { time: t(QUOTE_RESPONSE_TIME) }), lang)}</p>
          <h1 id="shell-page-title">{t("Bize ulaşın")}</h1>
          <p className="contact-lede">
            {t("Geometriyi birlikte okumak için bir görüşme planlayın ya da doğrudan yazın. Teknik resminiz hazırsa en hızlı yol teklif dosyasıdır.")}
          </p>
        </header>

        <div className="contact-grid">
          <article className="booking-card" id="toplanti" aria-labelledby="booking-card-title">
            <p className="booking-card-code">{t("01 · TEKNİK GÖRÜŞME")}</p>
            <h2 id="booking-card-title">
              {t("Parçanızı")} <em>{t("ekranda birlikte")}</em> {t("okuyalım.")}
            </h2>
            <p className="booking-card-lede">
              {t("Google Meet üzerinden ekran paylaşımlı görüşme. Uygun saati takvimden seçin; davet ve hatırlatma e-postanıza otomatik gelir.")}
            </p>

            <button type="button" className="booking-days" onClick={openBooking} aria-label={t("Takvimi aç ve saat seç")}>
              {days.map((day) => (
                <span key={day.toISOString()} className="booking-day">
                  <small>{upper(dayFormat.format(day), lang)}</small>
                  <b>{String(day.getDate()).padStart(2, "0")}</b>
                </span>
              ))}
              <span className="booking-days-hint">{t("Takvimi aç →")}</span>
            </button>

            <ol className="booking-steps">
              <li><span>01</span>{t("Takvimden uygun saati seçin.")}</li>
              <li><span>02</span>{t("Google Meet daveti e-postanıza gelir.")}</li>
              <li><span>03</span>{t("Görüşmede dosyanızı ve toleranslarınızı birlikte inceleriz.")}</li>
            </ol>

            <div className="booking-card-actions">
              <button type="button" className="booking-primary" onClick={openBooking} data-testid="booking-open">
                {t("Randevu saatini seç")}
                <ArrowRight aria-hidden="true" />
              </button>
              <a className="booking-newtab" href={BOOKING_LINK} target="_blank" rel="noopener noreferrer">
                {t("Randevuyu yeni sekmede aç")}
                <ArrowUpRight aria-hidden="true" />
              </a>
            </div>
          </article>

          <aside className="contact-lines" aria-label={t("Doğrudan hat")}>
            <p className="booking-card-code">{t("02 · DOĞRUDAN HAT")}</p>
            <a className="contact-line" href={PUBLIC_PHONE_HREF}>
              <Phone aria-hidden="true" />
              <span><small>{t("TELEFON")}</small>{PUBLIC_PHONE}</span>
            </a>
            <a className="contact-line" href={SALES_EMAIL_HREF}>
              <Mail aria-hidden="true" />
              <span><small>{t("E-POSTA")}</small>{SALES_EMAIL}</span>
            </a>
            <p className="contact-line contact-line--static">
              <MapPin aria-hidden="true" />
              <span><small>{t("MERKEZ")}</small>{PUBLIC_ADDRESS_LINES.join(" ")}</span>
            </p>
            {/* The chat, as one more line of the direct hat: it used to float
                over every page; now it is here and on the SSS hero. */}
            <ChatEntry className="contact-line contact-line--button" mark={false}>
              <MessageSquareText aria-hidden="true" />
              <span><small>{t("SOHBET")}</small>{t("Soru sor")}</span>
            </ChatEntry>

            <div className="contact-quote">
              <p className="booking-card-code">{t("03 · TEKNİK TEKLİF")}</p>
              <p className="contact-quote-title">{t("Teknik resminiz hazır mı?")}</p>
              <p>{t("Dosyayı yükleyin; üretilebilirlik incelemesiyle birlikte {{time}} içinde dönelim.", { time: t(QUOTE_RESPONSE_TIME) })}</p>
              <Link className="booking-primary booking-primary--paper" to="/teklif-al">
                {t("Teklif al")}
                <ArrowRight aria-hidden="true" />
              </Link>
            </div>
          </aside>
        </div>
      </section>

      {/* M13: where the company is, drawn on a sheet instead of an embedded
          map — no third party loads, no consent is asked. */}
      <ShellSurfaceBand no="02" label="KONUM" tone="paper" labelledBy="iletisim-konum">
        <div className="shell-span-read">
          <ShellTitleBlock id="iletisim-konum" title={t("Konum paftası")} standfirst={t("Yayımlı adres ve iletişim hattı tek pafta üzerinde; yol tarifi dış bağlantıdır.")} />
        </div>
        <div className="shell-span-full">
          <ShellCoordSheet
            lines={PUBLIC_ADDRESS_LINES}
            contact={[
              { label: t("E-posta"), value: SALES_EMAIL },
              { label: t("Telefon"), value: PUBLIC_PHONE },
            ]}
          />
        </div>
      </ShellSurfaceBand>

      <BookingDialog open={bookingOpen} onClose={closeBooking} />
    </PageShell>
  );
};

export default Iletisim;
