import { useLocation, useParams } from "react-router-dom";
import {
  PageShell,
  ShellAction,
  ShellBreadcrumb,
  ShellIndexList,
  ShellNextStep,
  ShellPageHero,
  ShellPlate,
  ShellRun,
  ShellSpecTable,
  ShellSurfaceBand,
  ShellTitleBlock,
} from "@/components/shell";
import { getPageBySlug, getPagesByCategory } from "@/data/servicePages";
import { categoryPages } from "@/data/categoryPages";
import { JsonLdSchema } from "@/components/JsonLdSchema";
import { ShellSheetSet } from "@/components/shell/ShellSheetSet";
import { ShellEnvelope } from "@/components/shell/ShellEnvelope";
import { ShellOpChart } from "@/components/shell/ShellOpChart";
import { envelopesOf } from "@/components/shell/envelope";
import { ShellToleranceBand } from "@/components/shell/ShellToleranceBand";
import { ShellChain, type ShellChainItem } from "@/components/shell/ShellChain";
import { ShellRegister } from "@/components/shell/ShellRegister";
import { usePageMeta } from "@/hooks/use-page-meta";
import { MINIMUM_TOLERANCE, QUOTE_RESPONSE_TIME, isWithheldSpec, publishableSpecValues } from "@/content/claims";
import { coverSizes } from "@/components/BlurImage";
import { PLATE_FULL_WIDTHS, PLATE_IMAGE_HEIGHT, PLATE_POSITION, plateImageFor } from "@/components/shell/plate-images";

/* ══════════════════════════════════════════════════════════════════════════
   SERVICE · CAPABILITY · SECTOR DETAIL

   One component serves `/hizmetler/:slug`, `/kabiliyetler/:slug` and
   `/endustriyel/:slug`. The substance was never the problem — process steps,
   advantages, features, materials, comparison tables, an FAQ, a technical
   specification sheet, related pages — the LANGUAGE was: `bg-card` +
   `hover:shadow-lg` + `hover:-translate-y-1` cards, two circular tinted
   blobs behind two blocks, a teal header bar on the
   spec sheet, and a hero that clipped its own title.

   ── BLOCKER I4 — THE 375 HERO CLIP, CLOSED STRUCTURALLY ──────────────────
   The hero was `<div class="relative h-[320px] md:h-[440px] overflow-hidden">`
   with an `absolute bottom-0 … pb-10` child holding the breadcrumb, the
   eyebrow, the `<h1>` and four spec chips. At 375 that child measured 424px
   inside a 320px box, so its top ~104px — the eyebrow and the WHOLE page
   title — were cut off; and because the block never intersected the viewport,
   its `whileInView` never fired either, so it also sat at `opacity: 0`. A
   second, dependent symptom of a layout defect.

   The repair is not a bigger box and not `opacity: 1`. The title block is now
   in normal flow in its own band and the photograph is a separate plate band
   below it, whose only children are the image and four corner ticks
   (`ShellPlate`). No caption length at any viewport can be clipped by a frame
   that contains no caption. The `<h1>` is a plain, always-visible heading with
   no reveal at all: a page title must not depend on an IntersectionObserver,
   which is I4's real lesson. `e2e/landing/motion-grammar.spec.ts` asserts the
   heading's opacity is monotonic non-decreasing across scroll; a constant 1
   satisfies it by construction rather than by timing.

   The plate's motion is CSS (`shell-moments.css`): the reveal and the
   family signature run on the plate's own view timeline. The framer scale
   settle and the ±60px scroll parallax were removed — a scroll listener and
   a per-frame transform on every detail page, for a drift the signature
   already gives the plate.

   ── BLOCKER B24 — CONTRAST ───────────────────────────────────────────────
   The 28 serious `color-contrast` nodes were the teal `--primary` chrome on
   `bg-card`: the eyebrow, the spec chips, the numbered step badges, the
   feature titles and the sidebar labels. Phase 04 measured the chip at
   4.025:1 against its true composited ancestor `rgb(249,248,245)`. None of
   that chrome exists any more. Every text run on this page now resolves from
   the shell's ink ladder against the graphite ground, which is where the
   ladder's steps were chosen and measured. Ratios are reported from rendered
   pixels in the phase report, not asserted here.

   ── THE GHOST VIDEO IS GONE ──────────────────────────────────────────────
   `/machine-loop.mp4` autoplayed on a loop behind the hero with no pause
   control. Looping motion longer than five seconds with no mechanism to stop
   it is WCAG 2.2.2, and `prefers-reduced-motion` cannot reach an autoplaying
   `<video>` from CSS. It also cost a video request on ~60 routes.

   ── READING AS A SECTOR PAGE (`/endustriyel/*`) ──────────────────────────
   The same bands, framed as the question a sector visitor is actually asking.
   Section titles change ("Bu sektörde ne üretiyoruz", "Sektör kabiliyet
   kaydı", "Sektör akışı"), and the closing index adds the SERVICE families
   the sector's parts are produced with — so a sector page ends in capability
   evidence and a route into it, rather than in more sector links.
   ══════════════════════════════════════════════════════════════════════════ */


/* `signature`: how the family reads its plate (`ShellPlate`) — a service is
   cut along a toolpath, a capability measured by a scan, a sector opened by
   the A-A section. */
const FAMILY = {
  hizmetler: { label: "Hizmetler", rail: { no: "03", label: "HİZMET" }, signature: "toolpath" },
  kabiliyetler: { label: "Kabiliyetler", rail: { no: "04", label: "KABİLİYET" }, signature: "scan" },
  endustriyel: { label: "Endüstriyel", rail: { no: "05", label: "SEKTÖR" }, signature: "section" },
} as const;

/**
 * `features` are authored as `"Başlık — açıklama"` in `servicePages.ts`. The
 * old renderer printed the whole string inside a numbered card, so the title
 * and its explanation carried the same weight. Splitting on the em dash costs
 * nothing and gives the run a real hierarchy; a feature with no dash keeps its
 * whole string as the title.
 */
function splitFeature(feature: string) {
  const parts = feature.split(/\s+—\s+/);
  return parts.length > 1
    ? { title: parts[0], detail: parts.slice(1).join(" — ") }
    : { title: feature };
}

/* A control-stage table read as a chain (M06): the stage is the link, the
   control point its detail, method and frequency its meta, the record it
   leaves its stamp. Columns are found by their headers, not by position. */
function chainFrom(table: { headers: string[]; rows: string[][] }, recordColumn: number): ShellChainItem[] {
  const column = (pattern: RegExp) => table.headers.findIndex((header) => pattern.test(header));
  const detail = column(/Kontrol Noktası/i);
  const method = column(/Yöntem/i);
  const frequency = column(/Sıklık/i);
  return table.rows.map((row) => ({
    title: row[0].replace(/^\d+\.\s*/, ""),
    detail: detail > 0 ? row[detail] : undefined,
    meta: [method, frequency].filter((at) => at > 0).map((at) => row[at]).join(" · ") || undefined,
    stamp: row[recordColumn],
  }));
}

export const ServiceDetail = () => {
  const { slug } = useParams<{ category: string; slug: string }>();
  const { pathname } = useLocation();
  const page = slug ? getPageBySlug(slug) : undefined;

  /* PHASE 07 CORRECTION #1 — F3.
     The not-found branch hard-coded `{ no: "03", label: "HİZMET" }`, so
     `/endustriyel/<unknown>` told the reader it was in the services family.
     These routes carry no `:category` param (`/hizmetler/:slug`,
     `/kabiliyetler/:slug`, `/endustriyel/:slug`), so the family is derived
     from the path — the same derivation `CategoryPage` uses. */
  const pathFamily: keyof typeof FAMILY = pathname.startsWith("/kabiliyetler")
    ? "kabiliyetler"
    : pathname.startsWith("/endustriyel")
      ? "endustriyel"
      : "hizmetler";

  /* And the title: an unknown slug fell back to the SITE DEFAULT, which reads
     to a crawler and to a tab strip as though the page had resolved.
     `usePageMeta` cannot be called conditionally, so the found branch gets a
     real title too — an improvement, and the reason the argument is computed
     rather than the hook skipped. */
  usePageMeta(
    page
      ? { title: page.title, description: page.description }
      : {
          title: `${FAMILY[pathFamily].label} — sayfa bulunamadı`,
          description:
            "Aradığınız kayıt bulunamadı. Hizmet ve sektör başlıklarına ana sayfadan ulaşabilirsiniz.",
        },
  );


  if (!page) {
    /* F3: one `<h1>`, from the same primitive the found branch uses. The
       string is not "Sayfa Bulunamadı", so the anchored canonical-route check
       in `e2e/shared-shell-accessibility.spec.ts` keeps its full strength —
       the earlier fix changed the ELEMENT to avoid that check when it only
       ever needed to change the STRING. */
    const notFoundFamily = FAMILY[pathFamily];
    return (
      <PageShell surface="graphite" rail={notFoundFamily.rail}>
        <ShellPageHero
          no="01"
          label={notFoundFamily.rail.label}
          crumb={
            <ShellBreadcrumb
              trail={[{ label: "Ana sayfa", to: "/" }, { label: notFoundFamily.label }]}
            />
          }
          eyebrow="KAYIT YOK"
          title="Bu sayfa kaydı bulunamadı"
          lede="Bağlantı değişmiş olabilir. Aşağıdaki başlıklardan devam edebilirsiniz."
          actions={<ShellAction to="/" variant="ghost">Ana sayfa</ShellAction>}
        />
        <ShellSurfaceBand
          no="02"
          label={notFoundFamily.rail.label}
          ariaLabel={`${notFoundFamily.label} kategorileri`}
        >
          <div className="shell-span-full">
            <ShellIndexList
              compact
              ariaLabel={`${notFoundFamily.label} kategorileri`}
              items={categoryPages
                .filter((item) => item.prefix === pathFamily)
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

  const family = FAMILY[page.category];
  const isSector = page.category === "endustriyel";
  const related = getPagesByCategory(page.category).filter((item) => item.slug !== page.slug);
  const parent = categoryPages.find((category) =>
    category.prefix === page.category
    && category.links.some((link) => link.path === `/${page.category}/${page.slug}`));
  const serviceFamilies = categoryPages.filter((category) => category.prefix === "hizmetler");
  /* The page prints its whole specification sheet, minus every class §0/§D
     withholds (`isWithheldSpec`): the decision is the ledger's, not the view's. */
  const specs = (page.technicalSpecs ?? []).filter((spec) => !isWithheldSpec(spec));
  const materialRows = page.materials ?? [];
  /* The work envelopes this page publishes in its own spec rows (M03/M08). */
  const envelopes = envelopesOf(specs);
  const heroImage = plateImageFor(page.heroImage, page.category);

  /* Band numbers are assigned in render order, so a page without comparison
     tables does not leave a hole in the sheet numbering. JSX evaluates its
     children in source order and `&&` short-circuits before the call. */
  let band = 0;
  const no = () => String(++band).padStart(2, "0");

  return (
    <PageShell surface="graphite" rail={family.rail} className="shell-skim">
      <JsonLdSchema
        type="service"
        name={page.title}
        description={page.description}
        category={page.categoryLabel}
        faq={page.faq}
      />

      <ShellPageHero
        no={no()}
        label={family.rail.label}
        crumb={
          <ShellBreadcrumb
            trail={[
              { label: "Ana sayfa", to: "/" },
              { label: family.label },
              ...(parent
                ? [{ label: parent.title, to: `/${parent.prefix}/kategori/${parent.slug}` }]
                : []),
              { label: page.title },
            ]}
          />
        }
        eyebrow={page.categoryLabel}
        title={page.title}
        lede={page.description}
        meta={specs.slice(0, 4).map((spec) => ({
          label: spec.label,
          value: spec.value,
        }))}
        actions={
          <>
            <ShellAction to="/teklif-al" variant="primary">Teklif Al</ShellAction>
            <ShellAction to="/iletisim" variant="ghost">Teknik görüşme</ShellAction>
          </>
        }
      />

      <ShellSurfaceBand no={no()} label="TANIM" labelledBy="detay-tanim" className="shell-opens-plate">
        <div className="shell-span-full">
          <ShellPlate
            plate={`PLAKA · ${page.title.toLocaleUpperCase("tr")}`}
            caption={page.categoryLabel}
            signature={family.signature}
            media={
              /* PHASE 10-3 — `alt=""`, not `alt={page.title}`. The plate sits
                 directly under the `<h1>` that carries `page.title`, and the
                 figcaption prints it a second time in the plate designation;
                 a third reading of the same words was the "title, twice"
                 failure. What the picture shows is the page's own subject
                 (the milling spindle under "CNC Frezeleme", the caliper under
                 "Tolerans ve Hassasiyet", the sector's own part under each
                 sector) — decorative under the Phase 10-3 rule either way.
                 `reports/10/alt-text.md` lists all 48 routes. */
              <img
                src={heroImage.src}
                srcSet={heroImage.srcSet}
                sizes={coverSizes(heroImage.width / heroImage.height, PLATE_IMAGE_HEIGHT, PLATE_FULL_WIDTHS)}
                width={heroImage.width}
                height={heroImage.height}
                alt=""
                loading="eager"
                decoding="async"
                style={{ objectPosition: page.heroImage ? PLATE_POSITION[page.heroImage] : undefined }}
              />
            }
          />
        </div>

        <div className="shell-span-read shell-stack">
          <ShellTitleBlock
            id="detay-tanim"

            title={isSector ? "Bu sektörde ne üretiyoruz" : "Kapsam"}
          />
          <div className="shell-prose" data-lead>
            {page.content.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
          </div>
        </div>

        {page.advantages && page.advantages.length > 0 && (
          <div className="shell-span-note shell-stack" data-gap="sm">
            <p className="shell-eyebrow">{isSector ? "Sektöre uygunluk" : "Öne çıkan"}</p>
            <ul className="shell-detail-list">
              {page.advantages.map((advantage) => <li key={advantage}>{advantage}</li>)}
            </ul>
          </div>
        )}
      </ShellSurfaceBand>

      {((page.features && page.features.length > 0)
        || specs.length > 0) && (
        <ShellSurfaceBand no={no()} label="KABİLİYET" tone="paper" labelledBy="detay-kabiliyet">
          <div className="shell-doc">
            <div className="shell-doc-main">
              <ShellTitleBlock
                id="detay-kabiliyet"
                title={isSector ? "Sektör kabiliyet kaydı" : "Kabiliyet kaydı"}
                standfirst={
                  isSector
                    ? "Bu sektörün parçalarında hangi kabiliyetin devreye girdiği ve neyin kayda geçtiği."
                    : "Hizmetin kapsadığı kabiliyetler ve çalışma aralıkları."
                }
              />
              {/* M07: a sector's capability lines are the register of what
                  that sector asks, each one addable to the quote's note. */}
              {page.features && page.features.length > 0 && (isSector ? (
                <ShellRegister sector={page.title} items={page.features.map(splitFeature)} />
              ) : (
                <ShellRun
                  ariaLabel={`${page.title} kabiliyetleri`}
                  items={page.features.map(splitFeature)}
                />
              ))}
            </div>

            {specs.length > 0 && (
              <div className="shell-doc-aside" data-sticky>
                <ShellSpecTable
                  caption="Teknik kayıt"
                  headers={["Başlık", "Değer"]}
                  rows={specs.map((spec) => [spec.label, spec.value])}
                  rowKey={(_, index) => specs[index].label}
                />
                <ShellAction to="/teklif-al" variant="primary" full>Teklif Al</ShellAction>
              </div>
            )}
          </div>
          {envelopes.length > 0 && (
            <div className="shell-span-full">
              <ShellEnvelope envelopes={envelopes} title={page.title} />
            </div>
          )}
        </ShellSurfaceBand>
      )}

      {page.processSteps && page.processSteps.length > 0 && (
        <ShellSurfaceBand no={no()} label="SÜREÇ" labelledBy="detay-surec">
          <div className="shell-span-read">
            <ShellTitleBlock
              id="detay-surec"

              title={isSector ? "Sektör akışı" : "Süreç akışı"}
              standfirst={`Sıra sabittir; içerik parçaya göre yazılır. Standart çalışma aralığımız ${MINIMUM_TOLERANCE}.`}
            />
          </div>
          {/* Hizmetler read their steps as an operation chart on the datum
              (M04); the other families keep the drawn run. */}
          {page.category === "hizmetler" ? (
            <div className="shell-span-full">
              <ShellOpChart steps={page.processSteps} ariaLabel={`${page.title} süreç adımları`} />
            </div>
          ) : (
            <ShellRun
              flow
              ariaLabel={`${page.title} süreç adımları`}
              items={page.processSteps.map((step) => ({ title: step }))}
            />
          )}
        </ShellSurfaceBand>
      )}

      {page.materials && page.materials.length > 0 && (
        <ShellSurfaceBand no={no()} label="MALZEME" tone="paper" labelledBy="detay-malzeme">
          <div className="shell-span-read">
            <ShellTitleBlock
              id="detay-malzeme"

              title="İşlenebilir malzemeler"
              standfirst="Bu sayfada sık kullanılan malzemeler. Ailenin tamamı malzeme kaydındadır."
            />
          </div>
          {/* R3-1's SURFACE, AND THE TRACK IS THE FIX — PHASE 08 CORRECTION #5.

              `.shell-stack` is `display: grid` with an IMPLICIT column, so the
              track is `auto` and its automatic minimum is the widest item's
              min-content. `figure.shell-table`'s min-content is the table's —
              unbreakable material codes and property strings — so the figure
              grew PAST the wrapper it was given. `.shell-table-scroll`'s
              `overflow-x: auto` then had nothing to do (its box was already as
              wide as its content), `useScrollableRegionAccess` grants a
              tabindex only `if (isScrollable(element))` and granted nothing,
              and the last column was unreachable by touch, by keyboard and by
              a forced `scrollLeft`. Naming the track `minmax(0, 1fr)` — the
              same declaration `shell.css:1553` already uses for
              `.shell-form-row` — lets it shrink to the column and hands the
              overflow back to the scroll region that exists to take it.

              WHAT THIS WAS MEASURED TO BE, against the preview build over 76
              routes x 7 viewports: NOT one route at 320. This wrapper failed
              on SEVEN service routes, and on two of them at 375 and 390 as
              well. Track vs. the 278px column at 320 — cnc-frezeleme 295.078,
              cnc-tornalama 358 (also 375/390), anodizasyon 313.938,
              derin-delik-raybalama 306.156, hassas-mikro-isleme 305.281,
              malzeme-kutuphanesi 351.844 (also 375/390), havacilik-uzay
              295.078. After: 278 / 333 / 348, scroll region live, tabindex 0.

              WHY NOT `.shell-stack > * { min-width: 0 }` IN shell.css, which
              C4's comment proposed and which I measured as SAFE (375 records:
              it moved geometry only inside the defective figures, and nothing
              at all at 768/844/1280/1440 or on any golden surface)? Because
              `e2e/qa-p08-scroll-region-reach.spec.ts`'s live control restores
              the pre-C4 `shell-stack` markup on `/cerez-politikasi` and
              REQUIRES the guard to go red on it. Fixing the class makes R2-1
              impossible to express, the control goes green, and the guard
              fails — measured: `containerClientWidth` 276 against
              `scrollWidth` 584, `forcedScrollLeft` 308, `tabindex="0"`, zero
              problems where the control demands one. The class-level fix is
              correct and cannot land while that control stands; it belongs
              with whoever owns the spec.

              Watched by that same guard, and by `KabiliyetProfilDetay.tsx`,
              which carried the identical defect. */}
          <div className="shell-span-full shell-stack grid-cols-[minmax(0,1fr)]" data-gap="sm">
            <ShellSpecTable
              caption={`${page.title} — malzeme kaydı`}
              headers={["Malzeme", "Kalite", "Özellik"]}
              numericFrom={99}
              rows={page.materials.map((material) => [
                material.name,
                material.grade,
                material.properties,
              ])}
              rowKey={(_, index) => `${materialRows[index].name}-${index}`}
            />
            <ShellAction to="/malzemeler" variant="quiet">Malzeme kaydının tamamı</ShellAction>
          </div>
        </ShellSurfaceBand>
      )}

      {page.comparisonTables && page.comparisonTables.length > 0 && (
        <ShellSurfaceBand no={no()} label="KARŞILAŞTIRMA" labelledBy="detay-karsilastirma">
          <div className="shell-span-read">
            <ShellTitleBlock
              id="detay-karsilastirma"

              title="Teknik karşılaştırma"
              standfirst="Seçenekler yan yana; hangisinin hangi koşulda anlamlı olduğu tabloların kendi notlarında."
            />
          </div>
          {page.comparisonTables.map((table, index) => {
            /* M05: the ISO 2768 class table becomes the tolerance instrument.
               M06: a table that names the record each stage leaves gets the
               control chain drawn over it; the table stays the record. */
            const isIso = /ISO 2768/.test(table.headers[0] ?? "");
            const recordColumn = table.headers.findIndex((header) => /Bıraktığı Kayıt/i.test(header));
            return (
              <div className="shell-span-full" key={table.title}>
                {isIso ? (
                  <ShellToleranceBand table={table} standard={MINIMUM_TOLERANCE} />
                ) : (
                  <>
                    {recordColumn > 0 && <ShellChain decorative items={chainFrom(table, recordColumn)} />}
                    <ShellSpecTable
                      caption={table.title}
                      note={table.description}
                      headers={table.headers}
                      rows={table.rows}
                      highlight={table.highlight}
                      rowKey={(_, rowIndex) => `${index}-${rowIndex}`}
                      compare
                    />
                  </>
                )}
              </div>
            );
          })}
        </ShellSurfaceBand>
      )}

      {page.faq && page.faq.length > 0 && (
        <ShellSurfaceBand no={no()} label="SORULAR" tone="paper" labelledBy="detay-sorular">
          <div className="shell-span-read">
            <ShellTitleBlock id="detay-sorular" title="Sık sorulan sorular" />
          </div>
          <div className="shell-span-full">
            <div className="shell-faq">
              {page.faq.map((item) => (
                <details className="shell-faq-item" key={item.question}>
                  <summary>{item.question}</summary>
                  <div className="shell-faq-answer"><p>{item.answer}</p></div>
                </details>
              ))}
            </div>
          </div>
        </ShellSurfaceBand>
      )}

      <ShellSurfaceBand no={no()} label="İLGİLİ" labelledBy="detay-ilgili">
        <div className="shell-span-read">
          <ShellTitleBlock
            id="detay-ilgili"

            title={isSector ? "Bu sektörün yakınındaki sayfalar" : "İlgili sayfalar"}
            standfirst={
              isSector
                ? "Aynı sektör ailesindeki diğer başlıklar ve bu parçaların üretildiği hizmet aileleri."
                : "Aynı aileden, birlikte sorulan başlıklar."
            }
          />
        </div>
        {/* The family's sheets around this one (M01): the order and numbers
            the route curtain and the header print. */}
        <div className="shell-span-full">
          <ShellSheetSet />
        </div>
        {related.length > 0 && (
          <div className="shell-span-full">
            <ShellIndexList
              compact
              ariaLabel={`${family.label} ailesindeki diğer sayfalar`}
              items={related.slice(0, 8).map((item) => ({
                to: `/${item.category}/${item.slug}`,
                eyebrow: item.categoryLabel,
                title: item.title,
                description: item.description,
                meta: publishableSpecValues(item.technicalSpecs, 2),
              }))}
            />
          </div>
        )}
        {isSector && (
          /* Same `shell-span-full shell-stack` shape as the malzeme-kaydı
             wrapper above, WITHOUT its `minmax(0, 1fr)` track — deliberately.
             Measured inside its column at every width
             (278/333/348/710/786/1214/1374) because an index list wraps and
             has no min-content floor a table has. It is left alone so the
             track override stays where a measurement put it; if a child ever
             stops wrapping, the guard
             (`e2e/qa-p08-scroll-region-reach.spec.ts`) only walks tables, so
             this one would need its own measurement. */
          <div className="shell-span-full shell-stack" data-gap="sm">
            <p className="shell-eyebrow">Bu parçalar hangi hizmetlerle üretiliyor</p>
            <ShellIndexList
              compact
              ariaLabel="Hizmet aileleri"
              items={serviceFamilies.map((category) => ({
                to: `/${category.prefix}/kategori/${category.slug}`,
                title: category.title,
                description: category.description,
              }))}
            />
          </div>
        )}
      </ShellSurfaceBand>

      <ShellNextStep
        no={no()}
        title={`${page.title} için teklif`}
        /* The title is NOT lower-cased. `toLocaleLowerCase("tr")` turned
           "CNC Frezeleme" into "cnc frezeleme" mid-sentence, which reads as a
           typo for an acronym and is wrong for every page whose title carries
           one (CNC, QR, DFM, NDT). */
        body={`Teknik resim veya 3B model gönderin; ${page.title} kapsamında üretilebilirlik incelemesiyle birlikte fiyat çalışması yapalım.`}
        detail={[
          { label: "Dönüş süresi", value: QUOTE_RESPONSE_TIME },
          { label: "Standart tolerans", value: MINIMUM_TOLERANCE },
          { label: family.label, value: page.categoryLabel },
        ]}
        secondary={{ label: "Teknik görüşme", to: "/iletisim" }}
      />
    </PageShell>
  );
};

