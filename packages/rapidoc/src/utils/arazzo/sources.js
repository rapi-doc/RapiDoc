/**
 * Loads what an Arazzo document's source descriptions name: its OpenAPI documents, and its
 * `type: arazzo` sources with theirs, as `buildMcpManifest`'s `arazzoSources` takes them. Headless:
 * the caller reads the files (`rapidoc flow run` from disk or an address, <rapi-flow> with fetch),
 * so both name the sources of a run the same way.
 */

/** Arazzo documents can load each other this deep, as workflows call each other. */
export const MAX_ARAZZO_DEPTH = 16;

/** A document's OpenAPI source descriptions (a description without a `type` is one). */
export function openApiDescriptions(doc) {
  return (doc?.sourceDescriptions || []).filter(
    (s) => s?.name && (!s.type || s.type === "openapi"),
  );
}

/**
 * Why a source could not be loaded. `kind` is "cycle" (it loads the document loading it), "depth",
 * "arazzo" or "openapi" (reading that document failed: `cause`). The caller words it.
 */
export class SourceLoadError extends Error {
  /**
   * @param {"cycle" | "depth" | "arazzo" | "openapi"} kind
   * @param {{ description: object, location?: string, from?: string, cause?: Error }} info the
   *   source description, where it points, the document that names it
   */
  constructor(kind, info) {
    super(info.cause?.message || kind);
    this.name = "SourceLoadError";
    this.kind = kind;
    this.description = info.description;
    this.location = info.location;
    this.from = info.from;
    this.cause = info.cause;
  }
}

/**
 * The OpenAPI documents of a run, each under one name: a document already loaded (the same
 * location) keeps its first name; another under a taken name becomes `<arazzo source>_<name>`
 * (then `_2`, `_3`).
 */
export function createSourceRegistry() {
  const byLocation = new Map();
  const names = new Set();
  /** @type {{ name: string, location: string, spec: object }[]} */
  const sources = [];
  return {
    sources,
    has: (location) => byLocation.has(location),
    nameOf: (location) => byLocation.get(location),
    /** Keeps a name for a source the caller loads itself, or not at all. */
    reserve(name, location) {
      names.add(name);
      if (location) byLocation.set(location, name);
    },
    add(name, location, spec, prefix = "") {
      let unique = name;
      if (names.has(unique)) unique = `${prefix}_${name}`;
      for (let n = 2; names.has(unique); n++) unique = `${prefix}_${name}_${n}`;
      names.add(unique);
      byLocation.set(location, unique);
      sources.push({ name: unique, location, spec });
      return unique;
    },
  };
}

/**
 * Loads a document's OpenAPI sources into the registry.
 * @param {object} doc the Arazzo document
 * @param {string} location where it is (a path or an address)
 * @param {ReturnType<typeof createSourceRegistry>} registry
 * @param {{ resolve: (url: string, base: string) => string,
 *   readSpec: (location: string, description: object) => Promise<object> }} io
 * @param {{ prefix?: string, overrides?: Record<string, string> }} [options] `prefix`: the Arazzo
 *   source this document is; `overrides`: source name → location, in place of its `url`
 * @returns {Promise<Record<string, string>>} each source's name in the run
 * @throws {SourceLoadError} kind "openapi"
 */
export async function loadOpenApiSources(doc, location, registry, io, options = {}) {
  const names = {};
  for (const description of openApiDescriptions(doc)) {
    const specLocation =
      options.overrides?.[description.name] || io.resolve(String(description.url || ""), location);
    if (registry.has(specLocation)) {
      names[description.name] = registry.nameOf(specLocation);
      continue;
    }
    let spec;
    try {
      spec = await io.readSpec(specLocation, description);
    } catch (cause) {
      throw new SourceLoadError("openapi", { description, location: specLocation, cause });
    }
    names[description.name] = registry.add(
      description.name,
      specLocation,
      spec,
      options.prefix || "",
    );
  }
  return names;
}

/**
 * Loads a document's `type: arazzo` sources, each with its OpenAPI sources and its own Arazzo
 * sources. A document that loads one loading it back, or a chain deeper than MAX_ARAZZO_DEPTH, is
 * an error.
 * @param {object} doc
 * @param {string} location
 * @param {ReturnType<typeof createSourceRegistry>} registry
 * @param {{ resolve: (url: string, base: string) => string,
 *   readSpec: (location: string, description: object) => Promise<object>,
 *   readArazzo: (location: string, description: object) => Promise<object> }} io
 * @param {{ chain?: string[], prefix?: string, onError?: (err: SourceLoadError) => void }}
 *   [options] `chain`: the documents loading this one, outermost first. `onError` gets each source
 *   that could not load, which is then left out; without it the error is thrown.
 * @returns {Promise<Record<string, { arazzo: object, location: string,
 *   sourceNames: Record<string, string>, arazzoSources: object }>>} by source name
 */
export async function loadArazzoSources(doc, location, registry, io, options = {}) {
  const { chain = [], prefix = "" } = options;
  const onError =
    options.onError ||
    ((err) => {
      throw err;
    });
  const loaded = {};
  for (const description of doc?.sourceDescriptions || []) {
    if (!description?.name || description.type !== "arazzo") continue;
    const fileLocation = description.url ? io.resolve(String(description.url), location) : "";
    const name = prefix ? `${prefix}_${description.name}` : description.name;
    let sub;
    let sourceNames;
    try {
      if (!description.url)
        throw new SourceLoadError("arazzo", {
          description,
          location: "",
          cause: new Error("the source description has no url"),
        });
      if (chain.includes(fileLocation) || fileLocation === location)
        throw new SourceLoadError("cycle", { description, location: fileLocation, from: location });
      if (chain.length >= MAX_ARAZZO_DEPTH)
        throw new SourceLoadError("depth", { description, location: fileLocation });
      try {
        sub = await io.readArazzo(fileLocation, description);
      } catch (cause) {
        throw new SourceLoadError("arazzo", { description, location: fileLocation, cause });
      }
      sourceNames = await loadOpenApiSources(sub, fileLocation, registry, io, { prefix: name });
    } catch (err) {
      onError(err);
      continue;
    }
    const arazzoSources = await loadArazzoSources(sub, fileLocation, registry, io, {
      chain: [...chain, location],
      prefix: name,
      onError: options.onError,
    });
    loaded[description.name] = { arazzo: sub, location: fileLocation, sourceNames, arazzoSources };
  }
  return loaded;
}
