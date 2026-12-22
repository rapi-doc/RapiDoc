// The published posts of blog/ (no drafts), newest first, for blog-feed.mjs and blog-social.mjs.
// The pages read the same files with utils/blog.ts.

import fs from "node:fs";
import yaml from "yaml";

const DIR = new URL("../blog/", import.meta.url);

/** @param {{ drafts?: boolean }} [options] */
export function readPosts({ drafts = false } = {}) {
  return fs
    .readdirSync(DIR)
    .filter((name) => name.endsWith(".md"))
    .map((name) => {
      const source = fs.readFileSync(new URL(name, DIR), "utf8");
      const frontmatter = source.match(/^---\r?\n([\s\S]*?)\r?\n---/);
      if (!frontmatter) throw new Error(`blog/${name}: no frontmatter`);
      const data = yaml.parse(frontmatter[1]);
      if (Number.isNaN(Date.parse(data.date)))
        throw new Error(`blog/${name}: "date" is not a date (YYYY-MM-DD)`);
      return { ...data, slug: name.replace(/\.md$/, "") };
    })
    .filter((post) => drafts || !post.draft)
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date) || a.slug.localeCompare(b.slug));
}
