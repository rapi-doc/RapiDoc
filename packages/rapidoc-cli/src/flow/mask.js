/*
 * Secrets never reach the terminal or a report unless --no-secrets-masking: credential headers, the
 * headers and query parameters of apiKey schemes, credential values wherever they appear (a token
 * echoed in a body, say), and inputs marked `format: password` or `writeOnly`. A value is also
 * found as it is written in a URL, a form body or a JSON string.
 */

export const MASK = "********";

const CREDENTIAL_HEADERS = ["authorization", "proxy-authorization", "cookie", "set-cookie"];

/**
 * @param {object} options
 * @param {object[]} options.manifests the run's manifests (their sources' security schemes)
 * @param {Record<string, unknown>} options.credentials by scheme id, as credentialsFromEnv returns
 * @param {boolean} [options.enabled=true]
 */
export function createMasker({ manifests = [], credentials = {}, enabled = true }) {
  const headers = new Set(CREDENTIAL_HEADERS);
  const queryParams = new Set();
  for (const manifest of manifests) {
    for (const source of Object.values(manifest.sources || {})) {
      for (const scheme of Object.values(source.securitySchemes || {})) {
        if (scheme?.type !== "apiKey" || !scheme.name) continue;
        const name = String(scheme.name).toLowerCase();
        if (scheme.in === "query") queryParams.add(name);
        else if (scheme.in !== "cookie") headers.add(name);
      }
    }
  }
  const secrets = new Set();
  // Longest first, so a secret that is part of a longer one doesn't leave the rest showing
  let ordered = [];
  const addSecret = (given) => {
    const value = typeof given === "number" ? String(given) : given;
    // Short values (a "1", "true") would mask ordinary text everywhere
    if (typeof value !== "string" || value.length < 4) return;
    const inUrl = encodeURIComponent(value);
    for (const form of [
      value,
      inUrl,
      inUrl.replace(/%20/g, "+"),
      new URLSearchParams({ v: value }).toString().slice(2),
      JSON.stringify(value).slice(1, -1),
    ])
      secrets.add(form);
    ordered = [...secrets].sort((a, b) => b.length - a.length);
  };
  for (const value of Object.values(credentials)) {
    if (value && typeof value === "object") {
      addSecret(value.password);
      if (value.username && value.password)
        addSecret(Buffer.from(`${value.username}:${value.password}`).toString("base64"));
    } else addSecret(value);
  }

  const text = (value) => {
    if (!enabled || typeof value !== "string") return value;
    let out = value;
    for (const secret of ordered) out = out.split(secret).join(MASK);
    return out;
  };

  const deep = (value) => {
    if (!enabled) return value;
    if (typeof value === "string") return text(value);
    if (Array.isArray(value)) return value.map(deep);
    if (value && typeof value === "object")
      return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, deep(v)]));
    return value;
  };

  const maskHeaders = (list) => {
    if (!enabled || !list) return list;
    return Object.fromEntries(
      Object.entries(list).map(([k, v]) => [k, headers.has(k.toLowerCase()) ? MASK : text(v)]),
    );
  };

  const url = (value) => {
    if (!enabled || typeof value !== "string") return value;
    try {
      const parsed = new URL(value);
      for (const key of new Set(parsed.searchParams.keys()))
        if (queryParams.has(key.toLowerCase())) parsed.searchParams.set(key, MASK);
      return text(parsed.href.replaceAll(encodeURIComponent(MASK), MASK));
    } catch {
      return text(value);
    }
  };

  return {
    enabled,
    /** Adds a credential found during the run: what an authenticate hook returned. */
    addCredential(value) {
      if (value && typeof value === "object") {
        for (const key of ["token", "accessToken", "apiKey", "password"]) addSecret(value[key]);
        if (value.username && value.password)
          addSecret(Buffer.from(`${value.username}:${value.password}`).toString("base64"));
      } else addSecret(value);
    },
    /** Adds the values of inputs that are secret by their schema. */
    addSecretInputs(schema, inputs) {
      for (const [name, prop] of Object.entries(schema?.properties || {})) {
        if (prop?.format === "password" || prop?.writeOnly === true) addSecret(inputs[name]);
      }
    },
    /** Inputs with secret ones replaced. */
    inputs(schema, inputs) {
      if (!enabled) return inputs;
      const out = {};
      for (const [name, value] of Object.entries(inputs || {})) {
        const prop = schema?.properties?.[name];
        out[name] = prop?.format === "password" || prop?.writeOnly === true ? MASK : deep(value);
      }
      return out;
    },
    request(request) {
      if (!request) return request;
      return {
        method: request.method,
        url: url(request.url),
        headers: maskHeaders(request.headers),
        ...(request.body !== undefined && { body: deep(request.body) }),
      };
    },
    response(response) {
      if (!response) return response;
      return {
        status: response.status,
        headers: maskHeaders(response.headers),
        body: deep(response.body),
      };
    },
    text,
    deep,
  };
}
