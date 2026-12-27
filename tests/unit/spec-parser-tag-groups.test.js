import { describe, it } from "node:test";
import assert from "node:assert/strict";
import ProcessSpec, { groupByTagGroups } from "../../packages/rapidoc/src/utils/spec-parser.js";
import { renderTemplateToString } from "../../packages/rapidoc-prerender/src/internal.js";
import { textsOf } from "~/utils/language";

describe("OpenAPI 3-Tier Navigation (x-tagGroups / x-tag-groups)", () => {
  const mockTags = [
    { name: "shipments", paths: [{ path: "/shipments", method: "get" }] },
    { name: "tracking", paths: [{ path: "/tracking", method: "get" }] },
    { name: "rates", paths: [{ path: "/rates", method: "post" }] },
    { name: "billing", paths: [{ path: "/billing", method: "get" }] },
    { name: "misc", paths: [{ path: "/misc", method: "get" }] },
  ];

  it("should return empty array when no x-tagGroups or x-tag-groups is defined", () => {
    const spec = { openapi: "3.1.0", info: { title: "Test" } };
    const groups = groupByTagGroups(spec, mockTags);
    assert.deepEqual(groups, []);
  });

  it("should organize tags into groups when x-tagGroups is defined", () => {
    const spec = {
      openapi: "3.1.0",
      "x-tagGroups": [
        {
          name: "Shipment Operations",
          tags: ["shipments", "tracking"],
        },
        {
          name: "Billing & Invoicing",
          tags: ["rates", "billing"],
        },
      ],
    };

    const groups = groupByTagGroups(spec, mockTags);
    assert.equal(groups.length, 2); // 2 declared groups, unassigned tags are strictly omitted

    assert.equal(groups[0].name, "Shipment Operations");
    assert.equal(groups[0].elementId, "tag-group--shipment-operations");
    assert.equal(groups[0].tags.length, 2);
    assert.equal(groups[0].tags[0].name, "shipments");
    assert.equal(groups[0].tags[1].name, "tracking");

    assert.equal(groups[1].name, "Billing & Invoicing");
    assert.equal(groups[1].tags.length, 2);
    assert.equal(groups[1].tags[0].name, "rates");
    assert.equal(groups[1].tags[1].name, "billing");
  });

  it("should support kebab-case x-tag-groups", () => {
    const spec = {
      openapi: "3.1.0",
      "x-tag-groups": [
        {
          name: "All Logistics",
          tags: ["shipments", "tracking", "rates", "billing", "misc"],
        },
      ],
    };

    const groups = groupByTagGroups(spec, mockTags);
    assert.equal(groups.length, 1);
    assert.equal(groups[0].name, "All Logistics");
    assert.equal(groups[0].tags.length, 5);
  });

  it("should handle case-insensitive tag matching", () => {
    const spec = {
      openapi: "3.1.0",
      "x-tagGroups": [
        {
          name: "Core",
          tags: ["SHIPMENTS", "Tracking"],
        },
      ],
    };

    const groups = groupByTagGroups(spec, mockTags);
    assert.equal(groups[0].name, "Core");
    assert.equal(groups[0].tags.length, 2);
    assert.equal(groups[0].tags[0].name, "shipments");
    assert.equal(groups[0].tags[1].name, "tracking");
  });

  it("should populate tagGroups in ProcessSpec full pipeline", async () => {
    const specObj = {
      openapi: "3.1.0",
      info: { title: "Cosmo Cargo Portal", version: "1.0.0" },
      "x-tagGroups": [
        {
          name: "Logistics",
          tags: ["shipments"],
        },
      ],
      tags: [{ name: "shipments", description: "Shipment endpoints" }],
      paths: {
        "/shipments": {
          get: {
            tags: ["shipments"],
            summary: "List shipments",
            responses: { 200: { description: "OK" } },
          },
        },
      },
    };

    const parsed = await ProcessSpec(specObj, false);
    assert.ok(parsed.tagGroups, "parsed.tagGroups should exist");
    assert.equal(parsed.tagGroups.length, 1);
    assert.equal(parsed.tagGroups[0].name, "Logistics");
    assert.equal(parsed.tagGroups[0].tags[0].name, "shipments");
    assert.equal(parsed.tagGroups[0].tags[0].paths.length, 1);
  });

  it("should render 3-tier tagGroups in navbarTemplate", async () => {
    const navbarTemplate = (await import("../../packages/rapidoc/src/templates/navbar-template.js"))
      .default;
    const specObj = {
      openapi: "3.1.0",
      info: { title: "Cosmo Cargo Portal", version: "1.0.0" },
      "x-tagGroups": [
        {
          name: "Logistics",
          tags: ["shipments"],
        },
      ],
      tags: [{ name: "shipments", description: "Shipment endpoints" }],
      paths: {
        "/shipments": {
          get: {
            tags: ["shipments"],
            summary: "List shipments",
            responses: { 200: { description: "OK" } },
          },
        },
      },
    };

    const parsed = await ProcessSpec(specObj, false);
    const context = {
      resolvedSpec: parsed,
      texts: textsOf(),
      renderStyle: "read",
      showSideNav: "true",
      showInfo: "true",
      showHeader: "true",
      allowAdvancedSearch: "false",
    };

    const html = renderTemplateToString(navbarTemplate.call(context));
    assert.ok(html.includes("nav-bar-tag-group"), "Should render nav-bar-tag-group container");
    assert.ok(html.includes("Logistics"), "Should render tag group title");
    assert.ok(html.includes("nav-bar-tags-under-group"), "Should render nested tags container");
    assert.ok(html.includes("shipments"), "Should render tag name inside group");
    assert.ok(html.includes("List shipments"), "Should render operation inside group");
    assert.ok(html.includes("nav-bar-path"), "Should render nav-bar-path items");
    assert.ok(!html.includes("colored-block"), "colored-block marker style should not be used");
  });

  it('should mark first operation with data-first-operation-in-tag="true" and render tag description in read mode', async () => {
    const expandedEndpointTemplate = (
      await import("../../packages/rapidoc/src/templates/expanded-endpoint-template.js")
    ).default;
    const specObj = {
      openapi: "3.1.0",
      info: { title: "Test Portal", version: "1.0.0" },
      tags: [{ name: "orders", description: "Order lifecycle management APIs" }],
      paths: {
        "/orders": {
          get: {
            tags: ["orders"],
            summary: "List orders",
            responses: { 200: { description: "OK" } },
          },
          post: {
            tags: ["orders"],
            summary: "Create order",
            responses: { 201: { description: "Created" } },
          },
        },
      },
    };

    const parsed = await ProcessSpec(specObj, false);
    const context = {
      resolvedSpec: parsed,
      texts: textsOf(),
      renderStyle: "read",
      layout: "row",
      config: { renderStyle: "read", schemaStyle: "table" },
    };

    const html = renderTemplateToString(expandedEndpointTemplate.call(context));
    assert.ok(
      html.includes("Order lifecycle management APIs"),
      "Tag description should be rendered before operations",
    );
    assert.ok(
      html.includes('data-first-operation-in-tag="true"'),
      'First operation should have data-first-operation-in-tag="true"',
    );
  });

  it('should mark first operation with data-first-operation-in-tag="true" and render tag description in view mode', async () => {
    const endpointTemplate = (
      await import("../../packages/rapidoc/src/templates/endpoint-template.js")
    ).default;
    const specObj = {
      openapi: "3.1.0",
      info: { title: "Test Portal", version: "1.0.0" },
      tags: [{ name: "inventory", description: "Warehouse inventory operations" }],
      paths: {
        "/inventory": {
          get: {
            tags: ["inventory"],
            summary: "Get stock level",
            responses: { 200: { description: "OK" } },
          },
        },
      },
    };

    const parsed = await ProcessSpec(specObj, false);
    const context = {
      resolvedSpec: parsed,
      texts: textsOf(),
      renderStyle: "view",
      layout: "row",
      config: { renderStyle: "view", schemaStyle: "table" },
    };

    const html = renderTemplateToString(endpointTemplate.call(context, false, false));
    assert.ok(
      html.includes("Warehouse inventory operations"),
      "Tag description should be rendered in view mode",
    );
    assert.ok(
      html.includes('data-first-operation-in-tag="true"'),
      "First operation in view mode should have data-first-operation-in-tag",
    );
  });

  it("should render tag description in focused mode only for first operation in tag", async () => {
    const focusedEndpointTemplate = (
      await import("../../packages/rapidoc/src/templates/focused-endpoint-template.js")
    ).default;
    const specObj = {
      openapi: "3.1.0",
      info: { title: "Test Portal", version: "1.0.0" },
      tags: [{ name: "billing", description: "Billing and invoice operations" }],
      paths: {
        "/invoices": {
          get: {
            tags: ["billing"],
            summary: "List invoices",
            responses: { 200: { description: "OK" } },
          },
          post: {
            tags: ["billing"],
            summary: "Create invoice",
            responses: { 201: { description: "Created" } },
          },
        },
      },
    };

    const parsed = await ProcessSpec(specObj, false);
    const firstOpId = parsed.tags[0].paths[0].elementId;
    const secondOpId = parsed.tags[0].paths[1].elementId;

    // First operation focused
    const contextFirst = {
      resolvedSpec: parsed,
      texts: textsOf(),
      renderStyle: "focused",
      focusedElementId: firstOpId,
      layout: "column",
      config: { renderStyle: "focused", schemaStyle: "table" },
      shadowRoot: { getElementById: () => null },
    };

    const htmlFirst = renderTemplateToString(focusedEndpointTemplate.call(contextFirst));
    assert.ok(
      htmlFirst.includes('data-first-operation-in-tag="true"'),
      "First operation in focused mode should have data-first-operation-in-tag",
    );
    assert.ok(
      htmlFirst.includes("Billing and invoice operations"),
      "First operation should display tag description in focused mode",
    );

    // Second operation focused
    const contextSecond = {
      resolvedSpec: parsed,
      texts: textsOf(),
      renderStyle: "focused",
      focusedElementId: secondOpId,
      layout: "column",
      config: { renderStyle: "focused", schemaStyle: "table" },
      shadowRoot: { getElementById: () => null },
    };

    const htmlSecond = renderTemplateToString(focusedEndpointTemplate.call(contextSecond));
    assert.ok(
      !htmlSecond.includes('data-first-operation-in-tag="true"'),
      "Second operation in focused mode should not have data-first-operation-in-tag",
    );
    assert.ok(
      !htmlSecond.includes("Billing and invoice operations"),
      "Second operation should not display tag description in focused mode",
    );
  });

  it("titles a focused operation with its tag's display name, as the navigation does (#1294)", async () => {
    const focusedEndpointTemplate = (
      await import("../../packages/rapidoc/src/templates/focused-endpoint-template.js")
    ).default;
    // x-displayName, else the OpenAPI 3.2 summary, else the name
    for (const [tag, shown] of [
      [{ name: "AdminTag", summary: "Tags" }, "Tags"],
      [{ name: "AdminTag", "x-displayName": "Tags", summary: "Other" }, "Tags"],
      [{ name: "AdminTag" }, "AdminTag"],
    ]) {
      const parsed = await ProcessSpec(
        {
          openapi: "3.2.0",
          info: { title: "Test", version: "1.0.0" },
          tags: [tag],
          paths: {
            "/tags": {
              get: {
                tags: ["AdminTag"],
                summary: "List tags",
                responses: { 200: { description: "OK" } },
              },
            },
          },
        },
        false,
      );
      const context = (focusedElementId) => ({
        resolvedSpec: parsed,
        texts: textsOf(),
        renderStyle: "focused",
        focusedElementId,
        layout: "column",
        config: { renderStyle: "focused", schemaStyle: "table" },
        shadowRoot: { getElementById: () => null },
      });
      // The operation selected, and the first one shown when nothing is
      for (const id of [parsed.tags[0].paths[0].elementId, ""]) {
        const out = renderTemplateToString(focusedEndpointTemplate.call(context(id)));
        const heading = out.match(/<h2 class="rapidoc-heading upper"[^>]*>([^<]*)<\/h2>/);
        assert.equal(heading?.[1], shown, `${JSON.stringify(tag)}, focused on "${id}"`);
      }
    }
  });

  it('should apply overflow-ellipsis by default and overflow-wrap when nav-item-overflow="wrap"', async () => {
    const navbarTemplate = (await import("../../packages/rapidoc/src/templates/navbar-template.js"))
      .default;
    const specObj = {
      openapi: "3.1.0",
      info: { title: "Test Portal", version: "1.0.0" },
      tags: [{ name: "shipping" }],
      paths: {
        "/shipping": {
          get: {
            tags: ["shipping"],
            summary: "Calculate shipping rate",
            responses: { 200: { description: "OK" } },
          },
        },
      },
    };

    const parsed = await ProcessSpec(specObj, false);

    // Default: ellipsis
    const contextDefault = {
      resolvedSpec: parsed,
      texts: textsOf(),
      renderStyle: "read",
      showSideNav: "true",
      showInfo: "true",
      showHeader: "true",
      allowAdvancedSearch: "false",
    };
    const htmlDefault = renderTemplateToString(navbarTemplate.call(contextDefault));
    assert.ok(
      htmlDefault.includes("overflow-ellipsis"),
      "Navbar should have overflow-ellipsis by default",
    );

    // Explicit: wrap
    const contextWrap = {
      ...contextDefault,
      navItemOverflow: "wrap",
    };
    const htmlWrap = renderTemplateToString(navbarTemplate.call(contextWrap));
    assert.ok(
      htmlWrap.includes("overflow-wrap"),
      'Navbar should have overflow-wrap when navItemOverflow="wrap"',
    );
  });

  it("should respect x-tag-expanded for both tags and tag-groups (boolean or string), and no other spelling", async () => {
    const specObj = {
      openapi: "3.1.0",
      info: { title: "Test Portal", version: "1.0.0" },
      "x-tagGroups": [
        {
          name: "Collapsed Group",
          "x-tag-expanded": false,
          tags: ["collapsed-tag", "string-collapsed-tag"],
        },
        {
          name: "Expanded Group",
          "x-tag-expanded": true,
          tags: ["expanded-tag", "camel-tag", "short-tag", "plain-tag"],
          expanded: false,
          displayName: "Not read",
        },
      ],
      tags: [
        { name: "collapsed-tag", "x-tag-expanded": false },
        { name: "string-collapsed-tag", "x-tag-expanded": "false" },
        { name: "expanded-tag", "x-tag-expanded": true },
        { name: "camel-tag", "x-tagExpanded": false },
        { name: "short-tag", "x-expanded": false },
        { name: "plain-tag", expanded: false },
      ],
      paths: {
        "/test1": { get: { tags: ["collapsed-tag"], responses: { 200: { description: "OK" } } } },
        "/test2": {
          get: { tags: ["string-collapsed-tag"], responses: { 200: { description: "OK" } } },
        },
        "/test3": { get: { tags: ["expanded-tag"], responses: { 200: { description: "OK" } } } },
        "/test4": {
          get: {
            tags: ["camel-tag", "short-tag", "plain-tag"],
            responses: { 200: { description: "OK" } },
          },
        },
      },
    };

    const parsed = await ProcessSpec(specObj, false);

    assert.equal(parsed.tagGroups.length, 2);
    assert.equal(parsed.tagGroups[0].expanded, false, "Collapsed Group should have expanded=false");
    assert.equal(parsed.tagGroups[1].expanded, true, "Expanded Group should have expanded=true");

    const collapsedTag = parsed.tags.find((t) => t.name === "collapsed-tag");
    const stringCollapsedTag = parsed.tags.find((t) => t.name === "string-collapsed-tag");
    const expandedTag = parsed.tags.find((t) => t.name === "expanded-tag");

    assert.equal(collapsedTag.expanded, false, "collapsed-tag should have expanded=false");
    assert.equal(
      stringCollapsedTag.expanded,
      false,
      "string-collapsed-tag should have expanded=false",
    );
    assert.equal(expandedTag.expanded, true, "expanded-tag should have expanded=true");
    for (const name of ["camel-tag", "short-tag", "plain-tag"]) {
      assert.equal(parsed.tags.find((t) => t.name === name).expanded, true, name);
    }
    assert.equal(parsed.tagGroups[1].displayName, "Expanded Group", "only x-displayName");

    const { "x-tagGroups": groups, ...rest } = specObj;
    const lowerCase = await ProcessSpec({ ...rest, "x-taggroups": groups }, false);
    assert.deepEqual(lowerCase.tagGroups, [], "x-taggroups is not read");
  });

  it("should auto-expand the parent tag via expandParentNavContainers (a tag group is a fixed label)", async () => {
    const { expandParentNavContainers } =
      await import("../../packages/rapidoc/src/templates/navbar-template.js");

    function createMockElement(className, tagName = "div") {
      const classes = new Set(className.split(" ").filter(Boolean));
      const attributes = {};
      const children = [];
      let parent = null;

      const el = {
        tagName,
        classList: {
          contains: (cls) => classes.has(cls),
          add: (cls) => classes.add(cls),
          remove: (cls) => classes.delete(cls),
          replace: (oldCls, newCls) => {
            classes.delete(oldCls);
            classes.add(newCls);
          },
        },
        setAttribute: (k, v) => {
          attributes[k] = String(v);
        },
        getAttribute: (k) => attributes[k],
        closest: (selector) => {
          let curr = el;
          while (curr) {
            const classMatch =
              selector.startsWith(".") && curr.classList.contains(selector.slice(1));
            if (classMatch) return curr;
            curr = curr.parentElement;
          }
          return null;
        },
        querySelector: (selector) => {
          for (const c of children) {
            if (selector.startsWith(".") && c.classList.contains(selector.slice(1))) return c;
            const match = c.querySelector(selector);
            if (match) return match;
          }
          return null;
        },
        get parentElement() {
          return parent;
        },
        appendChild: (child) => {
          child._setParent(el);
          children.push(child);
        },
        _setParent: (p) => {
          parent = p;
        },
        style: {},
        scrollHeight: 100,
      };
      return el;
    }

    const tagGroupEl = createMockElement("nav-bar-tag-group");
    const groupHeader = createMockElement("nav-bar-tag-group-header");
    tagGroupEl.appendChild(groupHeader);

    const tagAndPathsEl = createMockElement("nav-bar-tag-and-paths collapsed");
    const tagHeader = createMockElement("nav-bar-tag");
    const tagIcon = createMockElement("nav-bar-tag-icon");
    tagHeader.appendChild(tagIcon);
    const pathsUnderTag = createMockElement("nav-bar-paths-under-tag");
    tagAndPathsEl.appendChild(tagHeader);
    tagAndPathsEl.appendChild(pathsUnderTag);
    tagGroupEl.appendChild(tagAndPathsEl);

    const pathEl = createMockElement("nav-bar-path");
    tagAndPathsEl.appendChild(pathEl);

    assert.ok(tagAndPathsEl.classList.contains("collapsed"));

    expandParentNavContainers(pathEl);

    assert.ok(tagAndPathsEl.classList.contains("expanded"));
    assert.equal(
      groupHeader.getAttribute("aria-expanded"),
      undefined,
      "no aria-expanded on a group label",
    );
    assert.equal(tagIcon.getAttribute("aria-expanded"), "true");
  });

  it("should include :has() rules for collapsed active parents in nav-styles", async () => {
    const NavStyles = (await import("../../packages/rapidoc/src/styles/nav-styles.js")).default;
    const cssText = NavStyles.cssText;
    assert.ok(
      cssText.includes(".nav-bar-tag-and-paths.collapsed:has(.nav-bar-path.active) > .nav-bar-tag"),
      "Should style collapsed tag containing active path",
    );
    assert.ok(
      !cssText.includes(".nav-bar-tag-group.collapsed"),
      "A tag group is a fixed section label: it never collapses",
    );
  });

  it("should include both x-tagGroups and remaining left-out tags in navbar", async () => {
    const navbarTemplate = (await import("../../packages/rapidoc/src/templates/navbar-template.js"))
      .default;
    const specObj = {
      openapi: "3.1.0",
      info: { title: "Test Portal", version: "1.0.0" },
      "x-tagGroups": [
        {
          name: "Core Group",
          tags: ["grouped-tag"],
        },
      ],
      tags: [
        { name: "grouped-tag", description: "Grouped tag desc" },
        { name: "standalone-tag", description: "Left out tag desc" },
      ],
      paths: {
        "/grouped": {
          get: {
            tags: ["grouped-tag"],
            summary: "Grouped Op",
            responses: { 200: { description: "OK" } },
          },
        },
        "/standalone": {
          get: {
            tags: ["standalone-tag"],
            summary: "Standalone Op",
            responses: { 200: { description: "OK" } },
          },
        },
      },
    };

    const parsed = await ProcessSpec(specObj, false);
    const context = {
      resolvedSpec: parsed,
      texts: textsOf(),
      renderStyle: "read",
      showSideNav: "true",
      showInfo: "false",
      showHeader: "true",
      allowAdvancedSearch: "false",
    };

    const html = renderTemplateToString(navbarTemplate.call(context));
    // Verify tag group is rendered
    assert.ok(html.includes("Core Group"), "Should render Core Group");
    assert.ok(html.includes("grouped-tag"), "Should render grouped-tag under group");
    assert.ok(html.includes("Grouped Op"), "Should render Grouped Op");

    // Verify left-out standalone tag is ALSO rendered
    assert.ok(html.includes("standalone-tag"), "Should render left-out standalone-tag");
    assert.ok(html.includes("Standalone Op"), "Should render Standalone Op under left-out tag");
  });

  it("should associate untagged operations with General tag and render it in navbar", async () => {
    const navbarTemplate = (await import("../../packages/rapidoc/src/templates/navbar-template.js"))
      .default;
    const specObj = {
      openapi: "3.1.0",
      info: { title: "Test Portal", version: "1.0.0" },
      paths: {
        "/health": {
          get: {
            summary: "Health check",
            responses: { 200: { description: "OK" } },
          },
        },
        "/version": {
          get: {
            summary: "Version check",
            responses: { 200: { description: "OK" } },
          },
        },
      },
    };

    const parsed = await ProcessSpec(specObj, false);
    const generalTag = parsed.tags.find((t) => t.name === "General");
    assert.ok(generalTag, "General tag should be created for untagged operations");
    assert.equal(generalTag.paths.length, 2);

    const context = {
      resolvedSpec: parsed,
      texts: textsOf(),
      renderStyle: "focused",
      showSideNav: "true",
      showInfo: "false",
      showHeader: "true",
      allowAdvancedSearch: "false",
    };

    const html = renderTemplateToString(navbarTemplate.call(context));
    assert.ok(html.includes("General"), "Navbar should render General tag");
    assert.ok(html.includes("Health check"), "Navbar should render Health check under General");
    assert.ok(html.includes("Version check"), "Navbar should render Version check under General");
  });

  it("should exclude x-internal and x-hidden operations, tags, and groups from navigation", async () => {
    const navbarTemplate = (await import("../../packages/rapidoc/src/templates/navbar-template.js"))
      .default;
    const specObj = {
      openapi: "3.1.0",
      info: { title: "Test Portal", version: "1.0.0" },
      "x-tagGroups": [
        {
          name: "Public Group",
          tags: ["public-tag", "mixed-tag"],
        },
        {
          name: "Hidden Group",
          "x-hidden": true,
          tags: ["hidden-group-tag"],
        },
      ],
      tags: [
        { name: "public-tag" },
        { name: "mixed-tag" },
        { name: "hidden-group-tag" },
        { name: "internal-tag", "x-internal": true },
      ],
      paths: {
        "/public": {
          get: {
            tags: ["public-tag"],
            summary: "Visible Public Op",
            responses: { 200: { description: "OK" } },
          },
        },
        "/mixed/public": {
          get: {
            tags: ["mixed-tag"],
            summary: "Visible In Mixed Tag",
            responses: { 200: { description: "OK" } },
          },
        },
        "/mixed/internal": {
          get: {
            tags: ["mixed-tag"],
            summary: "Secret Internal Op",
            "x-internal": true,
            responses: { 200: { description: "OK" } },
          },
        },
        "/mixed/hidden": {
          get: {
            tags: ["mixed-tag"],
            summary: "Hidden Op",
            "x-hidden": true,
            responses: { 200: { description: "OK" } },
          },
        },
        "/internal-tag-op": {
          get: {
            tags: ["internal-tag"],
            summary: "Op In Internal Tag",
            responses: { 200: { description: "OK" } },
          },
        },
        "/hidden-group-op": {
          get: {
            tags: ["hidden-group-tag"],
            summary: "Op In Hidden Group",
            responses: { 200: { description: "OK" } },
          },
        },
      },
    };

    const parsed = await ProcessSpec(specObj, false);
    const context = {
      resolvedSpec: parsed,
      texts: textsOf(),
      renderStyle: "focused",
      showSideNav: "true",
      showInfo: "false",
      showHeader: "true",
      allowAdvancedSearch: "false",
    };

    const html = renderTemplateToString(navbarTemplate.call(context));

    // Visible items
    assert.ok(html.includes("Public Group"), "Public Group should be rendered");
    assert.ok(html.includes("Visible Public Op"), "Visible Public Op should be rendered");
    assert.ok(html.includes("Visible In Mixed Tag"), "Visible In Mixed Tag should be rendered");

    // Excluded items
    assert.ok(!html.includes("Secret Internal Op"), "x-internal operation must not be in navbar");
    assert.ok(!html.includes("Hidden Op"), "x-hidden operation must not be in navbar");
    assert.ok(!html.includes("internal-tag"), "x-internal tag must not be in navbar");
    assert.ok(
      !html.includes("Op In Internal Tag"),
      "Operations under x-internal tag must not be in navbar",
    );
    assert.ok(!html.includes("Hidden Group"), "x-hidden tag group must not be in navbar");
    assert.ok(
      !html.includes("Op In Hidden Group"),
      "Operations under x-hidden group must not be in navbar",
    );
  });

  it("should parse and render user shipment spec with tagGroups, remaining tags, and General tag", async () => {
    const fs = await import("node:fs/promises");
    const path = await import("node:path");
    const navbarTemplate = (await import("../../packages/rapidoc/src/templates/navbar-template.js"))
      .default;

    const shipmentSpecPath = path.resolve("sites/rapidoc/public/specs-test/shipment.json");
    const specRaw = await fs.readFile(shipmentSpecPath, "utf8");
    const specObj = JSON.parse(specRaw);

    const parsed = await ProcessSpec(specObj, false);

    // Groups check
    assert.equal(parsed.tagGroups.length, 2);
    assert.equal(parsed.tagGroups[0].name, "Shipment");
    assert.equal(parsed.tagGroups[1].name, "Billing & International");

    // General tag check (health & version)
    const generalTag = parsed.tags.find((t) => t.name === "General");
    assert.ok(generalTag, "General tag should be created for /health and /version");
    assert.ok(generalTag.paths.some((p) => p.path === "/health"));
    assert.ok(generalTag.paths.some((p) => p.path === "/version"));

    // Remaining tags check
    const context = {
      resolvedSpec: parsed,
      texts: textsOf(),
      renderStyle: "focused",
      showSideNav: "true",
      showInfo: "false",
      showHeader: "true",
      allowAdvancedSearch: "false",
    };

    const html = renderTemplateToString(navbarTemplate.call(context));

    // Tag groups rendered
    assert.ok(html.includes("Shipment"), "Should render Shipment group");
    assert.ok(
      html.includes("Billing &amp; International"),
      "Should render Billing & International group (HTML-escaped)",
    );
    assert.ok(html.includes("Shipment Management"), "Should render Shipment Management in group");
    assert.ok(
      html.includes("Rates &amp; Billing"),
      "Should render Rates & Billing in group (HTML-escaped)",
    );

    // Left-out tags rendered
    assert.ok(html.includes("Documentation"), "Should render left-out Documentation tag");
    assert.ok(html.includes("Schemas"), "Should render left-out Schemas tag");
    assert.ok(
      html.includes("Organization Management"),
      "Should render left-out Organization Management tag",
    );
    assert.ok(html.includes("Route Planning"), "Should render left-out Route Planning tag");
    assert.ok(html.includes("Authentication"), "Should render left-out Authentication tag");
    assert.ok(html.includes("General"), "Should render left-out General tag");
  });
});
