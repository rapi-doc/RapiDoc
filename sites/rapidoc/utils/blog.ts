// The posts of the blog (blog/<slug>.md, one Markdown file each): what /blog and /blog/<slug> show.
// The feed and the sharing images read the same files with scripts/blog-posts.mjs.
import type { MarkdownInstance } from 'astro';

export interface PostFrontmatter {
  title: string;
  /** One or two sentences: the card on /blog, the feed and link previews */
  description: string;
  /** Publication date, YYYY-MM-DD */
  date: string;
  /** Set when a published post changes in a way readers should know about, YYYY-MM-DD */
  updated?: string;
  author: string;
  /** Who the author is to RapiDoc, shown under the name: readers should know */
  authorBio: string;
  authorUrl?: string;
  /** true: shown by `npm run dev:rapidoc-site`, left out of the build and the feed */
  draft?: boolean;
}

export interface Post extends PostFrontmatter {
  slug: string;
  href: string;
  /** The 1200x630 sharing image (scripts/blog-social.mjs) */
  image: string;
  Content: MarkdownInstance<PostFrontmatter>['Content'];
}

const files = import.meta.glob<MarkdownInstance<PostFrontmatter>>('../blog/*.md', { eager: true });

/** Newest first */
export const posts: Post[] = Object.entries(files)
  .map(([file, { frontmatter, Content }]) => {
    const slug = file.split('/').pop()!.replace(/\.md$/, '');
    for (const key of ['title', 'description', 'date', 'author', 'authorBio'] as const)
      if (!frontmatter[key]) throw new Error(`blog/${slug}.md: "${key}" is missing in the frontmatter`);
    return {
      ...frontmatter,
      date: isoDate(frontmatter.date),
      updated: frontmatter.updated && isoDate(frontmatter.updated),
      slug,
      href: `/blog/${slug}/`,
      image: `/assets/images/blog/${slug}-social.png`,
      Content,
    };
  })
  .filter((post) => !post.draft || import.meta.env.DEV)
  .sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));

// YAML reads an unquoted date as a Date
function isoDate(value: string | Date): string {
  return new Date(value).toISOString().slice(0, 10);
}

export const formatDate = (date: string) =>
  new Date(date).toLocaleDateString('en-US', { dateStyle: 'long', timeZone: 'UTC' });
