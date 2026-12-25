/**
 * The first page of the styles that show one page at a time (focused, tag): the overview, the servers
 * and authentication, as far as they are shown.
 */
import { html } from "lit";
import { tryAnywhere } from "~/utils/try-filter";
import overviewTemplate from "~/templates/overview-template";
import downloadsTemplate from "~/templates/downloads-template";
import serverTemplate from "~/templates/server-template";
import securitySchemeTemplate from "~/templates/security-scheme-template";

export default function introTemplate() {
  return html`${this.showInfo === "true" ? html`${overviewTemplate.call(this)}${downloadsTemplate.call(this)}` : ""}
    ${this.allowServerSelection === "true" ? serverTemplate.call(this) : ""}
    ${this.allowAuthentication === "true" ? securitySchemeTemplate.call(this, tryAnywhere(this.allowTry)) : ""}`;
}
