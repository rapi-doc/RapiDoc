import { css } from "lit";

// --endpoint-body-left-border-width as a typed <length> (CSS @property), so a value that is not a
// length falls back to 5px rather than to the browser's medium border. @property is ignored inside
// a shadow root, so it is registered here, once per page; there is no CSS in Node (prerender).
if (typeof CSS !== "undefined" && typeof CSS.registerProperty === "function") {
  try {
    CSS.registerProperty({
      name: "--endpoint-body-left-border-width",
      syntax: "<length>",
      inherits: true,
      initialValue: "5px",
    });
  } catch {
    // registered already, by another copy of RapiDoc on the page
  }
}

export default css`
  .only-large-screen {
    display: none;
  }
  .endpoint-head {
    & .path {
      display: flex;
      font-family: var(--font-mono);
      font-size: var(--font-size-small);
      align-items: center;
      overflow-wrap: break-word;
      word-break: break-all;
    }

    & .descr {
      font-size: var(--font-size-small);
      color: var(--muted-foreground);
      font-weight: 400;
      align-items: center;
      overflow-wrap: break-word;
      word-break: break-all;
      display: none;
      margin-inline-start: auto;
      padding-inline-start: 16px;
    }
  }

  .external-docs-box {
    background: var(--muted);
    padding: 2px 8px 8px 8px;
    margin: 8px 0;
    border-radius: min(var(--radius), 0.5rem);
  }

  .external-docs-link {
    font-family: var(--font-mono);
    font-size: var(--font-size-small);
  }

  .external-docs-arrow {
    transform: rotate(270deg) scale(1.5);
    display: inline-block;
    margin-inline-start: 5px;
  }

  .section-expand-collapse-container {
    display: flex;
    justify-content: flex-end;
    gap: 4px;
  }

  /* a block, so it fills the callback box less its indent; width: 100% plus the margin overflowed the box */
  .callback-operation-list {
    margin-inline-start: 16px;
  }

  .callback-operation-item {
    margin-top: 12px;
  }
  /* a callback sits in the request column, too narrow to put its request and response side by side in row layout */
  .callback-operation-item > .expanded-req-resp-container {
    flex-direction: column !important;
  }

  .callback-operation-header {
    display: flex;
    align-items: baseline;
    gap: 8px;
  }

  .callback-method {
    width: 70px;
    border: none;
    margin: 0;
    padding: 0;
    line-height: 20px;
    vertical-align: baseline;
    text-align: start;
  }

  /*
   * Read mode: tag groups and tags. One thin neutral rule above each section. A tag group is a small muted
   * uppercase label (like the sidebar's group headers) that sits directly above its first tag, so the two
   * read as one block under a single rule.
   */
  .read-mode-group,
  .read-mode-tag {
    border-top: 1px solid var(--border);
  }

  .section-gap--read-mode:is(.read-mode-group, .read-mode-tag) {
    padding-top: 24px;
  }

  .section-gap--read-mode.read-mode-group {
    margin-top: 24px;
    padding-bottom: 0;
  }

  .section-gap--read-mode.read-mode-group + .read-mode-tag {
    border-top: none;
    padding-top: 0.5em;
  }

  /* The paged styles (tag, focused): the links between pages, and the lists of tags and operations */
  .tag-top {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 4px 24px;
    margin-bottom: 8px;
    font-size: var(--font-size-small);
  }
  /* Narrow: one above the other, clear of the menu button in the corner */
  @container (max-width: 767px) {
    .tag-top {
      flex-direction: column;
      padding-top: 16px;
      padding-inline: 0 56px;
    }
  }
  .tag-previous {
    color: var(--muted-foreground);
    overflow-wrap: anywhere;
  }
  .tag-previous:hover,
  .tag-previous:focus-visible {
    color: var(--primary-text);
    text-decoration: none;
  }
  .tag-previous .tag-pagination-arrow {
    display: inline-block;
  }
  .tag-parents {
    margin: 0;
    font-size: var(--font-size-small);
    color: var(--muted-foreground);
  }
  .tag-parents a {
    color: inherit;
  }
  .tag-introduction {
    margin-top: 16px;
  }
  .tag-operations-count {
    margin: 12px 0 0;
    font-size: var(--font-size-small);
    color: var(--muted-foreground);
  }
  .tag-operations-method {
    white-space: nowrap;
  }
  .tag-operations-list {
    margin: 16px 0 0;
    padding: 0;
    list-style: none;
    font-size: var(--font-size-regular);
    border-top: 1px solid var(--border);
  }
  .tag-operations-list > li > a,
  .tag-operations-list .tag-list-row {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 2px 12px;
    padding: 8px 4px;
    border-bottom: 1px solid var(--border);
    color: var(--foreground);
    text-decoration: none;
  }
  .tag-operations-list > li > a:hover,
  .tag-operations-list a.tag-list-row:hover {
    background: var(--code-bg);
  }
  .tag-operations-list .method-fg {
    min-width: 56px;
    font-size: var(--font-size-small);
  }
  .tag-operations-path {
    overflow-wrap: anywhere;
  }
  .tag-operations-summary {
    color: var(--muted-foreground);
  }
  .tag-list-children {
    margin: 0;
    margin-inline-start: 8px;
    padding: 0;
    padding-inline-start: 20px;
    list-style: none;
    border-inline-start: 1px solid var(--border);
  }
  /* The line of the tags below the one under the pointer stands out, like in schemas */
  :is(.tag-list-row, .tag-list-markdown):hover ~ .tag-list-children {
    border-inline-start-color: var(--muted-foreground);
  }
  a.tag-list-row:hover .tag-list-name {
    color: var(--primary-text);
  }
  .tag-list-name {
    flex: 1;
    font-weight: 600;
    overflow-wrap: anywhere;
  }
  .tag-list-count {
    font-size: var(--font-size-small);
    color: var(--muted-foreground);
    white-space: nowrap;
  }
  .tag-list-description {
    color: var(--muted-foreground);
  }
  /* Not expanded: the description goes on after the name, and gives way to it */
  .tag-list.one-line {
    & .tag-list-row {
      flex-wrap: nowrap;
      column-gap: 0;
      padding-block: 6px;
      border-bottom-color: color-mix(in srgb, var(--border) 45%, transparent);
    }
    & .tag-list-name,
    & .tag-list-description {
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    & .tag-list-name {
      flex: 0 1 auto;
    }
    & .tag-list-description {
      flex: 1 1 0;
      margin-inline-start: 10px;
    }
    & .tag-list-count {
      margin-inline-start: auto;
      padding-inline-start: 16px;
    }
  }
  .tag-operations-list .tag-list-row.open {
    border-bottom: none;
  }
  .tag-list-markdown {
    padding: 0 4px 12px;
    border-bottom: 1px solid var(--border);
    overflow-x: auto;
  }
  .tag-list-header {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .tag-list-header > .rapidoc-heading.sub-title {
    margin: 0;
  }
  .tag-list-toggle {
    display: inline-flex;
    padding: 6px;
    border: none;
    border-radius: min(var(--radius), 0.5rem);
    background: none;
    color: var(--muted-foreground);
    cursor: pointer;
  }
  .tag-list-toggle:hover {
    background: var(--code-bg);
    color: var(--foreground);
  }
  .tag-list-toggle svg {
    width: 16px;
    height: 16px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .tag-list-description:empty {
    display: none;
  }
  .tag-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin: 16px 0 0;
    padding: 0;
    list-style: none;
    font-size: var(--font-size-small);
  }
  .tag-chips > li {
    flex-grow: 1;
    max-width: 100%;
  }
  /* Takes the free space of the last row, whose chips keep their own width. The margin undoes the gap. */
  .tag-chips::after {
    content: "";
    flex-grow: 1000;
    margin-inline-start: -8px;
  }
  /* Nested tags: a card for each tag of the first level, as many columns as fit */
  .tag-cards {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr));
    gap: 12px;
    margin: 16px 0 0;
    padding: 0;
    list-style: none;
  }
  .tag-card {
    min-width: 0;
    padding: 12px 14px 14px;
    border: 1px solid var(--border);
    border-radius: min(var(--radius), 0.5rem);
  }
  .tag-card-title {
    display: flex;
    align-items: baseline;
    gap: 8px;
    font-weight: 600;
    overflow-wrap: anywhere;
  }
  /* A name that is a link has a dotted line under it: the same color as a name that is not, but a link */
  .tag-card-title a {
    color: var(--foreground);
    text-decoration: underline dotted var(--muted-foreground);
    text-decoration-thickness: 1px;
    text-underline-offset: 4px;
  }
  .tag-card-title a:hover {
    color: var(--primary-text);
    text-decoration-color: currentColor;
  }
  .tag-card-title .tag-chip-count {
    font-weight: 400;
    font-size: var(--font-size-small);
  }
  .tag-card-description {
    display: -webkit-box;
    margin: 4px 0 0;
    overflow: hidden;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    font-size: var(--font-size-small);
    color: var(--muted-foreground);
  }
  .tag-card .tag-chips {
    margin-top: 12px;
  }
  .tag-card .tag-chips > li {
    flex-grow: 0;
  }
  /* A tag's chip is one line of at most 40 characters: a longer name is cut, its parents' names first */
  .tag-chips:not(.tag-chips-columns) > li {
    min-width: 0;
    max-width: min(100%, 40ch);
  }
  .tag-chips:not(.tag-chips-columns) .tag-chip-name {
    display: flex;
    white-space: nowrap;
  }
  .tag-chip-parents,
  .tag-chip-label {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .tag-chip-parents {
    flex: 0 1000 auto;
    min-width: 1.5em;
    color: var(--muted-foreground);
  }
  .tag-chip-separator {
    flex: none;
    white-space: pre;
    color: var(--muted-foreground);
  }
  /* Operations: as many equal columns as fit, each at least 280px. A long name is cut. */
  .tag-chips-columns {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 280px), 1fr));
  }
  .tag-chips-columns::after {
    content: none;
  }
  .tag-chips-columns > li {
    display: flex;
  }
  .tag-chips-columns .tag-chip {
    flex: 1;
    min-width: 0;
  }
  .tag-chip {
    display: flex;
    align-items: baseline;
    gap: 8px;
    padding: 4px 10px;
    border: 1px solid var(--border);
    border-radius: 14px;
    color: var(--foreground);
    text-decoration: none;
  }
  a.tag-chip:hover {
    text-decoration: none;
    background: var(--code-bg);
  }
  .tag-chip:focus-visible {
    outline: 2px solid var(--ring);
    outline-offset: 1px;
  }
  /* A tag looks like one, with a point. Without corner-shape, its corners are round like the others. */
  @supports (corner-start-start-shape: bevel) {
    .tag-shape {
      padding-inline-start: 18px;
      border-radius: 5px;
      border-start-start-radius: 12px 50%;
      border-end-start-radius: 12px 50%;
      corner-start-start-shape: bevel;
      corner-end-start-shape: bevel;
    }
  }
  .tag-chip-name {
    min-width: 0;
    overflow-wrap: anywhere;
  }
  .tag-chips-columns .tag-chip-name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .tag-chip-count {
    color: var(--muted-foreground);
    font-variant-numeric: tabular-nums;
  }
  /* One bar: a quiet "Previous" button and the next page as a card (the same bar RapiDoc Portal draws
     under its guides) */
  /* Two classes: the bar's own padding, not the section's (.section-gap--read-mode), at every width.
     The section's side padding becomes the bar's margin, so it lines up with the text above it. */
  .tag-pagination.section-gap--read-mode {
    display: flex;
    margin: 24px var(--section-padding-inline) 0;
    gap: 4px;
    padding: 4px;
    border-radius: calc(min(var(--radius), 0.5rem) + 4px);
    background: color-mix(in oklab, var(--foreground) 7%, transparent);
  }
  .tag-pagination-link {
    display: flex;
    align-items: center;
    gap: 4px;
    box-sizing: border-box;
    min-height: 56px;
    min-width: 44px;
    padding: 0 12px;
    border: 1px solid transparent;
    border-radius: min(var(--radius), 0.5rem);
    color: var(--muted-foreground);
    font-size: var(--font-size-small);
    font-weight: 500;
    line-height: 1.25;
    text-decoration: none;
    transition: border-color 0.15s, background-color 0.15s;
  }
  .tag-pagination-link:hover,
  .tag-pagination-link:focus-visible {
    background: color-mix(in oklab, var(--foreground) 6%, transparent);
    text-decoration: none;
  }
  .tag-pagination-link.card {
    flex: 1;
    gap: 12px;
    min-width: 0;
    border-color: var(--border);
    background: var(--background);
  }
  .tag-pagination-link.card:hover,
  .tag-pagination-link.card:focus-visible {
    border-color: var(--foreground);
    background: var(--background);
  }
  .tag-pagination-link.next {
    justify-content: flex-end;
    text-align: end;
  }
  .tag-pagination-title {
    min-width: 0;
    overflow: hidden;
    color: var(--foreground);
    font-size: var(--font-size-regular);
    font-weight: 600;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .tag-pagination-divider {
    flex-shrink: 0;
    width: 1px;
    height: 32px;
    background: var(--border);
  }
  .tag-pagination-link > svg {
    flex-shrink: 0;
  }
  @media (max-width: 640px) {
    .tag-pagination-hint,
    .tag-pagination-divider {
      display: none;
    }
    .tag-pagination-link.previous:not(.card) {
      justify-content: center;
      padding: 0;
    }
  }
  [dir='rtl'] .tag-pagination-arrow {
    transform: scaleX(-1);
  }

  .rapidoc-heading.title.tag-group {
    margin: 0;
    font-size: var(--font-size-regular);
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--muted-foreground);
  }

  /* The first operation of a tag has no divider above it (the tag's rule is enough), only space */
  .expanded-endpoint-body[data-first-operation-in-tag='true'] {
    margin-top: 32px;
  }

  .tag-group-description {
    margin-top: 0.5em;
    color: var(--muted-foreground);
  }

  /* The mini element has no padding of its own: a tag's description lines up with the method
     badges below it (the row's left border + 16px row padding) */
  /* show-tags: a tag's name, smaller than the full reference's section headings and lined up with the
     method badges; two classes, to win over the shared .rapidoc-heading:is(h2) sizes */
  .rapidoc-heading.mini-tag-title {
    margin-block: 12px 4px;
    margin-inline: calc(16px + clamp(1px, var(--endpoint-body-left-border-width), 5px)) 16px;
    font-size: var(--h4-font-size);
  }
  .mini-tag-descr {
    padding-block: 0 12px;
    padding-inline: calc(16px + clamp(1px, var(--endpoint-body-left-border-width), 5px)) 16px;
  }
  .m-endpoint {
    border-radius: min(var(--radius), 1rem);
    --method-color: var(--method-default);
  }
  .m-endpoint.expanded {
    margin-bottom: 16px;
  }
  /* View mode: the method-colored stripe on the left of an operation, head and body alike. Its
     width is --endpoint-body-left-border-width, kept between 1px and 5px */
  .m-endpoint > .endpoint-head {
    border-width: 1px;
    border-inline-start-width: clamp(1px, var(--endpoint-body-left-border-width), 5px);
    border-style: solid;
    border-color: transparent;
    border-top-color: var(--border);
    border-radius: min(var(--radius), 1rem);
    display: flex;
    padding: 6px 16px;
    align-items: center;
    cursor: pointer;
  }
  .m-endpoint > .endpoint-head.expanded {
    border-bottom-left-radius: 0;
    border-bottom-right-radius: 0;
  }
  .m-endpoint > .endpoint-head:hover,
  .m-endpoint > .endpoint-head.expanded {
    border-color: var(--method-color, var(--method-default));
    background: color-mix(in srgb, var(--method-color, var(--method-default)) 10%, transparent);
  }
  .m-endpoint > .endpoint-head.put:hover,
  .m-endpoint > .endpoint-head.put.expanded {
    border-color: var(--method-put);
    background: color-mix(in srgb, var(--method-put) 10%, transparent);
  }
  .m-endpoint > .endpoint-head.post:hover,
  .m-endpoint > .endpoint-head.post.expanded {
    border-color: var(--method-post);
    background: color-mix(in srgb, var(--method-post) 10%, transparent);
  }
  .m-endpoint > .endpoint-head.get:hover,
  .m-endpoint > .endpoint-head.get.expanded {
    border-color: var(--method-get);
    background: color-mix(in srgb, var(--method-get) 10%, transparent);
  }
  .m-endpoint > .endpoint-head.delete:hover,
  .m-endpoint > .endpoint-head.delete.expanded {
    border-color: var(--method-delete);
    background: color-mix(in srgb, var(--method-delete) 10%, transparent);
  }

  .m-endpoint > .endpoint-head.head:hover,
  .m-endpoint > .endpoint-head.head.expanded,
  .m-endpoint > .endpoint-head.patch:hover,
  .m-endpoint > .endpoint-head.patch.expanded,
  .m-endpoint > .endpoint-head.options:hover,
  .m-endpoint > .endpoint-head.options.expanded {
    border-color: var(--yellow);
    background: color-mix(in srgb, var(--yellow) 10%, transparent);
  }
  .m-endpoint > .endpoint-head.trace:hover,
  .m-endpoint > .endpoint-head.trace.expanded {
    border-color: var(--pink);
    background: color-mix(in srgb, var(--pink) 10%, transparent);
  }
  .m-endpoint > .endpoint-head.query:hover,
  .m-endpoint > .endpoint-head.query.expanded {
    border-color: var(--purple);
    background: color-mix(in srgb, var(--purple) 10%, transparent);
  }
  .m-endpoint > .endpoint-head.copy:hover,
  .m-endpoint > .endpoint-head.copy.expanded,
  .m-endpoint > .endpoint-head.purge:hover,
  .m-endpoint > .endpoint-head.purge.expanded {
    border-color: var(--method-color, var(--method-default));
    background: color-mix(in srgb, var(--method-color, var(--method-default)) 10%, transparent);
  }

  .m-endpoint > .endpoint-head.deprecated:hover,
  .m-endpoint > .endpoint-head.deprecated.expanded {
    border-color: var(--border);
    filter: opacity(0.6);
  }

  .m-endpoint .endpoint-body {
    flex-wrap: wrap;
    padding: 16px 0px 0 0px;
    border-width: 0px 1px 1px;
    border-inline-start-width: clamp(1px, var(--endpoint-body-left-border-width), 5px);
    border-style: solid;
    border-color: var(--method-color, var(--method-default));
    border-bottom-left-radius: min(var(--radius), 1rem);
    border-bottom-right-radius: min(var(--radius), 1rem);
    box-shadow: 0px 4px 3px -3px rgba(0, 0, 0, 0.15);
  }
  .m-endpoint .endpoint-body.get {
    border-color: var(--method-get);
  }
  .m-endpoint .endpoint-body.post {
    border-color: var(--method-post);
  }
  .m-endpoint .endpoint-body.put {
    border-color: var(--method-put);
  }
  .m-endpoint .endpoint-body.delete {
    border-color: var(--method-delete);
  }
  .m-endpoint .endpoint-body.patch {
    border-color: var(--method-patch);
  }
  .m-endpoint .endpoint-body.head {
    border-color: var(--method-head);
  }
  .m-endpoint .endpoint-body.options {
    border-color: var(--method-options);
  }
  .m-endpoint .endpoint-body.trace {
    border-color: var(--method-trace);
  }
  .m-endpoint .endpoint-body.query {
    border-color: var(--method-query);
  }

  .m-endpoint .endpoint-body.deprecated {
    border-color: var(--border);
    filter: opacity(0.6);
  }

  .endpoint-head .deprecated {
    color: var(--muted-foreground);
    filter: opacity(0.6);
  }

  .summary {
    padding: 8px 8px;
  }
  .summary .title {
    overflow-wrap: anywhere;
  }

  .endpoint-head .method {
    padding: 2px 5px;
    box-sizing: border-box;
    vertical-align: middle;
    font-size: var(--font-size-small);
    height: calc(var(--font-size-small) + 16px);
    line-height: calc(var(--font-size-small) + 8px);
    width: 60px;
    border-radius: var(--radius);
    display: inline-block;
    text-align: center;
    font-weight: bold;
    text-transform: uppercase;
    margin-inline-end: 5px;
    border: 2px solid var(--method-color, var(--method-default));
  }
  .endpoint-head .method.delete {
    border: 2px solid var(--method-delete);
  }
  .endpoint-head .method.put {
    border: 2px solid var(--method-put);
  }
  .endpoint-head .method.post {
    border: 2px solid var(--method-post);
  }
  .endpoint-head .method.get {
    border: 2px solid var(--method-get);
  }
  .endpoint-head .method.get.deprecated {
    border: 2px solid var(--border);
  }
  .endpoint-head .method.head {
    border: 2px solid var(--method-head);
  }
  .endpoint-head .method.patch {
    border: 2px solid var(--method-patch);
  }
  .endpoint-head .method.options {
    border: 2px solid var(--method-options);
  }
  .endpoint-head .method.trace {
    border: 2px solid var(--method-trace);
  }
  .endpoint-head .method.query {
    border: 2px solid var(--method-query);
  }
  .endpoint-head .method.copy {
    border: 2px solid var(--method-default);
  }
  .endpoint-head .method.purge {
    border: 2px solid var(--method-default);
  }

  .head {
    --method-color: var(--method-head);
  }
  .patch {
    --method-color: var(--method-patch);
  }
  .options {
    --method-color: var(--method-options);
  }
  .trace {
    --method-color: var(--method-trace);
  }
  .query {
    --method-color: var(--method-query);
  }
  .put {
    --method-color: var(--method-put);
  }
  .post {
    --method-color: var(--method-post);
  }
  .get {
    --method-color: var(--method-get);
  }
  .delete {
    --method-color: var(--method-delete);
  }
  .copy {
    --method-color: var(--method-default);
  }
  .purge {
    --method-color: var(--method-default);
  }

  /* No flex-wrap: in a wrapping column each line is as wide as its widest content, so stretched
     request/response panels would overflow narrow screens instead of fitting the container. */
  .req-resp-container {
    display: flex;
    margin-top: 16px;
    align-items: stretch;
    flex-direction: column;
    border-top: 1px solid var(--border);
    min-width: 0;
  }

  .expanded-req-resp-container {
    display: flex;
    margin-top: 16px;
    align-items: stretch;
    flex-direction: column;
    border-top: none;
    min-width: 0;
  }

  .request-panel,
  .view-mode-request,
  api-response {
    flex: 1 1 auto;
    min-height: 100px;
    min-width: 0;
    padding: 16px 8px;
    overflow: hidden;
    box-sizing: border-box;
  }

  /* View Mode: dashed bottom divider when in column layout */
  .m-endpoint .request-panel,
  .m-endpoint .view-mode-request {
    display: flex;
    flex-direction: column;
    border-width: 0 0 1px 0;
    border-style: dashed;
    border-color: var(--method-color, var(--primary));
  }

  /* Read & Focused Mode: in column layout there should NOT be any dotted line */
  .expanded-endpoint-body .request-panel,
  .expanded-req-resp-container .request-panel {
    display: flex;
    flex-direction: column;
    border: none;
    border-width: 0;
  }

  /* Explicit method color assignments for View Mode */
  .head .view-mode-request,
  .patch .view-mode-request,
  .options .view-mode-request {
    border-color: var(--yellow);
  }
  .put .view-mode-request {
    border-color: var(--orange);
  }
  .post .view-mode-request {
    border-color: var(--green);
  }
  .get .view-mode-request {
    border-color: var(--blue);
  }
  .delete .view-mode-request {
    border-color: var(--destructive);
  }
  .trace .view-mode-request {
    border-color: var(--pink);
  }
  .query .view-mode-request {
    border-color: var(--purple);
  }
  .copy .view-mode-request,
  .purge .view-mode-request {
    border-color: var(--method-color, var(--method-default));
  }

  @container (min-width: 860px) {
    .only-large-screen {
      display: block;
    }
    .endpoint-head .path {
      font-size: var(--font-size-regular);
    }
    .endpoint-head .descr {
      display: flex;
    }
    .endpoint-head .m-markdown-small,
    .descr .m-markdown-small {
      display: block;
    }
    .req-resp-container,
    .expanded-req-resp-container {
      flex-direction: row;
    }
    :host([layout='column']) .req-resp-container,
    :host([layout='column']) .expanded-req-resp-container,
    .req-resp-container.column-layout,
    .expanded-req-resp-container.column-layout {
      flex-direction: column !important;
    }

    /* Column layout overrides */
    :host([layout='column']) .m-endpoint .request-panel,
    :host([layout='column']) .view-mode-request,
    .m-endpoint .request-panel.column-layout,
    .view-mode-request.column-layout {
      border-width: 0 0 1px 0;
      padding: 16px 8px;
    }
    :host([layout='column']) .expanded-endpoint-body .request-panel,
    :host([layout='column']) .expanded-req-resp-container .request-panel,
    .expanded-endpoint-body .request-panel.column-layout,
    .expanded-req-resp-container .request-panel.column-layout {
      border: none !important;
      border-width: 0 !important;
      padding: 16px 8px;
    }

    :host([layout='row']) .req-resp-container,
    :host([layout='row']) .expanded-req-resp-container,
    .req-resp-container.row-layout,
    .expanded-req-resp-container.row-layout {
      flex-direction: row;
    }
    :host([layout='row']) .request-panel,
    :host([layout='row']) .view-mode-request,
    :host([layout='row']) api-response,
    .req-resp-container.row-layout .request-panel,
    .req-resp-container.row-layout .view-mode-request,
    .req-resp-container.row-layout api-response,
    .expanded-req-resp-container.row-layout .request-panel,
    .expanded-req-resp-container.row-layout .view-mode-request,
    .expanded-req-resp-container.row-layout api-response {
      flex: 1 1 0%;
      min-width: 0;
    }

    /* Row layout divider in View Mode: full accent color */
    :host([layout='row']) .m-endpoint .request-panel.row-layout,
    :host([layout='row']) .view-mode-request.row-layout,
    .m-endpoint .request-panel.row-layout,
    .view-mode-request.row-layout {
      border-width: 0;
      border-inline-end-width: 1px;
      border-style: dashed;
      border-color: var(--method-color, var(--primary));
      padding-block: 16px;
      padding-inline: 8px 20px;
    }

    /* Row layout divider in Read & Focused Mode: light shade of accent color (50% transparency) */
    :host([layout='row']) .expanded-endpoint-body .request-panel.row-layout,
    :host([layout='row']) .expanded-req-resp-container.row-layout .request-panel,
    .expanded-endpoint-body .request-panel.row-layout,
    .expanded-req-resp-container.row-layout .request-panel {
      border-width: 0;
      border-inline-end-width: 1px;
      border-style: dashed;
      border-color: color-mix(in srgb, var(--method-color, var(--primary)) 50%, transparent);
      padding-block: 16px;
      padding-inline: 8px 20px;
    }

    /* Direct 50% opacity overrides for Read / Focused Mode */
    .head .expanded-endpoint-body .request-panel,
    .head .expanded-req-resp-container .request-panel {
      border-color: color-mix(in srgb, var(--yellow) 50%, transparent);
    }
    .patch .expanded-endpoint-body .request-panel,
    .patch .expanded-req-resp-container .request-panel {
      border-color: color-mix(in srgb, var(--yellow) 50%, transparent);
    }
    .options .expanded-endpoint-body .request-panel,
    .options .expanded-req-resp-container .request-panel {
      border-color: color-mix(in srgb, var(--yellow) 50%, transparent);
    }
    .put .expanded-endpoint-body .request-panel,
    .put .expanded-req-resp-container .request-panel {
      border-color: color-mix(in srgb, var(--orange) 50%, transparent);
    }
    .post .expanded-endpoint-body .request-panel,
    .post .expanded-req-resp-container .request-panel {
      border-color: color-mix(in srgb, var(--green) 50%, transparent);
    }
    .get .expanded-endpoint-body .request-panel,
    .get .expanded-req-resp-container .request-panel {
      border-color: color-mix(in srgb, var(--blue) 50%, transparent);
    }
    .delete .expanded-endpoint-body .request-panel,
    .delete .expanded-req-resp-container .request-panel {
      border-color: color-mix(in srgb, var(--destructive) 50%, transparent);
    }
    .trace .expanded-endpoint-body .request-panel,
    .trace .expanded-req-resp-container .request-panel {
      border-color: color-mix(in srgb, var(--pink) 50%, transparent);
    }
    .query .expanded-endpoint-body .request-panel,
    .query .expanded-req-resp-container .request-panel {
      border-color: color-mix(in srgb, var(--purple) 50%, transparent);
    }
    .copy .expanded-endpoint-body .request-panel,
    .copy .expanded-req-resp-container .request-panel,
    .purge .expanded-endpoint-body .request-panel,
    .purge .expanded-req-resp-container .request-panel {
      border-color: color-mix(in srgb, var(--method-color, var(--method-default)) 50%, transparent);
    }

    :host([layout='row']) api-response,
    .req-resp-container.row-layout api-response,
    .expanded-req-resp-container.row-layout api-response {
      padding-block: 16px;
      padding-inline: 20px 8px;
    }
    .summary {
      padding: 8px 16px;
    }
  }
`;
