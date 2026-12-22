import { view } from "@forge/bridge";
import {
  listOperations,
  listSpecs,
  listWorkflows,
  readSpec,
  readWorkflows,
} from "../shared/spec.js";

const $ = (id) => document.getElementById(id);
const say = (text) => ($("message").textContent = text);
const option = ({ id, summary }) => ({ value: id, text: summary ? `${id} (${summary})` : id });

/**
 * Each macro, by its key in manifest.yml: `kind` is its name in the form's data-for, `fields` the
 * controls it saves, by id, and `read` reads the picked file, fills what depends on it and returns
 * what to tell the author.
 */
const MACROS = {
  "rapidoc-operation": {
    kind: "operation",
    fields: ["operation", "display", "tryMode"],
    async read(pageId, attachmentId) {
      const operations = listOperations(await readSpec(pageId, attachmentId));
      return {
        select: "operation",
        options: operations.map(option),
        note: operations.length ? "" : "This spec has no operations.",
      };
    },
  },
  "rapidoc-reference": {
    kind: "reference",
    fields: ["layout", "info", "tryMode"],
    async read(pageId, attachmentId) {
      const count = listOperations(await readSpec(pageId, attachmentId)).length;
      return { note: count ? "" : "This spec has no operations." };
    },
  },
  "rapiflow-workflow": {
    kind: "workflow",
    label: "Arazzo file attached to this page",
    fields: ["workflow", "view", "info", "details", "animate"],
    async read(pageId, attachmentId) {
      const { arazzo, missing } = await readWorkflows(pageId, attachmentId);
      const workflows = listWorkflows(arazzo);
      const all = { value: "", text: "All workflows, readers pick one" };
      return {
        select: "workflow",
        options: [...(workflows.length > 1 ? [all] : []), ...workflows.map(option)],
        note: !workflows.length
          ? "This file has no workflows."
          : missing.length
            ? `To show each step's method and path, also attach ${missing.join(", ")} to this page.`
            : "",
      };
    },
  },
};

function fill(select, options, selected) {
  select.replaceChildren(...options.map(({ value, text }) => new Option(text, value)));
  if (options.some((o) => o.value === selected)) select.value = selected;
}

async function start() {
  await view.theme.enable();
  const { extension, moduleKey } = await view.getContext();
  const macro = MACROS[moduleKey];
  const saved = { ...extension.config };
  // Macros saved before there was a choice show the navigation
  if (saved.attachmentId) saved.layout ??= "focused";
  // A macro copied to another page keeps reading the page its spec is attached to
  const pageId = saved.pageId ?? extension.content.id;
  for (const label of document.querySelectorAll("[data-for]")) {
    label.hidden = !label.dataset.for.split(" ").includes(macro.kind);
  }
  $("operation").required = macro.kind === "operation";
  if (macro.label) $("spec-label").textContent = macro.label;
  // What is not saved yet starts on the control's first option
  for (const id of macro.fields) if (saved[id] !== undefined) $(id).value = saved[id];
  let latest = 0;

  async function readFile() {
    const load = ++latest;
    for (const id of ["operation", "workflow"]) fill($(id), []);
    $("save").disabled = true;
    say("Reading the file…");
    try {
      const { select, options, note } = await macro.read(pageId, $("spec").value);
      if (load !== latest) return; // another file was picked meanwhile
      if (select) fill($(select), options, saved[select]);
      $("save").disabled = false;
      say(note);
    } catch (err) {
      if (load === latest) say(err.message);
    }
  }

  $("spec").addEventListener("change", readFile);
  $("cancel").addEventListener("click", () => view.close());
  $("form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const config = { pageId, attachmentId: $("spec").value };
    for (const id of macro.fields) config[id] = $(id).value;
    await view.submit({ config }).catch((err) => say(`Could not save: ${err.message}`));
  });

  const isArazzo = (spec) => /arazzo/i.test(spec.title);
  const wantsArazzo = macro.kind === "workflow";
  // The likely files first: the first one is picked in a new macro
  const specs = (await listSpecs(pageId)).sort(
    (a, b) => (isArazzo(b) === wantsArazzo) - (isArazzo(a) === wantsArazzo),
  );
  if (!specs.length) {
    say(`Attach an ${wantsArazzo ? "Arazzo" : "OpenAPI"} file (.yaml, .yml or .json) to this page first.`);
    return;
  }
  fill($("spec"), specs.map((s) => ({ value: s.id, text: s.title })), saved.attachmentId);
  await readFile();
}

start().catch((err) => say(err.message));
