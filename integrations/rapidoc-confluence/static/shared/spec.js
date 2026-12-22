import { requestConfluence } from "@forge/bridge";
import { parse } from "yaml";

const METHODS = ["get", "put", "post", "delete", "options", "head", "patch", "trace", "query"];

async function request(url) {
  const res = await requestConfluence(url);
  if (!res.ok) throw new Error(`Confluence answered ${res.status} for ${url}`);
  return res;
}

/** The page's attachments that can be a spec, by file name: `[{ id, title }]`. */
export async function listSpecs(pageId) {
  const res = await request(`/wiki/api/v2/pages/${encodeURIComponent(pageId)}/attachments?limit=250`);
  const { results } = await res.json();
  return results
    .filter((a) => /\.(ya?ml|json)$/i.test(a.title))
    .map(({ id, title }) => ({ id, title }))
    .sort((a, b) => a.title.localeCompare(b.title));
}

/** An attached file, parsed. Read as the current user, so page permissions apply to it. */
async function readFile(pageId, attachmentId) {
  const ids = [pageId, attachmentId].map(encodeURIComponent);
  const res = await request(
    `/wiki/rest/api/content/${ids[0]}/child/attachment/${ids[1]}/download`,
  );
  // JSON is YAML too
  return parse(await res.text());
}

/** An attached OpenAPI spec. */
export async function readSpec(pageId, attachmentId) {
  const spec = await readFile(pageId, attachmentId);
  if (!spec?.openapi && !spec?.swagger) throw new Error("This file is not an OpenAPI spec");
  return spec;
}

/**
 * An attached Arazzo spec and the specs its workflows use: `{ arazzo, sources, ids, missing }`. A source
 * is the attachment with the file name its URL ends in, on the same page. Each source's URL becomes
 * that name, the key in `sources` and in `ids`
 * (the attachments' ids), so nothing is looked up outside the page; `missing` lists the
 * names that are not attached or can't be read.
 */
export async function readWorkflows(pageId, attachmentId) {
  const [arazzo, files] = await Promise.all([readFile(pageId, attachmentId), listSpecs(pageId)]);
  if (!arazzo?.arazzo) throw new Error("This file is not an Arazzo spec");
  const sources = {};
  const ids = {};
  const missing = [];
  const seen = new Set();

  async function readSources(doc) {
    const descriptions = Array.isArray(doc.sourceDescriptions) ? doc.sourceDescriptions : [];
    await Promise.all(
      descriptions.map(async (source) => {
        if (typeof source?.url !== "string") return;
        const name = fileName(source.url);
        source.url = encodeURIComponent(name);
        if (seen.has(name)) return;
        seen.add(name);
        const file = files.find((f) => f.title === name);
        const spec = file && (await readFile(pageId, file.id).catch(() => null));
        if (!spec) {
          missing.push(name);
          return;
        }
        sources[source.url] = spec;
        ids[source.url] = file.id;
        // An Arazzo source has sources of its own
        if (spec.arazzo) await readSources(spec);
      }),
    );
  }
  await readSources(arazzo);
  return { arazzo, sources, ids, missing };
}

function fileName(url) {
  const name = url.replace(/[?#].*$/, "").split("/").pop();
  try {
    return decodeURIComponent(name);
  } catch {
    return name;
  }
}

/** Every workflow as `{ id, summary }`. */
export function listWorkflows(arazzo) {
  return (Array.isArray(arazzo.workflows) ? arazzo.workflows : [])
    .filter((w) => w?.workflowId)
    .map((w) => ({ id: w.workflowId, summary: w.summary ?? "" }));
}

/** Every operation as `{ id: "GET /orders", summary }`, the id being a filter-operations term. */
export function listOperations(spec) {
  return Object.entries(spec.paths ?? {}).flatMap(([path, item]) =>
    METHODS.filter((m) => item?.[m]).map((m) => ({
      id: `${m.toUpperCase()} ${path}`,
      summary: item[m].summary ?? "",
    })),
  );
}
