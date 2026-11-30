import { expect, test } from "vite-plus/test";

import { canonicalUrl, formatSitemap, ROBOTS } from "./sitemap.ts";

test("canonicalUrl is the absolute URL of the page", () => {
  expect(canonicalUrl("/docs/components/lens")).toBe(
    "https://ldkit.io/docs/components/lens",
  );
  expect(canonicalUrl("/")).toBe("https://ldkit.io/");
});

test("formatSitemap lists the pages", () => {
  expect(formatSitemap(["/", "/docs/components/lens", "/api/mod/Lens/"])).toBe(
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
      "  <url><loc>https://ldkit.io/</loc></url>\n" +
      "  <url><loc>https://ldkit.io/docs/components/lens</loc></url>\n" +
      "  <url><loc>https://ldkit.io/api/mod/Lens/</loc></url>\n" +
      "</urlset>\n",
  );
});

test("robots.txt points to the sitemap", () => {
  expect(ROBOTS).toContain("Sitemap: https://ldkit.io/sitemap.xml");
});
