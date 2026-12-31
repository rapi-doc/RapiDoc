import { html, css, nothing } from "lit";
import { customElement } from "lit/decorators.js";
import FontStyles from "../styles/font-styles.js";
import SchemaStyles from "../styles/schema-styles.js";
import CustomStyles from "../styles/custom-styles.js";
import SchemaBaseElement from "./schema-base-element";
import { fill } from "../utils/language.js";

@customElement("schema-table")
export default class SchemaTable extends SchemaBaseElement {
  static get styles() {
    return [
      FontStyles,
      SchemaStyles,
      css`
        .table {
          font-size: var(--font-size-small);
          text-align: left;
          direction: ltr;
          line-height: calc(var(--font-size-small) + 6px);

          & .table-container {
            overflow-x: auto;
            max-width: 100%;
          }
          & .table-header {
            display: flex;
            padding: 0 0 4px;
            border-bottom: 1px solid var(--border);

            & .td {
              font-family: var(--font-sans);
              font-size: var(--font-size-xs);
              font-weight: 500;
              color: var(--muted-foreground);
            }
          }
          & .tr {
            &.expanded {
              & .obj-toggle::after {
                content: '-';
              }
              & + .object-body {
                display: block;
              }
            }
            &.collapsed {
              & .obj-toggle::after {
                content: '+';
              }
              & + .object-body {
                display: none;
              }
            }
          }
          & .tr:not(.table-header) {
            border-bottom: 1px solid color-mix(in srgb, var(--border) 45%, transparent);

            &:hover {
              background: color-mix(in srgb, var(--foreground) 4%, transparent);
            }
            /* The line of what is inside the row under the pointer stands out, like the tree's */
            &.expanded:not(.xxx-of-option):hover + .object-body {
              /* the line of level --line: 6px into its step, or 1px into a deep level's (see .key) */
              --lit-line: calc(
                16px * min(var(--line), 10) + 4px * max(var(--line) - 10, 0) + 6px - 5px *
                  clamp(0, var(--line) - 9, 1)
              );
            }
          }
          & .td {
            padding: 4px 0;
          }
          & .key {
            width: var(--table-schema-key-width);
            text-overflow: var(--table-schema-key-text-overflow);
            white-space: var(--table-schema-key-whitespace);
            overflow: hidden;

            & .key-label {
              font-size: var(--font-size-mono);
            }
            &.deprecated .key-label {
              color: var(--destructive);
            }
          }
          /* A step per level, with a line under the toggle of each parent, like the tree's. Past the tenth
             level a level is a quarter of a step, and its lines stand close together: a schema 40 levels
             deep keeps room for its names, and how deep a row is still shows. */
          & .tr:not(.table-header) .key {
            --step: 16px;
            --deep-step: 4px;
            --indent: calc(
              var(--step) * min(var(--level, 0), 10) + var(--deep-step) * max(var(--level, 0) - 10, 0)
            );
            padding-inline-start: calc(var(--indent) + var(--step));
            background:
              linear-gradient(var(--muted-foreground) 0 0) no-repeat var(--lit-line, -1px) 0 / 1px 100%,
              repeating-linear-gradient(
                  to right,
                  transparent 0 6px,
                  var(--border) 6px 7px,
                  transparent 7px var(--step)
                )
                no-repeat 0 0 / calc(var(--step) * min(var(--level, 0), 10)) 100%,
              repeating-linear-gradient(
                  to right,
                  transparent 0 1px,
                  var(--border) 1px 2px,
                  transparent 2px var(--deep-step)
                )
                no-repeat calc(var(--step) * 10) 0 / calc(var(--deep-step) * max(var(--level, 0) - 10, 0))
                100%;
          }
          /* An option lines up with its oneOf / anyOf, and what it holds is a step inside it */
          & .tr:not(.table-header) .key.option {
            padding-inline-start: var(--indent);
          }
          & .key-type {
            white-space: normal;
            width: 150px;
            padding-inline-end: 12px;
          }
          & .tr:not(.table-header) .key-type {
            font-family: var(--font-mono);
          }
          &.collapsed-all-descr .tr:not(.expanded-descr) {
            overflow: hidden;
            max-height: calc(var(--font-size-small) + 16px);
          }
          /* A row with its description open shows the field's whole name too, on as many lines as it takes
             (a name has no spaces, so it breaks anywhere); a closed row cuts it, with the name in its title */
          &.expanded-all-descr .tr:not(.table-header) .key,
          &.collapsed-all-descr .tr.expanded-descr .key {
            white-space: normal;
            overflow-wrap: anywhere;
          }
        }

        .obj-toggle {
          background: transparent;
          border: 1px solid transparent;
          padding: 0;
          border-radius: 2px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          margin-top: -2px;
          margin-bottom: 0;
          margin-inline: -16px 2px;
          color: var(--primary);
          cursor: pointer;
          font-size: 14px;
          font-family: var(--font-mono);
          line-height: 12px;
          width: 14px;
          height: 14px;
          min-width: 14px;
          text-align: center;
          user-select: none;
          box-sizing: border-box;
          vertical-align: middle;

          &:hover {
            border-color: var(--primary);
          }
          &:focus-visible {
            outline: 2px solid var(--primary);
            outline-offset: -2px; /* the cell cuts off what is outside it */
          }
        }

        @supports (grid-template-columns: subgrid) {
          .table {
            & .table-container {
              display: grid;
              /* Descriptions keep 40% of the width: in a deep schema the fields, indented a step per level
                 and never wrapped, would take all of it and leave that column 0px wide */
              grid-template-columns: minmax(var(--table-schema-key-width), auto) minmax(150px, auto) minmax(40%, 1fr);
            }
            & .table-header,
            & .tr {
              display: grid;
              grid-column: 1 / -1;
              grid-template-columns: subgrid;
              box-sizing: border-box;

              & .key,
              & .key-type {
                width: auto;
              }
              & .key-descr {
                min-width: 0;
              }
            }
            & .object-body {
              display: contents;
            }
            & .tr.collapsed + .object-body {
              display: none;
            }
            & .tr.expanded + .object-body {
              display: contents;
            }
          }
        }

        /* Narrow schemas: the description spans the row, under the field and type, with no column of its own (#1074) */
        @container (width < 500px) {
          .table {
            /* no column for descriptions, and field and type share the width instead of scrolling sideways */
            & .table-container {
              grid-template-columns: minmax(0, 1fr) minmax(0, max-content) 0;
            }
            & .tr > .key-descr {
              grid-column: 1 / -1;
            }
            /* a description's line would break the lines of the levels */
            & .tr:not(.table-header) .key {
              background: none;
            }
            & .table-header > .key-descr {
              display: none;
            }
            &.collapsed-all-descr .tr:not(.expanded-descr) {
              max-height: calc(2 * (var(--font-size-small) + 16px));
            }
          }
        }
      `,
      CustomStyles,
    ];
  }

  render() {
    if (!this.data) {
      return "";
    }

    const rootType = this.data.kind === "primitive" ? this.data.type : this.data.kind || "";
    const rootDescription = this.data.description || "";

    return html`
      <div
        class="table ${this.schemaDescriptionExpanded === "true" ? "expanded-all-descr" : "collapsed-all-descr"}"
        @click="${(e) => this.handleAllEvents(e)}"
        @keydown="${(e) => this.handleKeyDown(e)}"
      >
        ${this.renderToolbar(rootType)}
        <span part="schema-description" class="m-markdown"> ${this.renderDescriptionHtml(rootDescription)} </span>
        <div class="table-container">
          <div class="tr table-header">
            <div class="td key">${this.texts.field}</div>
            <div class="td key-type">${this.texts.type}</div>
            <div class="td key-descr">${this.texts.description}</div>
          </div>
          ${this.renderAST(this.data)}
        </div>
      </div>
    `;
  }

  /** Right after the name, with no space between them. */
  renderRequired(node) {
    return node.required ? html`<span style="color:var(--destructive);">*</span>` : "";
  }

  renderAST(node, parentType = "", schemaLevel = 0, indentLevel = 0) {
    if (this.isFieldHidden(node)) {
      return "";
    }
    const { texts } = this;
    const name = this.nameOf(node);

    const isExpanded = this.startsExpanded(node, schemaLevel);
    const nullClass = node.nullable ? "nullable" : "";
    const deprecatedIcon = this.renderDeprecatedIcon(node);
    const readWriteBadge = this.getReadWriteBadge(node);
    const readWriteTip = this.getReadWriteTip(node);

    // 0. A schema inside itself: named, not expanded again
    if (node.truncated) {
      return html`
        <div class="tr primitive" data-obj="${name || ""}">
          <div class="td key" style="--level:${indentLevel}">
            <span class="key-label" title="${name || nothing}">${name || ""}</span>${this.renderRequired(node)}
          </div>
          <div class="td key-type" title="${texts.recursiveHint}">${this.recursiveLabel(node)}</div>
          ${this.renderDescrCell(node.description)}
        </div>
      `;
    }

    // 1. Array kind
    if (node.kind === "array") {
      const items = node.items;
      if (!items) {
        const typeLabel = node.dataTypeLabel || (node.nullable ? "array ┃ null" : "array");
        return html`
          <div class="tr array ${nullClass}" data-obj="${name || ""}">
            <div class="td key" style="--level:${indentLevel}">
              <span class="key-label" title="${name || nothing}">${deprecatedIcon}${name || ""}</span>${this.renderRequired(node)}
            </div>
            <div class="td key-type" title="${readWriteTip || nothing}">${typeLabel}${readWriteBadge}</div>
            ${this.renderDescrCell(node.description)}
          </div>
        `;
      }

      if (items.kind === "primitive") {
        const itemType =
          (items.formatNote || !items.format ? items.contentMediaType : "") ||
          items.typeLabel ||
          items.type ||
          "string";
        const dataTypeCss = this.getDataTypeCss(items.typeCss || itemType);

        return html`
          <div class="tr primitive ${nullClass}" title="${node.deprecated || items.deprecated ? texts.deprecated : nothing}">
            <div class="td key ${node.deprecated || items.deprecated ? "deprecated" : ""}" style="--level:${indentLevel}">
              ${deprecatedIcon}${name ? html`<span class="key-label" title="${name}">${name}</span>` : ""}${this.renderRequired(node)}
            </div>
            <div class="td key-type ${dataTypeCss}" title="${readWriteTip || nothing}">
              [${itemType}]${node.nullable ? " ┃ null" : ""}${readWriteBadge}
            </div>
            ${this.renderDescrCell(node.description || items.description, items)}
          </div>
        `;
      }

      let arrLabel = "array";
      if (items.kind === "object") {
        arrLabel = "array of object";
      } else if (items.kind === "array") {
        arrLabel = `array of array ${node.arrayType ? `of ${node.arrayType}` : ""}`.trim();
      } else if (items.kind === "union") {
        arrLabel = "array of union";
      }
      if (node.nullable) {
        arrLabel += " ┃ null";
      }

      const hasChildren =
        items.kind === "object"
          ? !!(
              (items.properties && items.properties.length > 0) ||
              (items.patternProperties && items.patternProperties.length > 0) ||
              items.additionalProperties ||
              (items.unions && items.unions.length > 0)
            )
          : true;

      return html`
        <div
          class="tr ${isExpanded ? "expanded" : "collapsed"} array ${nullClass}"
          data-obj="${name || ""}"
          title="${node.deprecated ? `${texts.deprecated} ${name}` : name || nothing}"
          .schemaNode=${node}
        >
          <div class="td key ${node.deprecated ? "deprecated" : ""}" style="--level:${indentLevel}">
            ${
              name && hasChildren
                ? html`<button
                    type="button"
                    class="obj-toggle"
                    data-obj="${name}"
                    aria-label="${fill(texts.toggle, { name })}"
                    aria-expanded="${isExpanded ? "true" : "false"}"
                  ></button>`
                : ""
            }<span class="key-label" title="${name || nothing}">${deprecatedIcon}${name || ""}</span>${this.renderRequired(node)}
          </div>
          <div class="td key-type" title="${readWriteTip || nothing}">${arrLabel}${readWriteBadge}</div>
          ${this.renderDescrCell(node.description || items.description)}
        </div>
        ${
          hasChildren
            ? html`
                <div class="object-body" style="--line:${indentLevel}">
                  ${
                    !this.showContents(node, isExpanded || !name)
                      ? ""
                      : items.kind === "object"
                        ? html`
                          ${items.properties?.map((p) => this.renderAST(p, "object", schemaLevel + 1, indentLevel + 1))}
                          ${items.patternProperties?.map((p) => this.renderAST(p, "object", schemaLevel + 1, indentLevel + 1))}
                          ${items.additionalProperties ? this.renderAST(items.additionalProperties, "object", schemaLevel + 1, indentLevel + 1) : ""}
                          ${items.unions?.map((u) => this.renderAST(u, "object", schemaLevel + 1, indentLevel + 1))}
                        `
                        : this.renderAST(items, "array", schemaLevel + 1, indentLevel + 1)
                  }
                </div>
              `
            : ""
        }
      `;
    }

    // 2. Object kind
    if (node.kind === "object") {
      const typeLabel = node.dataTypeLabel || (node.nullable ? "object ┃ null" : "object");

      const hasChildren = !!(
        (node.properties && node.properties.length > 0) ||
        (node.patternProperties && node.patternProperties.length > 0) ||
        node.additionalProperties ||
        (node.unions && node.unions.length > 0)
      );

      return html`
        ${
          name
            ? html`
                <div
                  class="tr ${isExpanded ? "expanded" : "collapsed"} object ${nullClass}"
                  data-obj="${name}"
                  title="${node.deprecated ? `${texts.deprecated} ${name}` : name}"
                  .schemaNode=${node}
                >
                  <div class="td key ${node.deprecated ? "deprecated" : ""}" style="--level:${indentLevel}">
                    ${
                      hasChildren
                        ? html`<button
                            type="button"
                            class="obj-toggle"
                            data-obj="${name}"
                            aria-label="${fill(texts.toggle, { name })}"
                            aria-expanded="${isExpanded ? "true" : "false"}"
                          ></button>`
                        : ""
                    }<span class="key-label" title="${name || nothing}">${deprecatedIcon}${name}</span>${this.renderRequired(node)}
                  </div>
                  <div class="td key-type" title="${readWriteTip || nothing}">${typeLabel}${readWriteBadge}</div>
                  ${this.renderDescrCell(node.description)}
                </div>
              `
            : ""
        }
        ${
          hasChildren
            ? html`
                <div class="object-body" style="--line:${indentLevel}">
                  ${
                    // A nameless object has no row to collapse it: its contents always show
                    this.showContents(node, isExpanded || !name)
                      ? html`
                          ${node.properties?.map((p) => this.renderAST(p, "object", schemaLevel + 1, indentLevel + (name ? 1 : 0)))}
                          ${node.patternProperties?.map((p) => this.renderAST(p, "object", schemaLevel + 1, indentLevel + (name ? 1 : 0)))}
                          ${node.additionalProperties ? this.renderAST(node.additionalProperties, "object", schemaLevel + 1, indentLevel + (name ? 1 : 0)) : ""}
                          ${node.unions?.map((u) => this.renderAST(u, "object", schemaLevel + 1, indentLevel + (name ? 1 : 0)))}
                        `
                      : ""
                  }
                </div>
              `
            : ""
        }
      `;
    }

    // 3. Union kind (oneOf / anyOf)
    if (node.kind === "union") {
      const opLabel =
        (node.operator === "anyOf" ? texts.anyOf : texts.oneOf) +
        (node.suffix ? ` ${node.suffix}` : "");
      // Options are already labelled by their OPT row, so only property names are shown
      const showName = name && parentType !== "xxx-of-option";

      return html`
        ${node.properties?.map((p) => this.renderAST(p, "object", schemaLevel, indentLevel))}
        <div class="tr expanded xxx-of" data-obj="${showName ? name : opLabel}">
          ${
            showName
              ? html`
                  <div class="td key" style="--level:${indentLevel}">
                    <span class="key-label" title="${name}">${name}</span>${this.renderRequired(node)}
                  </div>
                  <div class="td key-type"><span class="xxx-of-key">${opLabel}</span></div>
                `
              : html`
                  <div class="td key" style="--level:${indentLevel}">
                    <span class="xxx-of-key">${opLabel}</span>
                  </div>
                  <div class="td key-type"></div>
                `
          }
          ${this.renderDescrCell(node.description)}
        </div>
        <div class="object-body" style="--line:${indentLevel}">
          ${node.options?.map((opt, i) =>
            opt.kind === "primitive"
              ? // A primitive option fits on a single row: the badge, then its type and description
                html`<div class="object-body">
                  ${this.renderAST(opt, "xxx-of-option", schemaLevel + 1, indentLevel + 1)}
                </div>`
              : html`
                  <div class="tr expanded xxx-of-option" data-obj="OPTION ${opt.optionIndex || i + 1}">
                    <div class="td key option" style="--level:${indentLevel + 1}">
                      <span class="xxx-of-key">${fill(texts.optionShort, { number: opt.optionIndex || i + 1 })}</span>
                      ${
                        opt.optionTitle
                          ? html`<span class="xxx-of-descr">${opt.optionTitle}</span>`
                          : ""
                      }
                    </div>
                    <div class="td key-type"></div>
                    <div class="td key-descr"></div>
                  </div>
                  <div class="object-body">
                    ${this.renderAST(opt, "xxx-of-option", schemaLevel + 1, indentLevel + 1)}
                  </div>
                `,
          )}
        </div>
      `;
    }

    // 4. Primitive kind
    if (node.kind === "primitive") {
      const dataTypeCss = this.getDataTypeCss(node.typeCss || node.type);
      // Primitive option of a oneOf / anyOf: the OPT n badge (and the title) takes the place of the name
      const isOption = parentType === "xxx-of-option" && !!node.optionIndex;

      return html`
        <div class="tr primitive ${nullClass}" title="${node.deprecated ? texts.deprecated : nothing}">
          <div class="td key ${node.deprecated ? "deprecated" : ""} ${isOption ? "option" : ""}" style="--level:${indentLevel}">
            ${
              isOption
                ? html`<span class="xxx-of-key">${fill(texts.optionShort, { number: node.optionIndex })}</span>
                  ${
                    node.optionTitle
                      ? html`<span class="xxx-of-descr">${node.optionTitle}</span>`
                      : ""
                  }`
                : ""
            }${deprecatedIcon}${
              name && !isOption ? html`<span class="key-label" title="${name}">${name}</span>` : ""
            }${this.renderRequired(node)}
          </div>
          <div class="td key-type ${dataTypeCss}" title="${readWriteTip || nothing}">
            ${parentType === "array" ? `[${node.typeLabel || node.type}]` : node.typeLabel || node.type}${readWriteBadge}
          </div>
          ${this.renderDescrCell(node.description, node, node.title)}
        </div>
      `;
    }

    return "";
  }
}
