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
export async function schemaProblems(doc) {
  const version = String(doc?.arazzo ?? "").match(/^(\d+\.\d+)\./)?.[1];
  if (!SCHEMA_FILES[version]) return { version: null, problems: [] };
  const validate = await validatorFor(version);
  if (validate(doc)) return { version, problems: [] };
  const problems = readable(validate.errors, doc);

  // What a 1.0 document may not have and a 1.1 document may is said so
  if (version === "1.0") {
    const later = await validatorFor("1.1");
    const wrongIn11 = new Set(
      later({ ...doc, arazzo: "1.1.0" })
        ? []
        : readable(later.errors, doc).map((p) => p.path.join("/")),
    );
    for (const p of problems) {
      // A field 1.1 no longer requires here is still missing from a 1.0 document
      if (!wrongIn11.has(p.path.join("/")) && !p.message.endsWith("is required"))
        p.message += `: this is Arazzo 1.1, and the document says ${doc.arazzo}`;
    }
  }
  return { version, problems };
}
