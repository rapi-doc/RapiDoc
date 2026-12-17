import fs from "node:fs";
import http from "node:http";
import https from "node:https";
import path from "node:path";
import { UsageError } from "../lib/errors.js";

/*
 * mTLS for `rapidoc flow run` (--client-cert, --client-key, --ca-cert, Redocly Respect's names): a
 * fetch over node:https that presents the client certificate, since the global fetch takes one only
 * through undici, which the CLI doesn't depend on. Redirects are followed as fetch does.
 */

const NULL_BODY = new Set([101, 103, 204, 205, 304]);
const REDIRECTS = new Set([301, 302, 303, 307, 308]);
const MAX_REDIRECTS = 20;
/** Not sent on to another origin a redirect names, as fetch does. */
const CREDENTIAL_HEADERS = /^(authorization|proxy-authorization|cookie)$/i;

function readFile(option, file) {
  if (!file) return undefined;
  const location = path.resolve(file);
  if (!fs.existsSync(location))
    throw new UsageError(`${option} ${file}: file not found`, { command: "flow" });
  return fs.readFileSync(location);
}

/**
 * The certificate files, read; null without --client-cert, --client-key and --ca-cert.
 * @param {{ clientCert?: string, clientKey?: string, caCert?: string }} options
 */
export function readTls({ clientCert, clientKey, caCert }) {
  if (!clientCert && !clientKey && !caCert) return null;
  if (Boolean(clientCert) !== Boolean(clientKey))
    throw new UsageError("--client-cert and --client-key go together", { command: "flow" });
  return {
    cert: readFile("--client-cert", clientCert),
    key: readFile("--client-key", clientKey),
    ca: readFile("--ca-cert", caCert),
  };
}

/** A request body as bytes, with the content type a FormData or URLSearchParams body implies. */
async function bodyBytes(body, method) {
  if (body === undefined || body === null) return {};
  if (typeof body === "string" || body instanceof Uint8Array) return { bytes: body };
  const request = new Request("http://localhost/", { method: method || "POST", body });
  return {
    bytes: Buffer.from(await request.arrayBuffer()),
    contentType: request.headers.get("content-type"),
  };
}

function send(url, { method, headers, bytes, signal }, tls) {
  return new Promise((resolve, reject) => {
    const target = new URL(url);
    const lib = target.protocol === "https:" ? https : http;
    const request = lib.request(
      target,
      {
        method,
        headers,
        signal,
        ...(target.protocol === "https:" && {
          ...(tls.cert && { cert: tls.cert, key: tls.key }),
          ...(tls.ca && { ca: tls.ca }),
        }),
      },
      (response) => {
        const chunks = [];
        response.on("data", (chunk) => chunks.push(chunk));
        response.on("error", reject);
        response.on("end", () => resolve({ response, bytes: Buffer.concat(chunks) }));
      },
    );
    request.on("error", reject);
    if (bytes !== undefined) request.write(bytes);
    request.end();
  });
}

/** A fetch that presents the client certificate and trusts the CA given. */
export function tlsFetch(tls) {
  return async (url, init = {}) => {
    let method = (init.method || "GET").toUpperCase();
    const headers =
      init.headers instanceof Headers ? Object.fromEntries(init.headers) : { ...init.headers };
    let { bytes, contentType } = await bodyBytes(init.body, method);
    if (contentType && !Object.keys(headers).some((h) => h.toLowerCase() === "content-type"))
      headers["content-type"] = contentType;
    let location = url;
    for (let hops = 0; ; hops++) {
      const { response, bytes: body } = await send(
        location,
        { method, headers, bytes, signal: init.signal },
        tls,
      );
      const status = response.statusCode;
      if (REDIRECTS.has(status) && response.headers.location && hops < MAX_REDIRECTS) {
        const next = new URL(response.headers.location, location);
        if (next.origin !== new URL(location).origin)
          for (const h of Object.keys(headers)) if (CREDENTIAL_HEADERS.test(h)) delete headers[h];
        location = next.href;
        if (status === 303 || ((status === 301 || status === 302) && method === "POST")) {
          method = method === "HEAD" ? "HEAD" : "GET";
          bytes = undefined;
          for (const h of Object.keys(headers))
            if (/^content-(type|length)$/i.test(h)) delete headers[h];
        }
        continue;
      }
      const out = new Headers();
      for (const [key, value] of Object.entries(response.headers))
        for (const v of [value].flat()) if (v !== undefined) out.append(key, v);
      return new Response(NULL_BODY.has(status) || method === "HEAD" ? null : body, {
        status,
        statusText: response.statusMessage || "",
        headers: out,
      });
    }
  };
}
