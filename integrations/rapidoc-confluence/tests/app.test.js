// The two resources in headless Chrome, with a stub for the Forge bridge, under a policy like
// Forge's: own files only, inline styles allowed. What only Confluence can show (the real bridge,
// policy, download redirect and iframe height) needs a deployed app.
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { launchTestBrowser } from "../../../tests/helpers/test-harness.js";
import { buildApp } from "../scripts/build.mjs";

const CSP = "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:";
const SPEC = `openapi: 3.1.0
info: { title: Orders, version: 1.0.0 }
servers: [{ url: https://api.example.com }]
paths:
  /orders/{orderId}:
    get:
      summary: Get an order
      parameters:
        - { name: orderId, in: path, required: true, schema: { type: string }, example: ord_1 }
      responses:
        "200":
          description: OK
          content:
            application/json:
              schema: { type: object, properties: { status: { type: string, example: paid } } }
    delete: { summary: Cancel an order, responses: { "204": { description: Gone } } }
`;
const SAVED = {
  pageId: "42",
  attachmentId: "att1",
  operation: "GET /orders/{orderId}",
  display: "collapsed",
  tryMode: "mock",
};

// A page that sizes the viewer's frame to its content as Confluence does. iframe-resizer comes with
// @forge/bridge; the test adds its frame side to the viewer, as Forge adds its own scripts.
const RESIZER = path.join(import.meta.dirname, "../node_modules/iframe-resizer/js");
const HOST_PAGE = `<!doctype html><body style="margin: 0">
<iframe id="frame" src="/viewer/" style="width: 800px; border: 0"></iframe>
<script src="/resizer/iframeResizer.js"></script>
<script>iFrameResize({ checkOrigin: false }, "#frame")</script>`;

let dir, server, base, browser;

before(async () => {
  dir = await mkdtemp(path.join(os.tmpdir(), "rapidoc-confluence-"));
  await buildApp(dir, { "@forge/bridge": path.join(import.meta.dirname, "bridge-stub.js") });
  server = http.createServer(async (req, res) => {
    if (req.url === "/host/") {
      res.writeHead(200, { "content-type": "text/html" });
      res.end(HOST_PAGE);
      return;
    }
    if (req.url.startsWith("/resizer/")) {
      res.writeHead(200, { "content-type": "text/javascript" });
      res.end(await readFile(path.join(RESIZER, path.basename(req.url))));
      return;
    }
    const file = req.url.endsWith("/") ? `${req.url}index.html` : req.url;
    const body = await readFile(path.join(dir, file)).catch(() => null);
    const type = file.endsWith(".html") ? "text/html" : "text/javascript";
    res.writeHead(body ? 200 : 404, { "content-type": type, "content-security-policy": CSP });
    res.end(body);
  });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  base = `http://127.0.0.1:${server.address().port}`;
  browser = await launchTestBrowser();
});

after(async () => {
  await browser?.close();
  server?.close();
  await rm(dir, { recursive: true, force: true });
});

async function open(resource, forge, width = 1280) {
  const page = await browser.newPage({ viewport: { width, height: 760 } });
  page.setDefaultTimeout(5000);
  page.problems = [];
  page.on("pageerror", (err) => page.problems.push(err.message));
  page.on("request", (req) => {
    if (!req.url().startsWith(`${base}/${resource}/`)) page.problems.push(req.url());
  });
  await page.exposeFunction("reportViolation", (text) => page.problems.push(text));
  await page.addInitScript((value) => {
    window.forge = value;
    document.addEventListener("securitypolicyviolation", (e) =>
      window.reportViolation(`${e.violatedDirective} ${e.blockedURI}`),
    );
  }, { colorMode: "light", spec: SPEC, ...forge });
  await page.goto(`${base}/${resource}/`);
  return page;
}

/** Waits until the attribute that has Confluence measure again carries the element's height. */
const heightReported = (page, tag) =>
  page.waitForFunction(
    (name) =>
      document.body.dataset.contentHeight === String(document.querySelector(name).offsetHeight),
    tag,
  );

test("a collapsed operation opens on a click", async () => {
  const page = await open("viewer", { config: SAVED });
  const mini = page.locator("rapi-doc-mini");
  await mini.getByText("/orders/{orderId}").first().waitFor();
  const tryButton = mini.getByRole("button", { name: /^try/i });
  assert.equal(await tryButton.count(), 0);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/collapsed.png` });
  await mini.getByText("/orders/{orderId}").first().click();
  await tryButton.waitFor();
  assert.deepEqual(page.problems, []);
});

test("a macro has Confluence's background and text colors", async () => {
  const colors = (page, tag) =>
    page.locator(tag).evaluate((el) => {
      const { backgroundColor, color } = getComputedStyle(el);
      return [backgroundColor, color];
    });
  // Without Confluence's tokens, its values are the fallback
  const light = await open("viewer", { config: SAVED });
  await light.locator("rapi-doc-mini").getByText("/orders/{orderId}").first().waitFor();
  assert.deepEqual(await colors(light, "rapi-doc-mini"), ["rgb(255, 255, 255)", "rgb(41, 42, 46)"]);
  const dark = await open("viewer", { config: SAVED, colorMode: "dark" });
  await dark.locator("rapi-doc-mini").getByText("/orders/{orderId}").first().waitFor();
  assert.deepEqual(await colors(dark, "rapi-doc-mini"), ["rgb(31, 31, 33)", "rgb(191, 193, 196)"]);
  await dark.evaluate(() => {
    document.documentElement.style.setProperty("--ds-surface", "rgb(1, 2, 3)");
    document.documentElement.style.setProperty("--ds-text", "rgb(4, 5, 6)");
  });
  assert.deepEqual(await colors(dark, "rapi-doc-mini"), ["rgb(1, 2, 3)", "rgb(4, 5, 6)"]);
});

test("the frame follows an operation that opens and closes", async () => {
  const page = await browser.newPage({ viewport: { width: 1000, height: 800 } });
  await page.addInitScript((value) => (window.forge = value), {
    colorMode: "light",
    spec: SPEC,
    config: SAVED,
  });
  await page.route("**/viewer/", async (route) => {
    const response = await route.fetch();
    const script = '<head><script src="/resizer/iframeResizer.contentWindow.js"></script>';
    await route.fulfill({ response, body: (await response.text()).replace("<head>", script) });
  });
  await page.goto(`${base}/host/`);
  const mini = page.frameLocator("#frame").locator("rapi-doc-mini");
  await mini.getByText("/orders/{orderId}").first().waitFor();
  const heightBecomes = (test) =>
    page.waitForFunction(
      ([low, high]) => {
        const { offsetHeight } = document.getElementById("frame");
        return offsetHeight >= low && offsetHeight <= high;
      },
      test,
      { timeout: 3000 },
    );
  // Not the frame's height so far, which can still be that of the loading message
  const collapsed = await mini.evaluate((el) => el.offsetHeight);
  await heightBecomes([collapsed, collapsed]);
  // The resizer also measures on mouse down and up, before the click opens the operation. An
  // instant click hides a missed measurement, so hold the button as a person does.
  await page.mouse.move(300, 20);
  const press = async () => {
    await page.mouse.down();
    await page.waitForTimeout(150);
    await page.mouse.up();
  };
  await press();
  await heightBecomes([200, 5000]);
  await press();
  await heightBecomes([collapsed, collapsed]);
});

test("the viewer shows the chosen operation only, and Try answers without a request", async () => {
  // Macros saved before the display setting existed have none: they stay expanded
  const page = await open("viewer", { config: { ...SAVED, display: undefined } });
  const mini = page.locator("rapi-doc-mini");
  await mini.getByText("Get an order").first().waitFor();
  assert.equal(await mini.getByText("Cancel an order").count(), 0);
  assert.equal(await mini.getAttribute("color-scheme"), "light");
  assert.equal(await mini.getByText("API Server").isVisible(), false);
  await mini.getByRole("button", { name: /^try/i }).click();
  await mini.getByText(/OK:200/).waitFor();
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/viewer.png`, fullPage: true });
  assert.deepEqual(page.problems, []);
});

test("the viewer follows Confluence into dark mode, and has no Try when it is off", async () => {
  const page = await open("viewer", { config: { ...SAVED, display: "expanded", tryMode: "off" } });
  const mini = page.locator("rapi-doc-mini");
  await mini.getByText("Get an order").first().waitFor();
  assert.equal(await mini.getByRole("button", { name: /^try/i }).count(), 0);
  await page.evaluate(() => (document.documentElement.dataset.colorMode = "dark"));
  await page.locator('rapi-doc-mini[color-scheme="dark"]').waitFor();
});

test("the viewer says why it shows nothing", async () => {
  const cases = [
    [undefined, /Edit this macro/],
    [{ ...SAVED, operation: "GET /gone" }, /GET \/gone is no longer in the OpenAPI spec/],
    [{ ...SAVED, attachmentId: "att9" }, /Confluence answered 404/],
  ];
  for (const [config, expected] of cases) {
    const page = await open("viewer", { config });
    await page.locator("#message", { hasText: expected }).waitFor({ timeout: 5000 });
  }
});

test("the config lists specs and operations, and saves the choice", async () => {
  const page = await open("config", {});
  await page.locator("#operation option").nth(1).waitFor({ state: "attached" });
  assert.deepEqual(await page.locator("#spec option").allTextContents(), ["orders.yaml"]);
  await page.selectOption("#operation", "GET /orders/{orderId}");
  await page.selectOption("#display", "collapsed");
  await page.selectOption("#tryMode", "mock");
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/config.png` });
  await page.getByRole("button", { name: "Save" }).click();
  await page.waitForFunction(() => window.forge.submitted);
  assert.deepEqual(await page.evaluate(() => window.forge.submitted), { config: SAVED });
  assert.deepEqual(page.problems, []);
});

test("the reference shows the whole API in a fixed height", async () => {
  const config = { pageId: "42", attachmentId: "att1", tryMode: "off" };
  for (const width of [760, 1200]) {
    const page = await open("viewer", { moduleKey: "rapidoc-reference", config }, width);
    const doc = page.locator("rapi-doc");
    // Both operations are in the navigation, which is a closed menu at the narrow width
    await doc.getByText("Cancel an order").first().waitFor({ state: "attached" });
    await doc.getByText("Get an order").first().waitFor({ state: "attached" });
    assert.equal(await doc.evaluate((el) => el.offsetHeight), 700);
    assert.equal(await page.evaluate(() => document.documentElement.scrollHeight), 760);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    if (process.env.SHOTS)
      await page.screenshot({ path: `${process.env.SHOTS}/reference-${width}.png`, fullPage: true });
    assert.deepEqual(page.problems, []);
  }
});

test("the reference as a list grows with the operation opened", async () => {
  const config = { pageId: "42", attachmentId: "att1", layout: "view", tryMode: "off" };
  const page = await open("viewer", { moduleKey: "rapidoc-reference", config }, 760);
  const doc = page.locator("rapi-doc");
  await doc.getByText("/orders/{orderId}").nth(1).waitFor();
  const height = () => doc.evaluate((el) => el.offsetHeight);
  const before = await height();
  await doc.getByText("/orders/{orderId}").first().click();
  await doc.getByText("PATH PARAMETERS").first().waitFor();
  assert.ok((await height()) > before + 100);
  // Nothing scrolls inside: the element is as tall as the page
  await heightReported(page, "rapi-doc");
  assert.equal(await page.evaluate(() => document.documentElement.scrollHeight), Math.max(760, await height()));
  assert.deepEqual(page.problems, []);
});

test("the reference without its info opens the first operation, with no server or sign-in", async () => {
  const config = { pageId: "42", attachmentId: "att1", info: "hide", tryMode: "mock" };
  const page = await open("viewer", { moduleKey: "rapidoc-reference", config });
  const doc = page.locator("rapi-doc");
  await doc.getByRole("button", { name: /^try/i }).waitFor();
  assert.equal(await doc.getByText("API Server").isVisible(), false);
  assert.equal(await doc.getByText("Authentication", { exact: true }).first().isVisible(), false);
  assert.equal(await doc.getByText("Overview").count(), 0);
  assert.deepEqual(page.problems, []);
});

// Its sources: a web address (read from the attachment orders.yaml) and another Arazzo file
const FLOW = `arazzo: 1.0.1
info: { title: Order workflows, version: 1.0.0 }
sourceDescriptions:
  - { name: orders, url: "https://api.example.com/specs/orders.yaml?v=2", type: openapi }
  - { name: refunds, url: ./flows/refund%20flow.yaml, type: arazzo }
workflows:
  - workflowId: cancelOrder
    summary: Cancel an order
    steps:
      - { stepId: find, operationId: getOrder }
      - { stepId: refund, workflowId: $sourceDescriptions.refunds.refundOrder }
  - workflowId: trackOrder
    summary: Track an order
    steps:
      - { stepId: look, operationId: getOrder }
`;
const REFUNDS = `arazzo: 1.0.1
info: { title: Refunds, version: 1.0.0 }
sourceDescriptions:
  - { name: orders, url: ../orders.yaml, type: openapi }
workflows:
  - workflowId: refundOrder
    steps:
      - { stepId: check, operationId: getOrder }
`;
const FLOW_PAGE = {
  moduleKey: "rapiflow-workflow",
  spec: SPEC.replace("summary: Get an order\n", "summary: Get an order\n      operationId: getOrder\n"),
  files: { "order.arazzo.yaml": FLOW, "refund flow.yaml": REFUNDS },
};
const FLOW_SAVED = { pageId: "42", attachmentId: "file0" };

test("a workflow is drawn from the page's attachments only", async () => {
  const config = { ...FLOW_SAVED, workflow: "cancelOrder", view: "compact" };
  const page = await open("viewer", { ...FLOW_PAGE, config }, 760);
  const flow = page.locator("rapi-flow");
  await flow.getByText("/orders/{orderId}").first().waitFor();
  assert.deepEqual(await flow.evaluate((el) => el.problems), []);
  assert.equal(await flow.getByText("Track an order").count(), 0);
  assert.equal(await flow.getByRole("button", { name: /^run/i }).count(), 0);
  await heightReported(page, "rapi-flow");
  assert.deepEqual(page.problems, []);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/flow.png`, fullPage: true });
});

test("a step's API details open in a dialog", async () => {
  const forge = { ...FLOW_PAGE, config: { ...FLOW_SAVED, workflow: "cancelOrder" } };
  const page = await open("viewer", forge, 760);
  const step = (id) => page.locator(`rapi-flow .rf-step[data-step-id="${id}"]`);
  const dialogs = () => page.evaluate(() => window.forge.dialogs ?? []);
  await step("find").click();
  await step("find").click(); // one dialog at a time
  const context = {
    pageId: "42",
    attachmentId: "att1",
    operation: "GET /orders/{orderId}",
    stepId: "find",
  };
  assert.deepEqual(await dialogs(), [{ size: "xlarge", context }]);
  await page.evaluate(() => window.forge.closeDialog());
  // A step that calls a workflow of another file goes there; that file's steps have details too
  await step("refund").click();
  await step("check").click();
  assert.deepEqual((await dialogs())[1].context, { ...context, stepId: "check" });
  assert.deepEqual(page.problems, []);

  const dialog = await open("viewer", { ...forge, modal: context }, 968);
  await dialog.getByRole("heading", { name: "find", exact: true }).waitFor();
  await dialog.locator("rapi-doc-mini").getByText("PATH PARAMETERS").first().waitFor();
  assert.equal(await dialog.locator("rapi-flow").count(), 0);
  await dialog.getByRole("button", { name: "Close" }).click();
  assert.equal(await dialog.evaluate(() => window.forge.closed), true);
  assert.deepEqual(dialog.problems, []);
});

test("no dialog when details are off or the step's spec is not attached", async () => {
  const config = { ...FLOW_SAVED, workflow: "trackOrder" };
  const missing = FLOW.replace("orders.yaml", "elsewhere.yaml");
  for (const forge of [
    { ...FLOW_PAGE, config: { ...config, details: "off" } },
    { ...FLOW_PAGE, config, files: { "order.arazzo.yaml": missing } },
  ]) {
    const page = await open("viewer", forge, 760);
    await page.locator('rapi-flow .rf-step[data-step-id="look"]').click();
    await page.waitForTimeout(100);
    assert.equal(await page.evaluate(() => window.forge.dialogs), undefined);
  }
});

test("a value's step name goes to that step, without a dialog", async () => {
  const flow = FLOW.replace(
    "- { stepId: look, operationId: getOrder }",
    `- { stepId: look, operationId: getOrder, outputs: { id: $response.body#/id } }
      - stepId: again
        operationId: getOrder
        parameters: [{ name: orderId, in: path, value: $steps.look.outputs.id }]`,
  );
  const files = { ...FLOW_PAGE.files, "order.arazzo.yaml": flow };
  const config = { ...FLOW_SAVED, workflow: "trackOrder" };
  const page = await open("viewer", { ...FLOW_PAGE, files, config }, 760);
  await page.locator('rapi-flow .rf-jump[data-from-step="look"]').first().click();
  await page.waitForFunction(() => document.querySelector("rapi-flow").selectedStepId === "look");
  assert.equal(await page.evaluate(() => window.forge.dialogs), undefined);
  // By keyboard, a step opens as on a click
  await page.locator('rapi-flow .rf-step[data-step-id="again"]').press("Enter");
  assert.equal(await page.evaluate(() => window.forge.dialogs?.[0].context.stepId), "again");
});

test("without one chosen, readers pick a workflow; the animation plays", async () => {
  const config = { ...FLOW_SAVED, workflow: "", view: "minimal", animate: "happy" };
  const page = await open("viewer", { ...FLOW_PAGE, config }, 760);
  await page.evaluate(() =>
    document.addEventListener("animate-step", () => (window.played = true), true),
  );
  const flow = page.locator("rapi-flow");
  await flow.locator("select").first().selectOption("trackOrder");
  await page.waitForFunction(() => document.querySelector("rapi-flow").workflowId === "trackOrder");
  await page.waitForFunction(() => window.played);
  assert.deepEqual(page.problems, []);
});

test("the workflow's config picks an Arazzo file and names the specs to attach", async () => {
  const { "refund flow.yaml": _, ...files } = FLOW_PAGE.files;
  const page = await open("config", { ...FLOW_PAGE, files });
  await page.locator("#message", { hasText: "also attach refund flow.yaml" }).waitFor();
  assert.equal(await page.locator("#spec option:checked").textContent(), "order.arazzo.yaml");
  assert.deepEqual(await page.locator("#workflow option").allTextContents(), [
    "All workflows, readers pick one",
    "cancelOrder (Cancel an order)",
    "trackOrder (Track an order)",
  ]);
  assert.equal(await page.locator("#tryMode").isVisible(), false);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/flow-config.png` });
  // An OpenAPI file can't be saved
  await page.selectOption("#spec", "att1");
  await page.locator("#message", { hasText: "not an Arazzo spec" }).waitFor();
  assert.equal(await page.getByRole("button", { name: "Save" }).isDisabled(), true);
  await page.selectOption("#spec", "file0");
  await page.selectOption("#workflow", "trackOrder");
  await page.getByRole("button", { name: "Save" }).click();
  await page.waitForFunction(() => window.forge.submitted);
  assert.deepEqual(await page.evaluate(() => window.forge.submitted), {
    config: { ...FLOW_SAVED, workflow: "trackOrder", view: "compact", info: "show", details: "dialog", animate: "off" },
  });
  assert.deepEqual(page.problems, []);
});

const upload = (page, files) =>
  page.locator("#files").setInputFiles(
    Object.entries(files).map(([name, text]) => ({
      name,
      mimeType: "application/yaml",
      buffer: Buffer.from(text),
    })),
  );
const uploads = (page) => page.evaluate(() => window.forge.uploads);
const ATTACHMENTS = "/wiki/rest/api/content/42/child/attachment";

test("a file is uploaded from the form to a page without one", async () => {
  const page = await open("config", { spec: "", isDraft: true });
  await page.locator("#message", { hasText: "no OpenAPI spec yet" }).waitFor();
  assert.equal(await page.locator("#save").isDisabled(), true);
  await upload(page, { "notes.yaml": "just: notes" });
  await page.locator("#message", { hasText: "notes.yaml is not an OpenAPI spec" }).waitFor();
  await upload(page, { "order.arazzo.yaml": FLOW });
  await page.locator("#message", { hasText: "RapiFlow workflow macro shows Arazzo specs" }).waitFor();
  assert.equal(await uploads(page), undefined);
  await upload(page, { "orders.yaml": SPEC });
  await page.locator("#save:enabled").waitFor();
  const sent = { url: ATTACHMENTS, name: "orders.yaml", minorEdit: "true" };
  assert.deepEqual(await uploads(page), [sent, { ...sent, url: `${ATTACHMENTS}?status=draft` }]);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/upload.png` });
  await page.getByRole("button", { name: "Save" }).click();
  await page.waitForFunction(() => window.forge.submitted);
  const { config } = await page.evaluate(() => window.forge.submitted);
  assert.equal(config.attachmentId, "att1");
  assert.equal(config.operation, "GET /orders/{orderId}");
  assert.deepEqual(page.problems, []);
});

test("uploading a new version, or a workflow's missing spec, keeps what is picked", async () => {
  const page = await open("config", {});
  await page.locator("#save:enabled").waitFor();
  await page.selectOption("#operation", "DELETE /orders/{orderId}");
  await upload(page, { "orders.yaml": SPEC.replace("Cancel an order", "Void an order") });
  await page.locator("#operation option", { hasText: "Void an order" }).waitFor({ state: "attached" });
  assert.equal(await page.inputValue("#operation"), "DELETE /orders/{orderId}");
  assert.equal(await page.locator("#spec option").count(), 1);

  const { "refund flow.yaml": refunds, ...files } = FLOW_PAGE.files;
  const flow = await open("config", { ...FLOW_PAGE, files });
  await flow.locator("#message", { hasText: "also attach refund flow.yaml" }).waitFor();
  await flow.selectOption("#workflow", "trackOrder");
  await upload(flow, { "orders.yaml": FLOW_PAGE.spec, "refund flow.yaml": refunds });
  await flow.waitForFunction(() => window.forge.uploads?.length === 2);
  await flow.locator("#save:enabled").waitFor();
  assert.equal(await flow.locator("#message").textContent(), "");
});

test("an upload never goes to the page a macro was copied from, and says when refused", async () => {
  const page = await open("config", { config: { ...SAVED, pageId: "7" }, uploadStatus: [403] });
  await page.locator("#upload:enabled").waitFor();
  await upload(page, { "orders.yaml": SPEC });
  await page.locator("#message", { hasText: "not allowed to attach files" }).waitFor();
  await upload(page, { "orders.yaml": SPEC });
  await page.locator("#save:enabled").waitFor();
  assert.deepEqual((await uploads(page)).map((u) => u.url), [ATTACHMENTS, ATTACHMENTS]);
  await page.getByRole("button", { name: "Save" }).click();
  await page.waitForFunction(() => window.forge.submitted);
  assert.equal(await page.evaluate(() => window.forge.submitted.config.pageId), "42");
});

test("links open through Confluence, in both macros", async () => {
  const spec = SPEC.replace(
    "version: 1.0.0 }",
    'version: 1.0.0, termsOfService: "https://example.com/terms", contact: { email: a@example.com } }',
  ).replace("summary: Get an order\n", 'summary: Get an order\n      description: "[Guide](https://example.com/guide) [Wiki](/wiki/x) [File](docs/x.md)"\n');
  const saved = { pageId: "42", attachmentId: "att1", tryMode: "off" };
  const macros = [
    [
      { moduleKey: "rapidoc-reference", config: { ...saved, layout: "view" } },
      ["Terms of Service", "a@example.com"],
      ["https://example.com/terms", "mailto:a@example.com"],
    ],
    [
      { config: { ...saved, operation: "GET /orders/{orderId}", display: "expanded" } },
      ["Guide", "Wiki", "File"],
      ["https://example.com/guide", "/wiki/x"],
    ],
  ];
  for (const [forge, links, opened] of macros) {
    const page = await open("viewer", { ...forge, spec });
    const url = page.url();
    for (const name of links) await page.getByRole("link", { name }).first().click();
    assert.deepEqual(await page.evaluate(() => window.forge.opened), opened);
    assert.equal(page.url(), url);
    assert.deepEqual(page.problems, []);
  }
});

test("a link to another site without its https: is not taken for a path of this one", async () => {
  const description =
    '[One](//example.com/a) <a href="/\\example.com/b">Two</a> [Three](/wiki/x?a=1#b)';
  const spec = SPEC.replace("title: Orders,", `title: Orders, description: '${description}',`);
  const config = { pageId: "42", attachmentId: "att1", layout: "view", info: "show" };
  const page = await open("viewer", { moduleKey: "rapidoc-reference", config, spec });
  for (const name of ["One", "Two", "Three"]) await page.getByRole("link", { name }).click();
  assert.deepEqual(await page.evaluate(() => window.forge.opened), [
    "https://example.com/a",
    "https://example.com/b",
    "/wiki/x?a=1#b",
  ]);
});

test("the form lists every attachment of a page that has many", async () => {
  const page = await open("config", { isLongList: true });
  await page.waitForFunction(() => document.getElementById("spec").options.length === 2);
  const titles = await page.locator("#spec option").allTextContents();
  assert.deepEqual(titles, ["first.yaml", "orders.yaml"]);
});

test("a reference saved before there was a layout keeps the navigation", async () => {
  const config = { pageId: "42", attachmentId: "att1", tryMode: "off" };
  const page = await open("config", { moduleKey: "rapidoc-reference", config });
  await page.locator("#spec option").first().waitFor({ state: "attached" });
  assert.equal(await page.inputValue("#layout"), "focused");
});

test("the reference's config asks for no operation", async () => {
  const page = await open("config", { moduleKey: "rapidoc-reference" });
  await page.locator("#save:enabled").waitFor();
  assert.equal(await page.locator("#operation").isVisible(), false);
  assert.equal(await page.locator("#display").isVisible(), false);
  assert.equal(await page.inputValue("#layout"), "view");
  await page.selectOption("#info", "hide");
  await page.getByRole("button", { name: "Save" }).click();
  await page.waitForFunction(() => window.forge.submitted);
  assert.deepEqual(await page.evaluate(() => window.forge.submitted), {
    config: { pageId: "42", attachmentId: "att1", layout: "view", info: "hide", tryMode: "off" },
  });
});
