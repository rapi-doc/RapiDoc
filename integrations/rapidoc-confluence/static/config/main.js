import { view } from "@forge/bridge";
import {
  listOperations,
  listSpecs,
  listWorkflows,
  readSpec,
  readWorkflows,
  uploadSpec,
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
    label: "Arazzo spec attached to this page",
    fields: ["workflow", "view", "info", "details", "animate"],
    async read(pageId, attachmentId) {
      const { arazzo, missing } = await readWorkflows(pageId, attachmentId);
      const workflows = listWorkflows(arazzo);
      const all = { value: "", text: "All workflows, readers pick one" };
      return {
        select: "workflow",
        options: [...(workflows.length > 1 ? [all] : []), ...workflows.map(option)],
        note: !workflows.length
          ? "This Arazzo spec has no workflows."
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
  let pageId = saved.pageId ?? extension.content.id;
  for (const label of document.querySelectorAll("[data-for]")) {
    label.hidden = !label.dataset.for.split(" ").includes(macro.kind);
  }
  $("operation").required = macro.kind === "operation";
  if (macro.label) $("spec-label").textContent = macro.label;
  // What is not saved yet starts on the control's first option
  for (const id of macro.fields) if (saved[id] !== undefined) $(id).value = saved[id];
  const wantsArazzo = macro.kind === "workflow";
  const NOTHING = `This page has no ${wantsArazzo ? "Arazzo" : "OpenAPI"} spec yet: upload one (.yaml, .yml or .json).`;
  let specs = [];
  let latest = 0;

  /** The likely files first: the first one is picked in a new macro. */
  function showSpecs(selected) {
    const isLikely = ({ title }) => /arazzo/i.test(title) === wantsArazzo;
    specs.sort((a, b) => isLikely(b) - isLikely(a) || a.title.localeCompare(b.title));
    fill($("spec"), specs.map((s) => ({ value: s.id, text: s.title })), selected);
  }

  async function readFile() {
    const load = ++latest;
    // Reading again, after an upload, keeps what is picked
    const picked = ["operation", "workflow"].find((id) => $(id).options.length);
    const wanted = picked ? { [picked]: $(picked).value } : saved;
    for (const id of ["operation", "workflow"]) fill($(id), []);
    $("save").disabled = true;
    say("Reading the file…");
    try {
      const { select, options, note } = await macro.read(pageId, $("spec").value);
      if (load !== latest) return; // another file was picked meanwhile
      if (select) fill($(select), options, wanted[select]);
      $("save").disabled = false;
      say(note);
    } catch (err) {
      if (load === latest) say(err.message);
    }
  }

  /** Attaches the picked files to this page, and picks the first one this macro can show. */
  async function upload(files) {
    // Always to the page being edited: a copied macro's files are on another page
    const target = extension.content.id;
    $("upload").disabled = true;
    $("save").disabled = true;
    try {
      const uploaded = [];
      for (const file of files) {
        say(`Uploading ${file.name}…`);
        uploaded.push(await uploadSpec(target, file, wantsArazzo ? ["openapi", "arazzo"] : ["openapi"]));
      }
      const shown = uploaded.find((f) => f.kind === (wantsArazzo ? "arazzo" : "openapi"));
      if (target !== pageId && shown) {
        pageId = target;
        specs = await listSpecs(pageId);
      }
      if (target === pageId) {
        specs = [...specs.filter((s) => !uploaded.some((f) => f.id === s.id)), ...uploaded];
      }
      showSpecs(shown?.id ?? $("spec").value);
      if ($("spec").value) await readFile();
      else say(NOTHING);
    } catch (err) {
      say(err.message);
      $("save").disabled = !$("spec").value;
    } finally {
      $("upload").disabled = false;
    }
  }

  $("spec").addEventListener("change", readFile);
  $("upload").addEventListener("click", () => $("files").click());
  $("files").addEventListener("change", async () => {
    const files = [...$("files").files];
    $("files").value = ""; // the same file can be picked again
    if (files.length) await upload(files);
  });
  $("cancel").addEventListener("click", () => view.close());
  $("form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const config = { pageId, attachmentId: $("spec").value };
    for (const id of macro.fields) config[id] = $(id).value;
    await view.submit({ config }).catch((err) => say(`Could not save: ${err.message}`));
  });

  try {
    specs = await listSpecs(pageId);
  } finally {
    // Also when a copied macro's page can't be read: a file on this page replaces it
    $("upload").disabled = false;
  }
  if (!specs.length) {
    say(NOTHING);
    return;
  }
  showSpecs(saved.attachmentId);
  await readFile();
}

start().catch((err) => say(err.message));
