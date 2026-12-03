import { useId, useState, useSyncExternalStore } from "react";
import { ArrowRight, ChevronDown, Facebook, Instagram, Linkedin, Mail, MapPin, Phone } from "lucide-react";
import { useLocation } from "react-router-dom";
import { Link } from "@/i18n/LocaleLink";
import { useTranslation } from "react-i18next";
import { legalLinks, rfqLink } from "@/components/navigation/ia";
import {
  PUBLIC_ADDRESS_LINES,
  PUBLIC_PHONE,
  PUBLIC_PHONE_HREF,
  SALES_EMAIL,
  SALES_EMAIL_HREF,
} from "@/content/claims";
import { footerGroups, type FooterLinkGroup } from "./footer-groups";
import { ShellBand } from "./ShellBand";
import { BandLead } from "./BandLead";

/* ══════════════════════════════════════════════════════════════════════════
   THE SITE’S ONE FOOTER — a drawing title block, on every public route

   WHICH OF THE THREE FOOTERS SURVIVED, AND WHY
   --------------------------------------------
   The landing’s `DrawingFooter` did. `mas-design-language` says the public
   system derives from TechnicalLanding, and the two footers were not two
   skins of one idea — they were opposites:

     mega footer   1398px tall at 1280 (measured), a full-bleed watermark, a
                   grid pattern, a radial glow, a scrolling marquee, two
                   `rounded-2xl` glass slabs with a 32px drop shadow and a
                   diagonal accent wash, a newsletter capture, a big CTA slab
                   and a live `IST hh:mm:ss` clock.
     title block   213px tall at 1280 (measured), hairlines, mono metadata,
                   four master columns, a watermark cut by the block edge.

   Everything in the first list is the generic-SaaS residue `IMPLEMENTATION.md`
   §5.5 tells this run to remove. So the title block is the footer, and it
   absorbed the obligations the mega footer really carried:

     · the conversion pair (`/teklif-al`, `/iletisim`) and the journal
       invitation, as one measured rule instead of two glass slabs;
     · the third legal link (`/cerez-politikasi`), which the landing footer
       was missing;
     · the mobile disclosure behaviour, so four columns of links do not turn
       into a 700px scroll on a phone (measured: the landing footer was 700px
       tall at 375 with every column expanded);
     · the desktop back-to-top control.

   Deleted on purpose, with reasons: the marquee (the landing already has one
   as band 03 — two on one page is noise), the newsletter capture (there is no
   list to subscribe to; the link goes to the journal, which is true), the live
   clock (a decorative readout that claims nothing), the watermark/grid/glow
   backdrop stack, and both glass slabs.

   MEASURED COST OF CONSOLIDATION
   ------------------------------
   The landing footer grows because it now does the whole site’s footer job.
   The inner pages shrink by roughly 1.1 kilopixels of vertical scroll. Both
   numbers are recorded in `e2e/technical-landing.spec.ts`, which pins the
   band’s proportion rather than trusting this comment.
   ══════════════════════════════════════════════════════════════════════════ */

/* Phase 07: these four strings moved into `src/content/claims.ts`, where §A
   authorises each one, because `/iletisim` published its own second copy of
   the phone number and the address. Two copies of a phone number is how a
   site ends up publishing two phone numbers. The values are unchanged, so the
   footer goldens do not move. */
const CONTACT = {
  phone: PUBLIC_PHONE,
  phoneHref: PUBLIC_PHONE_HREF,
  mail: SALES_EMAIL,
  mailHref: SALES_EMAIL_HREF,
} as const;

/* `USER_INPUTS.md` §L: LinkedIn, Instagram and Facebook are the permitted
   channels (Instagram and Facebook supplied by the owner on 2026-10-01);
   YouTube and X stay `NONE`. Only a supplied handle gets an icon — a dead icon
   is a promise the brand does not keep. */
const SOCIAL = [
  { label: "LinkedIn", href: "https://www.linkedin.com/company/mas-technic", Icon: Linkedin },
  { label: "Instagram", href: "https://www.instagram.com/mastechnic", Icon: Instagram },
  { label: "Facebook", href: "https://www.facebook.com/mastechnic", Icon: Facebook },
] as const;

/* ── Mobile disclosure ────────────────────────────────────────────────────
   `<h2><button aria-expanded aria-controls>` over a `role="region"` panel that
   carries a real `hidden` attribute — so a closed column is out of the tab
   order and out of the accessibility tree, not merely invisible. */
/* Below 768 px the disclosures, above it the four columns. They were both in the
   DOM with one hidden by CSS, so every group's heading existed twice. */
const PHONE_FOOTER = "(max-width: 767px)";
const subscribePhoneFooter = (notify: () => void) => {
  const query = window.matchMedia(PHONE_FOOTER);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
};
const isPhoneFooter = () => window.matchMedia(PHONE_FOOTER).matches;

function FooterDisclosure({ group }: { group: FooterLinkGroup }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const base = useId().replace(/:/g, "");
  const triggerId = `shell-footer-${base}-trigger`;
  const panelId = `shell-footer-${base}-panel`;

  return (
    <div className="shell-footer-disclosure">
      <h2>
        <button
          type="button"
          id={triggerId}
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((current) => !current)}
        >
          <span>{t(group.title)}</span>
          <ChevronDown aria-hidden="true" data-open={open || undefined} />
        </button>
      </h2>
      <div id={panelId} role="region" aria-labelledby={triggerId} hidden={!open}>
        <ul>
          {group.items.map((item) => (
            <li key={item.href + item.label}>
              <Link to={item.href}>{t(item.label)}</Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/* The floating "back to top" square left with the chat launcher (2026-10-29).
   B23’s reason for hiding it below 768 held at every width: the fixed
   header’s brand link is always on screen and returns the reader to `/`, so
   the square only repeated a control that was already there, and with the
   chat launcher it put two widgets on every screen. */

export function SiteFooter({ no = "14", label = "FOOTER", conversion = true }: { no?: string; label?: string; conversion?: boolean }) {
  const { t } = useTranslation();
  const phoneFooter = useSyncExternalStore(subscribePhoneFooter, isPhoneFooter);
  /* The title block names the sheet it closes. On `/` that is sheet 14 of a
     fourteen-sheet set (the header readout says 14/14 at the same moment), so
     the run says so. Inner pages are not numbered sets of fourteen and keep
     the register line they always printed. */
  const isLanding = useLocation().pathname === "/";
  return (
    <>
      <ShellBand
        as="footer"
        no={no}
        label={label}
        className="tl-footer shell-footer"
        palette={isLanding ? { tone: "dark" } : undefined}
        data-sheet-no="14"
        ariaLabel="Site altbilgisi"
      >
        {/* The closing statement is the footer’s lead on every page: the last
            change of ground (paper → graphite) runs through it instead of
            meeting the footer at a hard edge (`band-lead.css`). Its lines
            travel: the first touches the datum under the header, is dragged
            down, takes the second and seats in the conversion row, beside
            the actions (`lead-travel.ts`). */}
        <BandLead as="p" poster="footer" ramp="4-1" first="Toleransı siz yazın," second="gerisini ölçelim." travel />
        {/* The subgrid is attached by class in `shell.css`, never in markup —
            a band body does not get to half-adopt the master grid. */}
        <div className="tl-footer-body">
          {/* THE CLOSING SCENE (polish run). The conversion rule used to be a
              thin strip squeezed between the link columns and the legal line;
              it is now the footer’s first row and the last statement a reader
              meets on every page. Its first cell is the closing statement’s
              seat: the lead’s two lines travel into it and stay, beside the
              actions (`lead-travel.ts`). It is empty in the markup — the
              statement is the lead’s own text, read once — and it took the
              place of the "SONRAKİ ADIM / Yazıları incele" link, whose page
              the KURUMSAL column already lists. `data-footer-cta` is an
              unchanged contract marker; neither cell animates. */}
          {conversion && (
          <div className="shell-footer-conversion">
            <div className="shell-footer-seat" data-footer-seat aria-hidden="true" />
            <div className="shell-footer-actions" data-footer-cta>
              <Link className="shell-footer-primary" to={rfqLink.path}>
                {t("Hemen Teklif Al")}
                <ArrowRight aria-hidden="true" />
              </Link>
              <Link className="shell-footer-secondary" to="/iletisim">{t("Bize Ulaşın")}</Link>
            </div>
          </div>
          )}

          <div className="tl-footer-brand">
            {/* `KANITLANMIŞ TESLİM.` iddiası kaldırıldı: §G CASE_STUDIES:
                NONE_PROVIDED_YET — "kanıtlanmış" var olmayan bir kanıta atıf
                yapıyordu. `İZLENEBİLİR` §0 PUBLIC_POSITIONING_PRIORITY’deki
                TRACEABILITY’yi karşılar, sitenin başka yerinde anlatılan lot
                ve ölçüm kaydı mekanizmasıyla birebir örtüşür ve aynı karakter
                sayısındadır, dolayısıyla satır kırılımı değişmez. */}
            <h2>{t("HASSAS ÜRETİM.")}<br />{t("İZLENEBİLİR TESLİM.")}</h2>
            {/* DOM order is address–address–phone–mail so a screen reader reads
                the postal address as one block. The two visual columns are
                built with explicit placement in CSS, which does not disturb
                that reading order. */}
            <address>
              <p><MapPin aria-hidden="true" /><span>{PUBLIC_ADDRESS_LINES[0]}</span></p>
              <p className="tl-addr-cont"><span>{PUBLIC_ADDRESS_LINES[1]}</span></p>
              <p className="tl-tel"><Phone aria-hidden="true" /><a href={CONTACT.phoneHref}>{CONTACT.phone}</a></p>
              <p className="tl-mail"><Mail aria-hidden="true" /><a href={CONTACT.mailHref}>{CONTACT.mail}</a></p>
            </address>
          </div>

          {/* The same four groups as disclosures below 768px. Two renderings of
              one derived list — never two lists. */}
          {phoneFooter ? (
            <div className="shell-footer-disclosures">
              {footerGroups.map((group) => (
                <FooterDisclosure key={group.title} group={group} />
              ))}
            </div>
          ) : (
            <nav aria-label={t("Altbilgi navigasyonu")}>
              {footerGroups.map((group) => (
                <div key={group.title}>
                  <h3>{t(group.title)}</h3>
                  {group.items.map((item) => (
                    <Link key={item.href + item.label} to={item.href}>{t(item.label)}</Link>
                  ))}
                </div>
              ))}
            </nav>
          )}

          {/* The wordmark, resolved: full measure, never cropped by a rule or
              covered by a control. Each letter fills on hover. */}
          <div className="pl-wordmark" aria-hidden="true">
            <p>
              {"MAS TECHNIC".split("").map((ch, i) => (
                <span key={i} data-space={ch === " " || undefined}>{ch === " " ? " " : ch}</span>
              ))}
            </p>
          </div>

          <div className="tl-title-block">
            <div className="tl-social">
              {SOCIAL.map(({ label: name, href, Icon }) => (
                <a key={name} href={href} target="_blank" rel="noreferrer noopener" aria-label={name}>
                  <Icon aria-hidden="true" />
                </a>
              ))}
            </div>
            {/* The copyright line comes across from the mega footer’s bottom
                bar: the title block never had one, and a site footer without
                it is an omission rather than a style choice. Its live `IST
                hh:mm:ss` clock did NOT come across — a readout that states
                nothing about the company. */}
            <p className="tl-meta-run">
              <span>© {new Date().getFullYear()} MAS TECHNIC</span>
              <span>{t("ÇİZEN")}: MAS TECHNIC</span>
              <span>{t("ÖLÇEK")}: 1:1</span>
              <span>{t("PAFTA")}: {isLanding ? "14/14" : "01/14"}</span>
            </p>
            <p className="tl-legal">
              {legalLinks.map((link) => (
                <Link key={link.path} to={link.path}>{t(link.label)}</Link>
              ))}
              <svg className="tl-crosshair" viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="7" />
                <path d="M12 0v24M0 12h24" />
              </svg>
            </p>
          </div>
        </div>
      </ShellBand>
    </>
  );
}
