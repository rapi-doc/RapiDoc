/*
 * HAR playback (`rapidoc mock --har run.har`): answers each request with a response recorded in a HAR
 * file, so a failed run can be reproduced offline. Requests are matched by method, path and order: the
 * first recorded exchange with that method and path (and the same query, when one was recorded with
 * it) that hasn't been played yet; once all are played, the last one again.
 *
 * Where a recorded request is served: a HAR written by `rapidoc flow run` names each entry's source
 * description (`_source`) and each source's base URL (`log._servers`), so a source's requests are served
 * under `/<source>`, the way the mock serves an API under `/<id>`, and the run is replayed with
 * `--server <source>=<mock url>/<source>`. Any other HAR (a browser's) is served at its requests' own
 * paths. Entries without a response (status 0: a timeout, a refused connection) aren't played.
 */

/** Response headers that describe the recorded transfer, not the response: never played back. */
const TRANSFER_HEADERS = new Set([
  "content-length",
  "content-encoding",
  "transfer-encoding",
  "connection",
  "keep-alive",
]);

const NULL_BODY = new Set([101, 103, 204, 205, 304]);

const trimSlash = (text) => text.replace(/\/+$/, "");

/** The query of a URL in a fixed order, so `?b=2&a=1` matches `?a=1&b=2`. */
function queryKey(searchParams) {
  return [...searchParams]
    .sort(([a, x], [b, y]) => (a === b ? (x < y ? -1 : x > y ? 1 : 0) : a < b ? -1 : 1))
    .map(([name, value]) => `${name}=${value}`)
    .join("&");
}

/**
 * @param {object} har a HAR document, parsed
 * @returns {{ entries: number, sources: string[], handle: (method: string, url: URL) => Response | null,
 *   notes: string[] }} `handle` answers a request from the recording, or null when nothing was recorded
 *   at its path; `sources` are the source descriptions served under `/<source>`; `notes` say what
 *   can't be played back as recorded
 */
export function createHarPlayback(har) {
  const entries = har?.log?.entries;
  if (!Array.isArray(entries)) throw new Error("not a HAR file: it has no log.entries");
  const servers = har.log._servers && typeof har.log._servers === "object" ? har.log._servers : {};
  const bases = new Map();
  for (const [source, server] of Object.entries(servers)) {
    try {
      bases.set(source, trimSlash(new URL(server).pathname));
    } catch {
      // not an absolute URL: that source's requests are served at their own paths
    }
  }

  const recorded = [];
  let unanswered = 0;
  let unplayable = 0;
  let truncated = 0;
  const sources = new Set();
  for (const [index, entry] of entries.entries()) {
    const status = entry?.response?.status;
    if (!status) {
      unanswered++;
      continue;
    }
    // A status a Response can't have: a 101 (a WebSocket upgrade) in a browser's HAR, say
    if (!Number.isInteger(status) || status < 200 || status > 599) {
      unplayable++;
      continue;
    }
    let url;
    try {
      url = new URL(entry.request.url);
    } catch {
      continue;
    }
    let pathname = url.pathname;
    const source = entry._source;
    if (source && bases.has(source)) {
      const base = bases.get(source);
      if (pathname === base || pathname.startsWith(`${base}/`)) {
        pathname = `/${source}${pathname.slice(base.length) || ""}`;
        sources.add(source);
      }
    }
    if (entry.response.content?._truncated) truncated++;
    recorded.push({
      index,
      method: String(entry.request.method || "GET").toUpperCase(),
      pathname: trimSlash(pathname) || "/",
      query: queryKey(url.searchParams),
      response: entry.response,
      played: false,
    });
  }

  const notes = [];
  if (unanswered)
    notes.push(
      `${unanswered} request(s) got no response when recorded (a timeout or a refused connection) and are not played back`,
    );
  if (unplayable)
    notes.push(
      `${unplayable} response(s) have a status that can't be played back (1xx, a protocol upgrade) and are left out`,
    );
  if (truncated)
    notes.push(
      `${truncated} response body(s) were cut at 1 MB when recorded and are played back cut`,
    );

  const toResponse = (match) => {
    const { response } = match;
    const headers = new Headers();
    for (const { name, value } of response.headers || []) {
      if (!name || TRANSFER_HEADERS.has(name.toLowerCase())) continue;
      try {
        headers.append(name, String(value));
      } catch {
        // a header name or value fetch doesn't accept: left out
      }
    }
    headers.set("X-Mock-Har-Entry", String(match.index));
    const content = response.content || {};
    let body = null;
    if (!NULL_BODY.has(response.status) && typeof content.text === "string") {
      body = content.encoding === "base64" ? Buffer.from(content.text, "base64") : content.text;
      if (!headers.has("content-type") && content.mimeType)
        headers.set("content-type", content.mimeType);
    }
    return new Response(body, {
      status: response.status,
      statusText: response.statusText || "",
      headers,
    });
  };

  return {
    entries: recorded.length,
    sources: [...sources],
    notes,
    handle(method, url) {
      const pathname = trimSlash(url.pathname) || "/";
      const verb = method.toUpperCase();
      const atPath = recorded.filter((r) => r.method === verb && r.pathname === pathname);
      if (!atPath.length) return null;
      const query = queryKey(url.searchParams);
      const sameQuery = atPath.filter((r) => r.query === query);
      const candidates = sameQuery.length ? sameQuery : atPath;
      const match = candidates.find((r) => !r.played) || candidates.at(-1);
      match.played = true;
      return { response: toResponse(match), index: match.index };
    },
  };
}
