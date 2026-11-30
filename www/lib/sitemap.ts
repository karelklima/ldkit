// Canonical URLs of the site's pages, and the sitemap.xml and robots.txt
// that list them for search engines.

import { SITE } from "./links.ts";

/** Absolute canonical URL of the page served at `path`. */
export function canonicalUrl(path: string): string {
  return `${SITE}${path}`;
}

/** sitemap.xml listing the pages served at `paths`, in the given order. */
export function formatSitemap(paths: string[]): string {
  const urls = paths
    .map((path) => `  <url><loc>${canonicalUrl(path)}</loc></url>\n`)
    .join("");
  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls +
    "</urlset>\n"
  );
}

/** robots.txt that allows everything and points to the sitemap. */
export const ROBOTS = `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`;
