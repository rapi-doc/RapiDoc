/**
 * The Phosphor icons of a file tree (FileTree.astro), in place of the ones Starlight picks. Few kinds, so the names
 * stand out: a folder, a page, code or data, settings, an image, and a plain file for the rest.
 */
const KINDS = [
  [/^\.git/, "git-branch"],
  [/^\.env|\.config\.\w+$|^\.[\w-]+rc(\.\w+)?$|\.(toml|ini|conf)$/, "gear-six"],
  [/(^|[-.])lock(\.\w+)?$|\.(pem|key|crt)$/, "file-lock"],
  [/\.(md|mdx|mdoc|markdown|txt|pdf|docx?)$|^(readme|license|changelog)$/, "file-text"],
  [/\.(png|jpe?g|gif|svg|webp|avif|ico)$/, "file-image"],
  [/\.(zip|t?gz|tar)$/, "file-zip"],
  [
    /\.(ya?ml|json[c5]?|[cm]?[jt]sx?|astro|vue|svelte|html?|css|scss|sh|py|rb|go|rs|java|kt|cs|php|swift|sql|xml|graphql|proto)$/,
    "file-code",
  ],
];

/** @param {string} name - A file or folder, a folder's ending in a slash */
export function fileTreeIcon(name) {
  if (name.endsWith("/")) return "folder";
  const file = name.toLowerCase().split("/").pop();
  return KINDS.find(([pattern]) => pattern.test(file))?.[1] ?? "file";
}

/**
 * Starlight's file tree with each icon's drawing replaced. An icon's <span> comes right before the entry's name,
 * which can be bold or a link. The "…" of an entry that stands for more files becomes three dots that can be seen;
 * its text stays for screen readers.
 *
 * @param {string} html
 * @param {(icon: string, weight?: "bold") => string} draw - The markup inside the <svg> of a Phosphor icon (256 × 256)
 */
export function withPhosphorIcons(html, draw) {
  const withIcons = html.replace(
    /<svg[^>]*class="tree-icon"[^>]*>[\s\S]*?<\/svg>((?:<\/span>)?)([\s\S]*?)(?=<\/span>)/g,
    (_, close, label, offset) => {
      const name = label.replace(/<[^>]*>/g, "").trim();
      // A folder can be written without its slash: its entry is then the summary of a <details>
      const folder = html.slice(html.lastIndexOf("<li", offset), offset).includes("<summary");
      const icon = fileTreeIcon(folder && !name.endsWith("/") ? `${name}/` : name);
      return `<svg width="16" height="16" class="tree-icon" aria-hidden="true" viewBox="0 0 256 256" data-icon="${icon}">${draw(icon)}</svg>${close}${label}`;
    },
  );
  return withIcons.replace(
    /(<li class="file empty">(?:\s*<(?!li)[^>]*>)*\s*)(…|\.{3})/g,
    (_, start, dots) =>
      `${start}<span class="sr-only">${dots}</span><svg class="portal-tree-more" aria-hidden="true" viewBox="0 0 256 256">${draw("dots-three", "bold")}</svg>`,
  );
}
