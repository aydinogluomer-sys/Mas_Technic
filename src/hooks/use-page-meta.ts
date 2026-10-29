import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { DEFAULT_DESCRIPTION, DEFAULT_TITLE, SITE_NAME, canonicalUrl } from "@/lib/site";

interface PageMetaOptions {
  title: string;
  description?: string;
  /** A state that must not be indexed (the 404): a `robots` meta is written and the canonical withheld. */
  noindex?: boolean;
}

/* ══════════════════════════════════════════════════════════════════════════
   PAGE META — what a route says about itself

   Title and description, and the tags a crawler or a share scraper reads
   with them: the canonical (this route's own URL — `index.html` used to
   carry the home's, so every inner page declared itself a copy of the
   front), `og:url`, `og:title`, `og:description` and the Twitter pair.
   `og:image` stays the site-wide image set in `index.html`.

   Everything is written into the tags `index.html` already holds, so a
   scraper that runs no script still gets the front page's set; one that
   does (Google) gets this route's. Unmounting restores the front page's
   values, which is also what the panels inherit.
   ══════════════════════════════════════════════════════════════════════════ */

const INDEXABLE = "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1";

function ensure(tag: "meta" | "link", key: "name" | "property" | "rel", id: string) {
  let element = document.head.querySelector<HTMLElement>(`${tag}[${key}="${id}"]`);
  if (!element) {
    element = document.createElement(tag);
    element.setAttribute(key, id);
    document.head.appendChild(element);
  }
  return element;
}

function writeSet(title: string, description: string, url: string | null, robots: string) {
  document.title = title;
  ensure("meta", "name", "description").setAttribute("content", description);
  ensure("meta", "property", "og:title").setAttribute("content", title);
  ensure("meta", "property", "og:description").setAttribute("content", description);
  ensure("meta", "name", "twitter:title").setAttribute("content", title);
  ensure("meta", "name", "twitter:description").setAttribute("content", description);
  ensure("meta", "name", "robots").setAttribute("content", robots);
  if (url) {
    ensure("meta", "property", "og:url").setAttribute("content", url);
    ensure("link", "rel", "canonical").setAttribute("href", url);
  } else {
    document.head.querySelector('link[rel="canonical"]')?.remove();
  }
}

const usePageMeta = ({ title, description, noindex = false }: PageMetaOptions) => {
  const { pathname } = useLocation();

  useEffect(() => {
    writeSet(
      `${title} | ${SITE_NAME}`,
      description ?? DEFAULT_DESCRIPTION,
      noindex ? null : canonicalUrl(pathname),
      noindex ? "noindex, follow" : INDEXABLE,
    );
    return () => writeSet(DEFAULT_TITLE, DEFAULT_DESCRIPTION, canonicalUrl("/"), INDEXABLE);
  }, [title, description, noindex, pathname]);
};

export { usePageMeta };
