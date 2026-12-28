import { dereference, load, upgrade } from "@scalar/openapi-parser";
import { FAILSAFE_SCHEMA, load as loadYaml } from "js-yaml";
import { breakCircularRefs } from "../../rapidoc/src/utils/spec-loader.js";
import { parseYaml } from "../../rapidoc/src/utils/yaml.js";

export const isUrl = (text) => /^https?:\/\//i.test(text);

/**
 * The spec as one OpenAPI 3.x document with every $ref replaced by what it points to (a schema inside
 * itself stays a `{ $ref }`). `input` is a location `read` takes (a URL in the browser, a file path or
 * URL in Node), the text of a spec (JSON or YAML) or a spec object. Swagger 2.0 is converted to
 * OpenAPI 3. Throws when the spec, or a file one of its $refs points to, can't be loaded.
 *
 * @param {string | object} input
 * @param {object} [options]
 * @param {(location: string) => Promise<string> | string} [options.read] the text at a location
 * @param {(text: string) => boolean} [options.isLocation] tells a location from spec text
 * @param {(ref: string, parent: string) => string} [options.resolveFile] the location of a relative
 *   $ref in a document that is not at a URL. One in a document at a URL is always a URL, so a spec from
 *   the web can't name a local file.
 */
export async function loadSpec(input, { read, isLocation = () => false, resolveFile } = {}) {
  const source = typeof input === "string" && !isLocation(input) ? parseSpec(input) : input;
  const failed = new Map(); // the reason, by location

  const loaded = await load(source, {
    plugins: [
      {
        check: (value) => typeof value === "string" && value !== "" && !value.startsWith("#"),
        resolvePath(parent, ref) {
          if (isUrl(ref)) return ref;
          if (typeof parent !== "string") {
            throw new Error(
              `The spec refers to the file ${ref}, which can't be found from a spec given as text or an object. Pass the spec's path or URL instead.`,
            );
          }
          return isUrl(parent) || !resolveFile
            ? new URL(ref, parent).href
            : resolveFile(ref, parent);
        },
        async get(location) {
          try {
            const content = parseSpec(await read(location));
            if (content === null || typeof content !== "object") {
              throw new Error("it is not JSON or YAML with an object in it");
            }
            return content;
          } catch (err) {
            failed.set(location, err.message);
            throw err;
          }
        },
      },
    ],
  });
  if (typeof source === "string" && failed.has(source)) {
    throw new Error(`The spec could not be loaded from ${source}: ${failed.get(source)}`);
  }
  if (failed.size) {
    const files = [...failed].map(([location, reason]) => `\n  ${location}: ${reason}`);
    throw new Error(`Files the spec refers to could not be loaded:${files.join("")}`);
  }
  if (!loaded.specification || typeof loaded.specification !== "object") {
    throw new Error(loaded.errors?.[0]?.message || "The spec could not be loaded");
  }

  if (!loaded.specification.openapi && !loaded.specification.swagger) {
    throw new Error('Not an OpenAPI or Swagger document: it has no "openapi" or "swagger" field');
  }

  let { filesystem } = loaded;
  if (String(loaded.specification.swagger ?? "").startsWith("2")) {
    // The converted document takes the entry file's place, so $refs to the spec's other files still
    // resolve (dereferencing the converted document on its own would not find them).
    const { specification } = upgrade(filesystem);
    filesystem = filesystem.map((file) => (file.isEntrypoint ? { ...file, specification } : file));
  }

  const resolved = new Set();
  const { schema } = await dereference(filesystem, {
    onDereference: ({ schema: dereferenced, ref }) => {
      dereferenced["x-ref"] = ref;
      resolved.add(ref);
    },
  });
  const spec = breakCircularRefs(schema);
  const missing = refsToFiles(spec).filter((ref) => !resolved.has(ref));
  if (missing.length) {
    throw new Error(
      `The spec has $refs that lead nowhere: ${missing.join(", ")}. The file has no such part, or OpenAPI allows no $ref in that place.`,
    );
  }
  return spec;
}

// Under these keys, as under an x- extension, is data, where `$ref` has no meaning
const DATA = new Set(["example", "examples", "default", "enum", "const"]);

/** The $refs to other files that are left in a dereferenced spec. */
function refsToFiles(spec) {
  const refs = new Set();
  const seen = new Set();
  const walk = (node) => {
    if (node === null || typeof node !== "object" || seen.has(node)) return;
    seen.add(node);
    if (typeof node.$ref === "string" && !node.$ref.startsWith("#")) refs.add(node.$ref);
    for (const [key, value] of Object.entries(node))
      if (!DATA.has(key) && !key.startsWith("x-")) walk(value);
  };
  walk(spec);
  return [...refs];
}

/** The text behind a URL. */
export async function fetchText(url) {
  let response;
  try {
    response = await fetch(url);
  } catch (err) {
    throw new Error(err.cause?.message || err.message, { cause: err });
  }
  if (!response.ok) throw new Error(`the server answered ${response.status}`);
  return response.text();
}

/** `info.version` as the YAML text has it: read again with every value kept as a string. */
function versionAsWritten(text) {
  try {
    const version = loadYaml(text, { schema: FAILSAFE_SCHEMA })?.info?.version;
    return typeof version === "string" ? version : undefined;
  } catch {
    return undefined; // a tag or merge key the plain schema does not read
  }
}

/** The content of a JSON or YAML document. */
function parseSpec(text) {
  try {
    return JSON.parse(text);
  } catch {
    const content = parseYaml(text);
    // `version: 1.0` is a number in YAML, but the PDF should not print it as 1
    if (typeof content?.info?.version === "number") {
      content.info.version = versionAsWritten(text) ?? content.info.version;
    }
    return content;
  }
}
