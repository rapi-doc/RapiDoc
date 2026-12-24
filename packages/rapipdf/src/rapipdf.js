const MARKUP = `
  <style>
  :host{
    --primary-color:#0078d7;
    --border-radius:0.25rem; /* like <rapi-doc> */
    --input-bg:#fff;
    --fg:#333;
    --primary-text:#fff;
    --font-size:13px;
    display:block;
    width:350px;
  }

  .spec-input {
    border-radius: var(--border-radius) 0 0 var(--border-radius); /* one control with the button */
    border:1px solid var(--primary-color);
    background:var(--input-bg);
    font-size: inherit;
    color:var(--fg);
    transition: border .2s;
    outline: none;
    padding:6px 5px;
    box-sizing: border-box;
    flex:1;
  }
  .spec-input:focus {
    outline: 1px dotted var(--fg);
    outline-offset: -3px;
  }

  .btn-default {
    border-radius: 0 var(--border-radius) var(--border-radius) 0;
    font-size: 85%;
    font-weight: 600;
    display: inline-block;
    padding: 8px 16px;
    outline: none;
    outline-offset: -2px;
    line-height: 1;
    text-align: center;
    white-space: nowrap;
    background-color:var(--primary-color);
    color:var(--primary-text);
    border: 0px solid var(--primary-color);
    transition: background-color 0.2s;
    user-select: none;
    cursor: pointer;
  }
  .btn-default:focus{
    outline: 1px solid var(--primary-text);
  }
  .btn-default[aria-disabled="true"]{
    opacity: 0.6;
    cursor: progress;
  }
  
  </style>
  <div style='display:flex; width:100%; height: 100%;'>
    <input  class="spec-input" part="input" id="spec-url" type="text"  placeholder="Spec URL" aria-label="Spec URL" value="" tabindex="0">
    <button class="btn-default" part="button" type="button" style="margin-left:-1px" tabindex="0">GENERATE PDF</button>
  </div>  
`;

// Attributes before RapiPdf 4, and what to use now
const OLD_ATTRIBUTES = {
  "pdf-title": "cover-title",
  "pdf-footer-text": "footer",
  "pdf-primary-color": "primary-color",
  "pdf-alternate-color": "alternate-color",
  "pdf-schema-style": "schema-style",
  "pdf-sort-tags": "sort-tags",
  "include-example": "include-examples",
  output: "download",
  "file-name": "download",
  "button-bg": "the CSS of rapi-pdf::part(button)",
  "button-color": "the CSS of rapi-pdf::part(button)",
  "input-bg": "the CSS of rapi-pdf::part(input)",
  "input-color": "the CSS of rapi-pdf::part(input)",
};

// On a server (Next.js, Nuxt, ...) there is no HTMLElement: the import does nothing there
const BaseElement = globalThis.HTMLElement ?? class {};

/**
 * `<rapi-pdf>`: a spec URL field and a button that turns the spec into a PDF. Labels come as JSON in a
 * `<template>` child. While a PDF is being made the element has the `generating` attribute and its button
 * does nothing (`aria-disabled`).
 *
 * The attributes are read when a PDF is made, so they are declared here rather than as properties:
 * `@attr name | group | allowed values | default | description`. The docs site's /api/rapi-pdf/ page is
 * built from these tags (scripts/rapidoc-api.js); keep them in step with pdfOptions() and
 * observedAttributes. An option has one name: `sort-tags` here is `sortTags` in rapipdf/node and
 * `--sort-tags` in `rapidoc pdf`. The parts `button` and `input` are for the page's CSS.
 *
 * @attr spec-url | Spec | | | URL of the spec: OpenAPI 3.x or Swagger 2.0, JSON or YAML. It fills the
 *   input field, and the reader can change it there. <code>generatePdf(spec)</code> takes a spec object or
 *   text instead.
 * @attr download | Output | | | Saves the PDF instead of opening it in a new tab. The value is the file's name:
 *   <code>download="orders.pdf"</code>; without one it is <code>api-reference.pdf</code>. If the browser
 *   blocks the new tab, the PDF is downloaded too.
 * @attr cover-title | PDF Content | | API Reference | Title on the cover page.
 * @attr footer | PDF Content | | | Text at the bottom of every page but the cover. Without it, the API's title
 *   and version.
 * @attr language | PDF Content | en, de, fr, es, pt, ru | en | Language of the PDF's own words, such as "Request" and
 *   "Contents". The spec's text is printed as it is.
 * @attr include-info | PDF Content | true, false | true | <span class="mono yellow">false</span> leaves out
 *   the cover page with the API's title, version, description and contact.
 * @attr include-toc | PDF Content | true, false | true | <span class="mono yellow">false</span> leaves out the
 *   table of contents.
 * @attr include-security | PDF Content | true, false | true | <span class="mono yellow">false</span> leaves
 *   out the security schemes.
 * @attr include-api-details | PDF Content | true, false | true | <span class="mono yellow">false</span> leaves
 *   out the operations: their parameters, request bodies and responses.
 * @attr include-examples | PDF Content | true, false | false | <span class="mono yellow">true</span> adds the
 *   request and response examples.
 * @attr include-api-list | PDF Content | true, false | false | <span class="mono yellow">true</span> adds a
 *   closing list of every operation.
 * @attr sort-tags | PDF Content | true, false | true | <span class="mono yellow">false</span> keeps the
 *   tags in the spec's order instead of sorting them by name.
 * @attr schema-style | PDF Look | tree, table | tree | How schemas are drawn: as an indented tree, or as a
 *   table.
 * @attr toc-style | PDF Look | path, summary | path | How the table of contents lists operations:
 *   by method and path, or by summary. An operation without a summary is listed by the start of its
 *   description, or else by its method and path.
 * @attr theme | PDF Look | modern, plain, classic | modern | The design of the PDF.
 *   <span class="mono yellow">modern</span> has fading shapes on the cover and slanted banners;
 *   <span class="mono yellow">plain</span> is simple, with titles in color;
 *   <span class="mono yellow">classic</span> is white with curved tabs and thin lines, for print. All
 *   themes print the same pages.
 * @attr logo | PDF Look | | | URL of a logo for the cover page: SVG, PNG or JPEG. It is fitted into
 *   its space in its own proportions. On another site, it needs CORS headers.
 * @attr primary-color | PDF Look | | #1f2430 | Your brand color, as <code>#rrggbb</code>. In the modern theme,
 *   the color of the cover's shapes and the tag banners; in plain, of titles and numbers; in classic, of
 *   the tabs, lines and numbers. plain and classic have defaults of their own.
 * @attr alternate-color | PDF Look | | #d9600a | Color of section labels and links,
 *   and of table headers in plain and classic. In modern and classic it defaults to <code>primary-color</code> when that is set.
 * @attr button-label | Element Look | | GENERATE PDF | Text of the button. Style the button and the field with CSS:
 *   <code>rapi-pdf::part(button)</code> and <code>rapi-pdf::part(input)</code>.
 * @attr hide-input | Element Look | true, false | false | <span class="mono yellow">true</span> hides the
 *   spec URL field, leaving only the button.
 *
 * @fires pdf-generated - A PDF was made. <span class="mono yellow">e.detail.output</span> is
 *   <code>"open"</code>, <code>"download"</code> or <code>"blob"</code>.
 * @fires pdf-error - The PDF could not be made. <span class="mono yellow">e.detail.error</span> is the Error.
 */
export class RapiPdf extends BaseElement {
  constructor() {
    super(); // always call super() first in the constructor.
    const shadowRoot = this.attachShadow({ mode: "open" });
    shadowRoot.innerHTML = MARKUP;
    this.inputEl = shadowRoot.querySelector(".spec-input");
    this.btnEl = shadowRoot.querySelector(".btn-default");

    // The same function objects are added and removed as listeners
    this.onChangeInput = this.onChangeInput.bind(this);
    this.onKeyUp = this.onKeyUp.bind(this);
    this.onButtonClick = () => this.generateFromUi();
    this.labels ??= {}; // set by the page, maybe before this script had loaded
    this.pending = 0;
  }

  connectedCallback() {
    // Add Event Listeners
    this.inputEl.addEventListener("change", this.onChangeInput);
    this.inputEl.addEventListener("keyup", this.onKeyUp);
    this.btnEl.addEventListener("click", this.onButtonClick);

    for (const [old, name] of Object.entries(OLD_ATTRIBUTES)) {
      if (this.hasAttribute(old)) {
        console.warn(`RapiPdf: the attribute ${old} has no effect since version 4, use ${name}`);
      }
    }
  }

  disconnectedCallback() {
    // Remove Event Listeners
    this.inputEl.removeEventListener("change", this.onChangeInput);
    this.inputEl.removeEventListener("keyup", this.onKeyUp);
    this.btnEl.removeEventListener("click", this.onButtonClick);
  }

  static get observedAttributes() {
    return ["spec-url", "button-label", "hide-input"];
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue === newValue) return;
    if (name === "spec-url") this.inputEl.value = newValue ?? "";
    if (name === "button-label") this.btnEl.innerText = newValue ?? "GENERATE PDF";
    if (name === "hide-input") {
      const isHidden = this.isOn("hide-input", false);
      this.inputEl.style.display = isHidden ? "none" : "";
      this.btnEl.style.borderRadius = isHidden ? "var(--border-radius)" : "";
    }
  }

  /** Whether a true/false attribute is on. Without a value, as in `<rapi-pdf include-examples>`, it is. */
  isOn(name, byDefault) {
    const value = this.getAttribute(name);
    return value === null ? byDefault : value !== "false";
  }

  get specUrl() {
    return this.getAttribute("spec-url");
  }

  set specUrl(newSpecUrl) {
    this.setAttribute("spec-url", newSpecUrl);
  }

  onChangeInput(e) {
    this.specUrl = e.target.value;
  }

  onKeyUp(e) {
    if (e.key === "Enter") {
      // In case of input keyup - first change event will fire which will set the new specUrl URL
      this.generateFromUi();
    }
  }

  /** generatePdf() for the button and the Enter key, where nobody awaits the result: one PDF at a time. */
  generateFromUi() {
    if (this.pending > 0) return;
    this.generatePdf().catch((err) => {
      console.error("RapiPdf: the PDF could not be generated", err);
    });
  }

  /** The labels in the <template> child: read when a PDF is made, as the child may be parsed after the element. */
  templateLabels() {
    const json = this.querySelector(":scope > template")?.content.textContent.trim();
    if (!json) return {};
    try {
      return JSON.parse(json);
    } catch (error) {
      console.warn("RapiPdf: the labels in the <template> are not valid JSON", error);
      return {};
    }
  }

  /** What the attributes ask for, as the options of buildDocDefinition. */
  pdfOptions() {
    const attr = (name) => this.getAttribute(name) ?? "";
    return {
      theme: attr("theme"),
      logo: attr("logo"),
      primaryColor: attr("primary-color"),
      alternateColor: attr("alternate-color"),
      coverTitle: attr("cover-title"),
      footer: attr("footer"),
      schemaStyle: attr("schema-style") === "table" ? "table" : "tree",
      tocStyle: attr("toc-style") === "summary" ? "summary" : "path",
      sortTags: this.isOn("sort-tags", true),
      includeInfo: this.isOn("include-info", true),
      includeToc: this.isOn("include-toc", true),
      includeSecurity: this.isOn("include-security", true),
      includeApiDetails: this.isOn("include-api-details", true),
      includeExamples: this.isOn("include-examples", false),
      includeApiList: this.isOn("include-api-list", false),
      language: attr("language"),
      labels: { ...this.templateLabels(), ...this.labels },
    };
  }

  /** The name a downloaded PDF gets: the value of `download`, with .pdf added when it's missing. */
  get fileName() {
    const value = (this.getAttribute("download") ?? "").trim();
    const name = /^(true|false)?$/.test(value) ? "api-reference" : value;
    return /\.pdf$/i.test(name) ? name : `${name}.pdf`;
  }

  /**
   * Runs one generation: marks the element busy, loads the generator on first use, and reports the
   * outcome as an event. `deliver` gets pdfmake's output object and does something with it.
   */
  async run(spec, output, deliver) {
    this.pending += 1;
    this.setAttribute("generating", "");
    this.btnEl.setAttribute("aria-disabled", "true"); // `disabled` would take the focus from it
    try {
      const source = spec ?? this.specUrl;
      if (source === null || source === undefined || source === "") {
        throw new Error("No spec: set spec-url or pass a spec to generatePdf()");
      }
      const { createPdfDocument } = await import("./generate.js");
      const result = await deliver(await createPdfDocument(source, this.pdfOptions()));
      this.dispatchEvent(
        new CustomEvent("pdf-generated", { detail: { output }, bubbles: true, composed: true }),
      );
      return result;
    } catch (error) {
      this.dispatchEvent(
        new CustomEvent("pdf-error", { detail: { error }, bubbles: true, composed: true }),
      );
      throw error;
    } finally {
      this.pending -= 1;
      if (this.pending === 0) {
        this.removeAttribute("generating");
        this.btnEl.removeAttribute("aria-disabled");
      }
    }
  }

  /**
   * Makes the PDF and opens it in a new tab, or downloads it when it has the <code>download</code> attribute. Takes a
   * spec URL, spec text or a spec object; without one, the <code>spec-url</code> attribute. Resolves when
   * the PDF is open or the download has started.
   * @public generatePdf(spec?)
   * @param {string | object} [spec] a URL, spec text or a spec object; default: the `spec-url` attribute
   * @returns {Promise<void>} resolves when the PDF is open or the download has started
   */
  async generatePdf(spec) {
    let output = this.isOn("download", false) ? "download" : "open";
    // The tab is opened now, while the click that got us here still counts as the user's: after
    // the spec has loaded the browser would block it. Blocked anyway: the PDF is downloaded.
    let tab = null;
    if (output === "open") {
      tab = window.open("", "_blank");
      if (!tab) output = "download";
    }
    try {
      await this.run(spec, output, (pdf) =>
        output === "open" ? pdf.open(tab) : pdf.download(this.fileName),
      );
    } catch (error) {
      tab?.close();
      throw error;
    }
  }

  /**
   * Makes the PDF and resolves with it as a <code>Blob</code>, without opening or downloading anything: for
   * a page that shows or uploads the PDF itself, or where new tabs are not allowed.
   * @public getPdfBlob(spec?)
   * @param {string | object} [spec] a URL, spec text or a spec object; default: the `spec-url` attribute
   * @returns {Promise<Blob>}
   */
  getPdfBlob(spec) {
    return this.run(spec, "blob", (pdf) => pdf.getBlob());
  }
}

const registry = globalThis.customElements;
if (registry && !registry.get("rapi-pdf")) registry.define("rapi-pdf", RapiPdf);

export default RapiPdf;
