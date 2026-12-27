/**
 * Dedicated Download & Export Action Bar for OpenAPI specs and curated MCP servers.
 * Rendered independently of show-info to guarantee accessibility across all render modes.
 */
import { html } from "lit";
import { downloadResource, viewResource } from "~/utils/common-utils";
import { parseMcpEnabled } from "~/utils/mcp-generator";
import { sectionGapClass } from "~/utils/render-style";

export default function downloadsTemplate() {
  const showSpecDownload = this.specUrl && this.allowSpecFileDownload === "true";
  const showMcpExport = parseMcpEnabled(this.mcp);

  if (!showSpecDownload && !showMcpExport) {
    return "";
  }

  const sectionClass =
    this.renderStyle === "focused"
      ? "section-gap--focused-mode"
      : sectionGapClass(this.renderStyle);

  return html`
    <section id="downloads" part="section-downloads" class="downloads-bar observe-me ${sectionClass}">
      ${
        showSpecDownload
          ? html`
              <button
                class="btn btn-outline download-btn"
                part="btn btn-outline"
                @click="${() => {
                  downloadResource(this.specUrl, "openapi-spec");
                }}"
              >
                ${this.texts.downloadSpec}
              </button>
              ${
                this.specUrl?.trim().toLowerCase().endsWith("json")
                  ? html`<button
                      class="btn btn-outline download-btn view-spec"
                      part="btn btn-outline"
                      @click="${() => {
                        viewResource(this.specUrl);
                      }}"
                    >
                      ${this.texts.viewSpec}
                    </button>`
                  : ""
              }
            `
          : ""
      }
      ${
        showMcpExport
          ? html`<button
              class="btn btn-outline download-btn"
              part="btn btn-outline btn-mcp-export"
              title="${this.texts.exportMcpHint}"
              @click="${() => {
                this.downloadMcpServer();
              }}"
            >
              ${this.texts.exportMcp}
            </button>`
          : ""
      }
    </section>
  `;
}
