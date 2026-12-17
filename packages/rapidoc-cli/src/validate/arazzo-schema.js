import fs from "node:fs";

/*
 * An Arazzo document against the specification's own JSON Schema (schemas/, one per minor
 * version), with Ajv's errors reworded and thinned out: a schema of alternatives (`oneOf`) reports
 * every alternative that did not match, where a reader wants the one thing to fix.
 */

/** The published schema of each Arazzo minor version this validates. */
const SCHEMA_FILES = { "1.0": "arazzo-1.0.json", 1.1: "arazzo-1.1.json" };
export const SCHEMA_VERSIONS = Object.keys(SCHEMA_FILES);

let validators;
async function validatorFor(version) {
  if (!validators) {
    const { default: Ajv2020 } = await import("ajv/dist/2020.js");
    const { default: addFormats } = await import("ajv-formats");
    const ajv = new Ajv2020({ allErrors: true, strict: false });
    addFormats(ajv);
    validators = { ajv, compiled: {} };
  }
  validators.compiled[version] ||= validators.ajv.compile(
    JSON.parse(fs.readFileSync(new URL(`./schemas/${SCHEMA_FILES[version]}`, import.meta.url))),
  );
  return validators.compiled[version];
}

// The versions the 1.0 text gives a Criterion Expression Type Object
const EXPRESSION_VERSIONS = {
  jsonpath: ["draft-goessner-dispatch-jsonpath-00"],
  xpath: ["xpath-30", "xpath-20", "xpath-10"],
};

/**
 * A copy of the document for the schema, changed where a published schema is stricter than the
 * specification's text, so that what the text allows passes:
 * - 1.0: a criterion's `type` as an object ({ type, version }). The 1.0 schema applies that
 *   object's schema to the criterion itself, and so rejects every one. A well-formed one is
 *   given to the schema as its plain type.
 * - 1.1: a payload replacement's `value` of any JSON type. The schema of 2026-04-15 takes only a
 *   string or a selector object; the specification's own tests replace with numbers, booleans,
 *   arrays and null (fixed in its development schema).
 */
function asTheTextHasIt(doc, version) {
  const copy = structuredClone(doc);
  const visit = (node) => {
    if (Array.isArray(node)) return node.forEach(visit);
    if (!node || typeof node !== "object") return undefined;
    const type = node.type;
    if (
      version === "1.0" &&
      typeof node.condition === "string" &&
      type &&
      typeof type === "object" &&
      EXPRESSION_VERSIONS[type.type]?.includes(type.version) &&
      Object.keys(type).every((k) => k === "type" || k === "version" || k.startsWith("x-"))
    )
      node.type = type.type;
    if (version === "1.1" && Array.isArray(node.replacements)) {
      for (const r of node.replacements) {
        const isSelector = r?.value && typeof r.value === "object" && "selector" in r.value;
        if (
          r &&
          typeof r === "object" &&
          "value" in r &&
          typeof r.value !== "string" &&
          !isSelector
        )
          r.value = "";
      }
    }
    return Object.values(node).forEach(visit);
  };
  visit(copy);
  return copy;
}

const STEP_PATH = /^\/workflows\/\d+\/steps\/\d+$/;

/** The alternative of a 1.1 step the author meant, by the field only it has. */
function stepAlternative(step) {
  if (step?.workflowId !== undefined) return "workflow-step-object";
  if (["channelPath", "action", "correlationId"].some((k) => step?.[k] !== undefined))
    return "asyncapi-step-object";
  return "openapi-step-object";
}

/**
 * Ajv's errors for the document. A 1.1 step is one of three alternatives (an OpenAPI, AsyncAPI or
 * workflow step), and a step that fails gets the errors of all three: they are replaced by the
 * errors of the one alternative the step was written as.
 */
async function errorsOf(doc, version) {
  const validate = await validatorFor(version);
  if (validate(doc)) return [];
  let errors = validate.errors;
  // (Ajv gives the alternatives' schemaPath from the referenced schema: "#/oneOf")
  const steps =
    version === "1.1"
      ? errors.filter((e) => e.keyword === "oneOf" && STEP_PATH.test(e.instancePath))
      : [];
  for (const { instancePath } of steps) {
    const step = valueAt(doc, segmentsOf(instancePath));
    const one = validators.ajv.getSchema(`${validate.schema.$id}#/$defs/${stepAlternative(step)}`);
    if (!one) continue;
    one(step);
    const own = (one.errors || []).map((e) => ({
      ...e,
      instancePath: `${instancePath}${e.instancePath}`,
    }));
    errors = [
      ...errors.filter(
        (e) => e.instancePath !== instancePath && !e.instancePath.startsWith(`${instancePath}/`),
      ),
      ...own,
    ];
  }
  return errors;
}

const decode = (segment) => segment.replace(/~1/g, "/").replace(/~0/g, "~");
/** "/workflows/0/steps/1" as its keys, numbers for list items. */
const segmentsOf = (instancePath) =>
  instancePath
    .split("/")
    .slice(1)
    .map((s) => (/^\d+$/.test(s) ? Number(s) : decode(s)));

function valueAt(doc, segments) {
  let value = doc;
  for (const key of segments) value = value?.[key];
  return value;
}

const list = (names) =>
  names
    .map((n) => `"${n}"`)
    .join(", ")
    .replace(/, ([^,]+)$/, " or $1");

/** Ajv's errors as `{ path, message }`, a path being the keys to the value (or to a missing or unknown field). */
function readable(errors, doc) {
  const out = [];
  const seen = new Set();
  const push = (path, message) => {
    const key = `${path.join("/")}\n${message}`;
    if (!seen.has(key)) out.push({ path, message });
    seen.add(key);
  };
  const within = (path, other) => other.instancePath.startsWith(path);

  for (const e of errors) {
    const path = segmentsOf(e.instancePath);
    const value = valueAt(doc, path);
    const isObject = value && typeof value === "object";
    // A reusable object ({ reference }) and the object itself are alternatives: report only the
    // one the document wrote
    const reusable = e.schemaPath.includes("reusable-object");
    if (isObject && reusable !== (typeof value.reference === "string")) {
      if (reusable || ["required", "unevaluatedProperties"].includes(e.keyword)) continue;
    }
    switch (e.keyword) {
      // Its `then` or `else` errors say what is wrong
      case "if":
        break;
      case "oneOf":
      case "anyOf": {
        const branch = `${e.schemaPath}/`;
        const missing = errors.filter(
          (o) =>
            o.keyword === "required" &&
            o.instancePath === e.instancePath &&
            o.schemaPath.startsWith(branch),
        );
        if (e.params.passingSchemas?.length > 1) {
          push(path, "matches more than one of the forms allowed here, and may match only one");
        } else if (
          missing.length > 1 &&
          missing.length === new Set(missing.map((m) => m.schemaPath)).size
        ) {
          // RapiDoc's x-operation takes the place of a step's operation
          if (isObject && value["x-operation"]) break;
          push(path, `needs one of ${list(missing.map((m) => m.params.missingProperty))}`);
        } else if (
          !errors.some((o) => o !== e && o.keyword !== "if" && within(e.instancePath, o))
        ) {
          push(path, "is not in a form allowed here");
        }
        break;
      }
      case "required": {
        // One of several alternatives' fields: said once, by the oneOf above
        const alternatives = errors.filter(
          (o) =>
            o !== e &&
            o.keyword === "required" &&
            o.instancePath === e.instancePath &&
            /\/(oneOf|anyOf)\/\d+\/required$/.test(o.schemaPath) &&
            /\/(oneOf|anyOf)\/\d+\/required$/.test(e.schemaPath) &&
            o.schemaPath.replace(/\d+\/required$/, "") ===
              e.schemaPath.replace(/\d+\/required$/, ""),
        );
        if (alternatives.length) break;
        push([...path, e.params.missingProperty], `"${e.params.missingProperty}" is required`);
        break;
      }
      case "unevaluatedProperties":
      case "additionalProperties": {
        const name = e.params.unevaluatedProperty ?? e.params.additionalProperty;
        push([...path, name], `unknown field "${name}"`);
        break;
      }
      case "enum":
        push(path, `must be ${list(e.params.allowedValues.map(String))}`);
        break;
      case "pattern":
        push(path, `must match the pattern ${e.params.pattern}`);
        break;
      case "type":
        push(path, `must be ${/^[aeio]/.test(e.params.type) ? "an" : "a"} ${e.params.type}`);
        break;
      default:
        push(path, e.message);
    }
  }
  return out;
}

/**
 * @param {object} doc a parsed Arazzo document
 * @returns {Promise<{ version: string|null, problems: { path: (string|number)[], message: string }[] }>}
 *   `version` null: no schema for the document's version, so nothing was checked
 */
export async function schemaProblems(written) {
  const version = String(written?.arazzo ?? "").match(/^(\d+\.\d+)\./)?.[1];
  if (!SCHEMA_FILES[version]) return { version: null, problems: [] };
  const doc = asTheTextHasIt(written, version);
  const errors = await errorsOf(doc, version);
  if (!errors.length) return { version, problems: [] };
  const problems = readable(errors, doc);

  // What a 1.0 document may not have and a 1.1 document may is said so
  if (version === "1.0") {
    const as11 = asTheTextHasIt({ ...written, arazzo: "1.1.0" }, "1.1");
    const wrongIn11 = new Set(
      readable(await errorsOf(as11, "1.1"), as11).map((p) => p.path.join("/")),
    );
    for (const p of problems) {
      // A field 1.1 no longer requires here is still missing from a 1.0 document
      if (!wrongIn11.has(p.path.join("/")) && !p.message.endsWith("is required"))
        p.message += `: this is Arazzo 1.1, and the document says ${doc.arazzo}`;
    }
  }
  return { version, problems };
}
