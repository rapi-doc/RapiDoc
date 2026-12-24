import { cleanSpec } from "./clean-spec.js";

const MAX_SUMMARY = 100;

/** The heading of an operation without a summary: the start of its description. */
function summaryFrom(description = "") {
  if (description.length <= MAX_SUMMARY) return description;
  for (const end of ["\n", ". ", "."]) {
    const at = description.indexOf(end);
    if (at !== -1 && at <= MAX_SUMMARY) return description.slice(0, at);
  }
  return description;
}

/** The parameters of a path, except those the operation declares itself, then the operation's. */
function mergeParameters(shared, own) {
  const isOwn = (param) =>
    own.some(({ name, in: place }) => name === param.name && place === param.in);
  return [...shared.filter((param) => !isOwn(param)), ...own];
}

/** The tag of an operation without one: the first part of its path. */
const tagFromPath = (path) => path.split("/").find(Boolean) ?? "/";

/** The servers of an operation where they are not the API's: its own, or else those of its path. */
function ownServers(operation, item, api) {
  const servers = operation.servers.length ? operation.servers : item.servers;
  return JSON.stringify(servers) === JSON.stringify(api) ? [] : servers;
}

/** The operations of a path or webhook, as the sections print them. `api` has what they take from the API. */
const operationsOf = (path, item, api) =>
  item.operations.map(([method, operation]) => ({
    method,
    path,
    tags: operation.tags,
    summary: operation.summary || summaryFrom(operation.description),
    description: operation.description,
    deprecated: Boolean(operation.deprecated),
    parameters: mergeParameters(item.parameters, operation.parameters),
    requestBody: operation.requestBody,
    responses: operation.responses,
    // An operation without its own takes the API's; an empty list says it needs none
    security: operation.security ?? api.security,
    servers: ownServers(operation, item, api.servers),
  }));

/**
 * What the PDF sections are built from: the spec's operations grouped by tag, plus its info, servers and
 * security schemes. An operation is listed under each of its tags. Webhooks, which the API calls and
 * its server doesn't offer, are the last group, under `webhooksName`.
 *
 * @param {object} openApiSpec a resolved OpenAPI 3 document (see load-spec.js)
 */
export function buildSpecModel(openApiSpec, sortTags, webhooksName = "Webhooks") {
  const {
    info,
    servers,
    tags: declared,
    paths,
    webhooks,
    security,
    securitySchemes,
  } = cleanSpec(openApiSpec);

  const api = { servers, security };

  // The spec's own tags first, in their order; a tag only operations name is added when it is met
  const tags = new Map();
  const tagNamed = (name, description) => {
    if (!tags.has(name)) tags.set(name, { name, description, paths: [] });
    return tags.get(name);
  };
  for (const { name, description } of declared) tagNamed(name, description);
  for (const [path, item] of Object.entries(paths)) {
    for (const operation of operationsOf(path, item, api)) {
      const names = operation.tags.length ? operation.tags : [tagFromPath(path)];
      for (const name of new Set(names)) tagNamed(name, "").paths.push(operation);
    }
  }

  const groups = [...tags.values()];
  if (sortTags) groups.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  const hooks = Object.entries(webhooks).flatMap(([name, item]) => operationsOf(name, item, api));
  if (hooks.length) groups.push({ name: webhooksName, description: "", paths: hooks });
  return { info, servers, tags: groups, securitySchemes };
}
