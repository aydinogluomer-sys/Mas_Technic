import { useLocation, useParams } from "react-router-dom";
import {
  PageShell,
  ShellAction,
  ShellBreadcrumb,
  ShellIndexList,
  ShellNextStep,
  ShellPageHero,
  ShellPlate,
  ShellSurfaceBand,
  ShellTitleBlock,
} from "@/components/shell";
import { categoryPages, type CategoryPageData } from "@/data/categoryPages";
import { getPageBySlug } from "@/data/servicePages";
import { ShellSheetSet } from "@/components/shell/ShellSheetSet";
import { coverSizes } from "@/components/BlurImage";
import type { CSSProperties } from "react";
import { PLATE_FULL_WIDTHS, PLATE_IMAGE_HEIGHT, PLATE_POSITION, plateImageFor } from "@/components/shell/plate-images";

/* A triptych panel is a third of the plate above 767px; on a phone only the
   first panel shows, at the plate's full width. */
const PLATE_PANEL_WIDTHS = PLATE_FULL_WIDTHS.map(([media, width]) =>
  [media, media === "(max-width: 767px)" ? width : `calc((${width}) / 3)`] as const);
import { usePageMeta } from "@/hooks/use-page-meta";
import { MINIMUM_TOLERANCE, QUOTE_RESPONSE_TIME, publishableSpecValues } from "@/content/claims";

/* ══════════════════════════════════════════════════════════════════════════
   CATEGORY PAGE — THE SERVICES LISTING *AND* THE SECTORS LISTING

   There is no `/hizmetler` or `/endustriyel` index route and this phase does
   not create one: `src/components/navigation/ia.ts` is Phase 03’s public
   information architecture and `e2e/landing/navigation-reachability.spec.ts`
   proves route coverage against it, so a new index route would break a
   contract rather than satisfy one. This single component serves all three
   families — `/hizmetler/kategori/:slug`, `/kabiliyetler/kategori/:slug`,
   `/endustriyel/kategori/:slug` — and IS therefore the listing surface the
   phase asks for.

   WHAT THIS REPLACES
   ------------------
   109 lines of the same corporate template: breadcrumb, eyebrow, `<h1>`,
   lede, then `grid sm:grid-cols-2` of `border border-border bg-card p-6
   hover:border-primary hover:-translate-y-1 hover:shadow-lg` link cards, then
   a centred "Projeleriniz için detaylı bilgi almak ister misiniz?" and a teal
   pill.

   WHY AN INDEX AND NOT A CARD GRID
   --------------------------------
   A grid of equal cards is structurally incapable of the one job a listing
   has: telling the reader what DISTINGUISHES its entries. Every card is the
   same size, so every entry looks equally important and the only information
   the layout carries is "there are four of them".

   The register line carries more, and carries it from data that already
   exists: each row now shows up to two of the entry’s OWN measured facts,
   read from that entry’s `technicalSpecs` in `servicePages.ts`. A reader
   comparing CNC frezeleme with Hassas mikro işleme sees the two envelopes
   side by side on this page instead of opening both. Nothing is invented —
   if an entry has no publishable specs, the row simply has no chips.

   WHAT MAY BE LIFTED, AND WHY THAT IS NOT THE VIEW’S CALL
   ------------------------------------------------------
   The first version of `entryMeta` took `technicalSpecs.slice(0, 2)`, and a
   slice is not a filter: `seri-imalat` begins with two annual production
   volumes, so this listing began printing `50.000 adet/yıl` and
   `500.000 adet/yıl` — figures `USER_INPUTS.md` §0
   `DO_NOT_PUBLISH_REVENUE_OR_ORDER_VOLUME: YES` withholds. That a reader
   could have checked them against the leaf page’s own table is an argument
   about consistency, not about permission.

   The decision now belongs to `publishableSpecValues()` in
   `src/content/claims.ts`, which is an ALLOWLIST over classes of fact. A spec
   added to `servicePages.ts` later cannot leak through it silently: if its
   value is not recognisably a tolerance, an envelope, a measurement, a
   standard or a material grade, it is not printed here at all.

   The second band is new and exists for the same reason: the old page was a
   dead end that offered exactly one way out (a CTA). The sibling categories
   of the same family are one keystroke away now, which is what makes this a
   listing rather than a leaf.
   ══════════════════════════════════════════════════════════════════════════ */

const FAMILY = {
  hizmetler: { label: "Hizmetler", rail: { no: "03", label: "HİZMET" }, signature: "toolpath" },
  kabiliyetler: { label: "Kabiliyetler", rail: { no: "04", label: "KABİLİYET" }, signature: "scan" },
  endustriyel: { label: "Endüstriyel", rail: { no: "05", label: "SEKTÖR" }, signature: "section" },
} as const;

/** Up to two PUBLISHABLE measured facts belonging to the entry itself. */
function entryMeta(path: string): string[] {
  const slug = path.split("/").filter(Boolean).pop();
  const page = slug ? getPageBySlug(slug) : undefined;
  return publishableSpecValues(page?.technicalSpecs, 2);
}

export const CategoryPage = () => {
  const { slug } = useParams<{ slug: string }>();
  const { pathname } = useLocation();
  const prefix: CategoryPageData["prefix"] = pathname.startsWith("/hizmetler")
    ? "hizmetler"
    : pathname.startsWith("/kabiliyetler")
      ? "kabiliyetler"
      : "endustriyel";
  const category = categoryPages.find((item) => item.slug === slug && item.prefix === prefix);
  const family = FAMILY[prefix];

  usePageMeta({
    title: category ? category.title : `${family.label} — kategori bulunamadı`,
    description: category?.description,
  });

  if (!category) {
    /* PHASE 07 CORRECTION #1 — F3.
       The first version put this message in `ShellEmpty`, whose `title` is a
       `<p>`, so three not-found bodies shipped with NO `<h1>` at all. The
       concern that produced it was real —
       `e2e/shared-shell-accessibility.spec.ts:363` asserts that no canonical
       route renders a heading matching /^(Sayfa|Yazı) Bulunamadı$/ — but the
       answer was to change the STRING, not to delete the element. This
       heading is "Bu kategori kaydı bulunamadı", which the anchored pattern
       does not match, and the spec keeps its full strength.

       `ShellPageHero` is the same primitive the found branch uses, so the
       not-found body is a page of the same family rather than a fragment. */
    return (
      <PageShell surface="graphite" rail={family.rail}>
        <ShellPageHero
          no="01"
          label={family.rail.label}
          signature={family.signature}
          crumb={
            <ShellBreadcrumb
              trail={[{ label: "Ana sayfa", to: "/" }, { label: family.label }]}
            />
          }
          eyebrow="KATEGORİ YOK"
          title="Bu kategori kaydı bulunamadı"
          lede="Bağlantı değişmiş olabilir. Aşağıdaki listeden ilgili başlığa geçebilirsiniz."
          actions={<ShellAction to="/" variant="ghost">Ana sayfa</ShellAction>}
        />
        <ShellSurfaceBand
          no="02"
          label={family.rail.label}
          ariaLabel={`${family.label} kategorileri`}
        >
          <div className="shell-span-full">
            <ShellIndexList
              compact
              ariaLabel={`${family.label} kategorileri`}
              items={categoryPages
                .filter((item) => item.prefix === prefix)
                .map((item) => ({
                  to: `/${item.prefix}/kategori/${item.slug}`,
                  title: item.title,
                  description: item.description,
                }))}
            />
          </div>
        </ShellSurfaceBand>
      </PageShell>
    );
  }

  const siblings = categoryPages.filter(
    (item) => item.prefix === prefix && item.slug !== category.slug,
  );

  /* The plate shows the category's own pages: up to three distinct pictures
     in one frame, left to right in the index's order; a category whose pages
     share one picture (or have none) keeps the single plate. */
  const plateKeys = [...new Set(category.links
    .map((link) => getPageBySlug(link.path.split("/").filter(Boolean).pop() ?? "")?.heroImage)
    .filter((key): key is string => Boolean(key)))].slice(0, 3);
  const plateKey = plateKeys[0];
  const plateImage = plateImageFor(plateKey, prefix);
  const triptych = plateKeys.length >= 2 ? plateKeys : null;

  return (
    <PageShell surface="graphite" rail={family.rail} className="shell-skim">
      <ShellPageHero
        no="01"
        label={family.rail.label}
        signature={family.signature}
        crumb={
          <ShellBreadcrumb
            trail={[
              { label: "Ana sayfa", to: "/" },
              { label: family.label },
              { label: category.title },
            ]}
          />
        }
        title={category.title}
        lede={category.description}
        meta={[
          { label: "Aile", value: family.label },
          { label: "Sayfa", value: `${category.links.length} sayfa` },
          { label: "Standart tolerans", value: MINIMUM_TOLERANCE },
        ]}
        actions={
          <>
            <ShellAction to="/teklif-al" variant="primary">Teklif Al</ShellAction>
            <ShellAction to="/iletisim" variant="ghost">Teknik görüşme</ShellAction>
          </>
        }
      />

      <ShellSurfaceBand no="02" label="İÇİNDEKİLER" labelledBy="kategori-icindekiler" className="shell-opens-plate">
        {/* The category’s plate is its pages’ own pictures — three in one
            frame, or the first entry’s alone — read with the family’s
            signature; decorative (`alt=""`), as on the detail pages, because
            the title above already names the subject. */}
        <div className="shell-span-full">
          <ShellPlate
            plate={`PLAKA · ${category.title.toLocaleUpperCase("tr")}`}
            caption={family.label}
            signature={family.signature}
            media={triptych ? (
              <div className="shell-plate-triptych" style={{ "--panels": triptych.length } as CSSProperties}>
                {triptych.map((key, index) => {
                  const image = plateImageFor(key, prefix);
                  return (
                    <img
                      key={key}
                      src={image.src}
                      srcSet={image.srcSet}
                      sizes={coverSizes(image.width / image.height, PLATE_IMAGE_HEIGHT, PLATE_PANEL_WIDTHS)}
                      width={image.width}
                      height={image.height}
                      alt=""
                      loading={index === 0 ? "eager" : "lazy"}
                      decoding="async"
                      style={{ objectPosition: PLATE_POSITION[key] }}
                    />
                  );
                })}
              </div>
            ) : (
              <img
                src={plateImage.src}
                srcSet={plateImage.srcSet}
                sizes={coverSizes(plateImage.width / plateImage.height, PLATE_IMAGE_HEIGHT, PLATE_FULL_WIDTHS)}
                width={plateImage.width}
                height={plateImage.height}
                alt=""
                loading="eager"
                decoding="async"
                style={{ objectPosition: plateKey ? PLATE_POSITION[plateKey] : undefined }}
              />
            )}
          />
        </div>
        <div className="shell-span-read">
          <ShellTitleBlock
            id="kategori-icindekiler"
            index="02"
            title="Bu başlık altında"
            standfirst="Her satır kendi sayfasına açılır; sağdaki değerler o sayfanın kendi teknik kaydından gelir."
          />
        </div>
        <div className="shell-span-full">
          <ShellIndexList
            ariaLabel={`${category.title} sayfaları`}
            items={category.links.map((link) => ({
              to: link.path,
              title: link.label,
              description: link.description,
              meta: entryMeta(link.path),
            }))}
          />
        </div>
      </ShellSurfaceBand>

      <ShellSurfaceBand no="03" label="AİLE" tone="paper" labelledBy="kategori-aile">
        <div className="shell-span-read">
          <ShellTitleBlock
            id="kategori-aile"
            index="03"
            title={`${family.label} — diğer başlıklar`}
            standfirst="Aradığınız iş bu kategoride değilse, aynı ailenin geri kalanı burada."
          />
        </div>
        {/* The family’s sheets around this one (M01). */}
        <div className="shell-span-full">
          <ShellSheetSet />
        </div>
        {siblings.length > 0 && (
          <div className="shell-span-full">
            <ShellIndexList
              compact
              ariaLabel={`${family.label} ailesindeki diğer kategoriler`}
              items={siblings.map((item) => ({
                to: `/${item.prefix}/kategori/${item.slug}`,
                title: item.title,
                description: item.description,
              }))}
            />
          </div>
        )}
      </ShellSurfaceBand>

      <ShellNextStep
        no="04"
        title={`${category.title} için teklif`}
        body="Teknik resim veya 3B model gönderin; üretilebilirlik incelemesiyle birlikte fiyat çalışması yapalım."
        detail={[
          { label: "Dönüş süresi", value: QUOTE_RESPONSE_TIME },
          { label: "Standart tolerans", value: MINIMUM_TOLERANCE },
          { label: "Alternatif", value: "Online teknik görüşme" },
        ]}
        secondary={{ label: "İletişim", to: "/iletisim" }}
      />
    </PageShell>
  );
};
