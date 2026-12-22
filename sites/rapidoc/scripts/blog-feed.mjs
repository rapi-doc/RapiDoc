/**
 * Writes public/blog/rss.xml, the feed of the blog (/blog/rss.xml), from the posts in blog/. A portal's
 * pages/ are .astro files only, which can't be an XML file, so the feed is generated before every preview
 * and build of this site (`dev:rapidoc-site`, `build:rapidoc-site`), and is not in git.
 *
 *   node sites/rapidoc/scripts/blog-feed.mjs
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readPosts } from "./blog-posts.mjs";

const SITE = "https://rapidocui.com";
const outFile = fileURLToPath(new URL("../public/blog/rss.xml", import.meta.url));

const ENTITIES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
const escape = (text) => String(text).replace(/[&<>"]/g, (c) => ENTITIES[c]);

const items = readPosts().map((post) => {
  const url = `${SITE}/blog/${post.slug}/`;
  return `    <item>
      <title>${escape(post.title)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <pubDate>${new Date(post.date).toUTCString()}</pubDate>
      <dc:creator>${escape(post.author)}</dc:creator>
      <description>${escape(post.description)}</description>
    </item>`;
});

const feed = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>RapiDoc Blog</title>
    <link>${SITE}/blog/</link>
    <atom:link href="${SITE}/blog/rss.xml" rel="self" type="application/rss+xml" />
    <description>Guides and notes on OpenAPI, Arazzo and the RapiDoc tools.</description>
    <language>en</language>
${items.join("\n")}
  </channel>
</rss>
`;

fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, feed, "utf8");
console.log(`blog-feed: ${items.length} post(s) in ${outFile}`);
