import { css } from "lit";

export default css`
  rapi-doc:not(:defined) {
    display: none;
  }
  :host {
    all: initial;
    /* Grayscale smoothing on macOS: thinner, crisper strokes than the system default, which thickens text
       (light-on-dark most of all). Set after the reset; inherited by nested shadow roots and popovers. */
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
    display: flex;
    flex-direction: column;
    min-width: 360px;
    width: 100%;
    height: 100%;
    margin: 0;
    padding: 0;
    overflow: hidden;
    letter-spacing: normal;
    color: var(--foreground);
    background: var(--background);
    font-family: var(--font-sans);
    container-type: inline-size;
  }
  :where(button, input[type='checkbox'], [tabindex='0']):focus-visible {
    box-shadow: var(--focus-shadow);
  }
  :where(input[type='text'], input[type='password'], select, textarea):focus-visible {
    border-color: var(--primary);
  }
  .body {
    position: relative;
    display: flex;
    height: 100%;
    width: 100%;
    overflow: hidden;
    background: var(--background);
  }
  .main-content {
    margin: 0;
    padding: 0;
    display: block;
    flex: 1;
    height: 100%;
    overflow-y: auto;
    overflow-x: hidden;
    scrollbar-width: thin;
    scrollbar-color: var(--border) transparent;
    container-type: inline-size;
  }

  :host([auto-height]:not([auto-height='false'])) {
    height: auto;
    overflow: visible;
  }
  :host([auto-height]:not([auto-height='false'])) .body {
    height: auto;
    overflow: visible;
  }
  :host([auto-height]:not([auto-height='false'])) .main-content {
    height: auto;
    overflow: visible;
  }

  .main-content-inner--view-mode {
    padding: 0 8px;
  }

  .main-content-inner--read-mode {
    padding: 0 8px;
    padding-bottom: min(70vh, 600px);
  }
  /* Less than read: the previous and next links come first */
  .main-content-inner--tag-mode {
    padding: 0 8px;
    padding-bottom: min(40vh, 320px);
  }
  .main-content::-webkit-scrollbar {
    width: 8px;
    height: 8px;
  }
  .main-content::-webkit-scrollbar-track {
    background: transparent;
  }
  .main-content::-webkit-scrollbar-thumb {
    background: var(--border);
  }

  .section-gap.section-tag {
    border-bottom: 1px solid var(--border);
  }
  .section-gap,
  .section-gap--focused-mode,
  .section-gap--read-mode {
    /* The sections' side padding, for what draws its own box inside it (the previous and next bar) */
    --section-padding-inline: 4px;
    padding: 0px 4px;
    scroll-margin-top: var(--scroll-margin-top);
  }

  :host([auto-height]:not([auto-height='false'])) .main-content-inner--read-mode,
  :host([auto-height]:not([auto-height='false'])) .main-content-inner--tag-mode {
    padding-bottom: 40px;
  }
  .section-tag-header {
    position: relative;
    cursor: n-resize;
    padding: 12px 0;
  }
  .collapsed .section-tag-header:hover {
    cursor: s-resize;
  }

  .section-tag-header:hover {
    background-image: linear-gradient(to right, rgba(0, 0, 0, 0), var(--border), rgba(0, 0, 0, 0));
  }

  .section-tag-header:hover::after {
    position: absolute;
    margin-inline-start: -24px;
    font-size: 20px;
    top: calc(50% - 14px);
    color: var(--primary);
    content: '⬆';
  }

  .collapsed .section-tag-header::after {
    position: absolute;
    margin-inline-start: -24px;
    font-size: 20px;
    top: calc(50% - 14px);
    color: var(--border);
    content: '⬇';
  }
  .collapsed .section-tag-header:hover::after {
    color: var(--primary);
  }

  .collapsed .section-tag-body {
    display: none;
  }

  .section-gap.section-tag-group {
    border-bottom: 2px solid var(--border);
    margin-top: 24px;
    margin-bottom: 8px;
  }
  .section-tag-group-header {
    position: relative;
    cursor: pointer;
    padding: 16px 0 8px 0;
    display: flex;
    align-items: center;
    justify-content: space-between;
    user-select: none;
  }
  .section-tag-group-header:hover {
    background-image: linear-gradient(to right, rgba(0, 0, 0, 0), var(--border), rgba(0, 0, 0, 0));
  }
  .section-tag-group.collapsed .section-tag-group-body {
    display: none;
  }
  .section-tag-group-body {
    padding-inline-start: 12px;
    border-inline-start: 2px solid var(--border);
    margin-inline-start: 4px;
  }
  .section-tag-group-icon {
    font-size: 14px;
    color: var(--muted-foreground);
    width: 16px;
    height: 16px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }
  .section-tag-group-icon::after {
    content: '';
    width: 14px;
    height: 14px;
    display: inline-block;
    background-color: currentColor;
    -webkit-mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='black' stroke-width='1.75' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M4 6l4 4 4-4'/%3E%3C/svg%3E");
    mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='black' stroke-width='1.75' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M4 6l4 4 4-4'/%3E%3C/svg%3E");
    -webkit-mask-size: 14px 14px;
    mask-size: 14px 14px;
    -webkit-mask-repeat: no-repeat;
    mask-repeat: no-repeat;
    -webkit-mask-position: center;
    mask-position: center;
    transition: transform 0.2s ease-out 0s;
    transform-origin: center;
  }
  .section-tag-group.collapsed .section-tag-group-icon::after {
    transform: rotate(-90deg);
  }
  ::slotted([slot='fixed-header']) {
    padding: 4px 12px;
    max-height: 40px;
    overflow: hidden;
    background: var(--background);
    color: var(--foreground);
    text-align: center;
  }
  ::slotted([slot='logo']) {
    height: 36px;
    width: auto;
    object-fit: contain;
    margin-inline-start: 5px;
  }
  .only-large-screen-flex,
  .only-large-screen {
    display: none;
  }
  .main-header {
    background: var(--background);
    color: var(--foreground);
    padding: 8px 4px;
    min-height: 48px;
  }
  .main-header-controls {
    margin: 0 8px;
    display: flex;
    flex: 1;
    align-items: center;
  }
  .header-title {
    font-size: calc(var(--font-size-regular) + 8px);
    padding: 0 8px;
  }
  input.header-input {
    background: var(--input-background);
    color: var(--foreground);
    border: 1px solid var(--border);
    flex: 1;
    padding-inline-end: 24px;
    border-radius: var(--radius);
  }
  input.header-input::placeholder {
    opacity: 0.4;
  }
  /* No browser history list (autocomplete="off"); and if a browser fills the box anyway, keep its
     own colors instead of the light autofill background */
  input.header-input:autofill,
  input.header-input:-webkit-autofill {
    -webkit-text-fill-color: var(--foreground);
    caret-color: var(--foreground);
    box-shadow: 0 0 0 100vmax var(--input-background) inset;
    transition: background-color 9999s;
  }
  .loader {
    margin: 16px auto 16px auto;
    border: 4px solid var(--muted);
    border-radius: 50%;
    border-top: 4px solid var(--primary);
    width: 36px;
    height: 36px;
    animation: spin 2s linear infinite;
  }
  .expanded-endpoint-body {
    position: relative;
    padding: 6px 0px;
    /* A schema table in the Components section has no request panel around it.
       Without a width it can shrink to, the description column is squeezed out
       while the same table inside an operation keeps it (#1076). */
    min-width: 0;
  }
  .expanded-endpoint-body .tag-description {
    background: var(--code-bg);
    border-radius: min(var(--radius), 0.5rem);
    transition: max-height 0.2s ease-out;
  }
  .divider {
    border-top: 1px solid var(--border);
    margin: 24px 0;
    width: 100%;
  }

  .downloads-bar {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
    justify-content: flex-start;
    margin: 12px 0;
  }
  .download-btn {
    min-width: 170px;
    height: 32px;
    line-height: 30px;
    padding: 0 14px;
    white-space: nowrap;
    vertical-align: middle;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
  }
  .download-btn.view-spec {
    min-width: 190px;
  }
  .header-action-icon {
    margin-top: 6px;
    margin-bottom: 0;
    margin-inline: -24px 5px;
    font-size: var(--font-size-regular);
    cursor: pointer;
    user-select: none;
  }

  #spec-not-found {
    display: flex;
    align-items: center;
    justify-content: center;
    border: 1px dashed var(--border);
    padding: 12px;
    overflow-wrap: anywhere;
    font-size: var(--font-size-small);
    color: var(--destructive);
    font-family: var(--font-mono);
  }

  .server-opt-row {
    display: flex;
    align-items: baseline;
    gap: 6px;
    margin: 4px 0;
  }
  .server-opt-row input[type='radio'],
  .server-opt-row label {
    cursor: pointer;
  }
  /* The server radio buttons drawn by RapiDoc, so they look the same in every browser and OS */
  .server-opt-row input[type='radio'] {
    appearance: none;
    flex: none;
    box-sizing: border-box;
    display: inline-grid;
    place-content: center;
    align-self: center;
    width: 14px;
    height: 14px;
    margin: 0;
    border: 1.5px solid var(--muted-foreground);
    border-radius: 50%;
    background: var(--input-background);
    transition: border-color 0.15s ease;
  }
  .server-opt-row input[type='radio']::before {
    content: '';
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--primary);
    transform: scale(0);
    transition: transform 0.1s ease-in-out;
  }
  .server-opt-row input[type='radio']:hover,
  .server-opt-row input[type='radio']:checked {
    border-color: var(--primary);
  }
  .server-opt-row input[type='radio']:checked::before {
    transform: scale(1);
  }
  .server-opt-row input[type='radio']:focus-visible {
    outline: none;
    box-shadow: var(--focus-shadow);
  }
  /* Servers with a name (OpenAPI 3.2): radio, name and URL in aligned columns */
  .server-list.with-names {
    display: grid;
    grid-template-columns: auto max-content 1fr;
    column-gap: 8px;
    row-gap: 4px;
    align-items: baseline;
    margin: 4px 0;
  }
  .server-list.with-names .server-opt-row {
    display: contents;
  }
  .server-name {
    font-weight: bold;
  }

  /* MOCKING badge (server-template.js): a pulsing dot, then the label in a dotted border. Light blue
     on the dark scheme; a darker blue on the light scheme (color-scheme="light", or "system" when the
     OS prefers light), so both keep their contrast on a white background. */
  .mock-active {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    margin-inline-start: 4px;
  }
  .mock-label {
    font-size: var(--font-size-small);
    font-weight: bold;
    letter-spacing: 0.5px;
    line-height: 1;
    color: color-mix(in srgb, var(--blue) 65%, #fff);
    border: 1px dotted color-mix(in srgb, var(--blue) 65%, #fff);
    border-radius: var(--radius);
    padding: 6px;
  }
  .mock-pulse {
    position: relative;
    flex: none;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: color-mix(in srgb, var(--blue) 65%, #fff);
  }
  .mock-pulse::after {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: 50%;
    background: inherit;
    animation: mock-pulse 1.6s ease-out infinite;
  }
  :host([color-scheme='light']) .mock-label {
    color: color-mix(in srgb, var(--blue) 80%, #000);
    border-color: color-mix(in srgb, var(--blue) 80%, #000);
  }
  :host([color-scheme='light']) .mock-pulse {
    background: color-mix(in srgb, var(--blue) 80%, #000);
  }
  @media (prefers-color-scheme: light) {
    :host([color-scheme='system']) .mock-label {
      color: color-mix(in srgb, var(--blue) 80%, #000);
      border-color: color-mix(in srgb, var(--blue) 80%, #000);
    }
    :host([color-scheme='system']) .mock-pulse {
      background: color-mix(in srgb, var(--blue) 80%, #000);
    }
  }
  @keyframes mock-pulse {
    0% {
      transform: scale(1);
      opacity: 0.7;
    }
    100% {
      transform: scale(2.8);
      opacity: 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .mock-pulse::after {
      animation: none;
    }
  }

  @keyframes spin {
    0% {
      transform: rotate(0deg);
    }
    100% {
      transform: rotate(360deg);
    }
  }

  @container (min-width: 768px) {
    .nav-bar {
      width: 260px;
      display: flex;
    }
    #nav-bar-btn {
      display: none;
    }
    #advanced-search-btn {
      display: block;
    }
    .only-large-screen {
      display: block;
    }
    .only-large-screen-flex {
      display: flex;
    }
    .section-gap {
      padding-block: 0;
      padding-inline: 24px 0;
    }
    .section-gap--focused-mode {
      padding: 24px 8px;
    }
    .section-gap--read-mode {
      --section-padding-inline: 8px;
      padding: 24px 8px;
    }
    .endpoint-body {
      position: relative;
      padding: 36px 0 48px 0;
    }
  }

  @container (min-width: 1024px) {
    .nav-bar {
      width: var(--sidebar-width);
      display: flex;
    }
    #nav-bar-btn {
      display: none;
    }
    #advanced-search-btn {
      display: block;
    }
    .section-gap--focused-mode {
      padding: 12px 80px 12px 80px;
    }
    .section-gap--read-mode {
      --section-padding-inline: 80px;
      padding: 24px 80px 12px 80px;
    }
  }
`;
