/*
 * The HAR file of `flow run` (HAR 1.2): one entry per request, retries included, in the order sent,
 * and one page per workflow run (id `file#workflowId`) that its entries point at. Custom fields start
 * with an underscore, as HAR allows: each entry carries _workflowId, _stepId, _attempt, _result,
 * _checks and _source (the step's source description), and the log carries _servers (each source's base
 * URL), so a HAR viewer shows plain traffic and `rapidoc mock --har` can serve each source's recorded
 * responses under /<source> for a replay.
 *
 * Requests are recorded where they are sent (a wrapped fetch), after the beforeRequest hook, so the
 * file holds what went over the wire. Every entry is masked like the other outputs.
 */

/** Bodies past this many characters are cut, with `_truncated: true`. */
export const BODY_LIMIT = 1024 * 1024;

const NULL_BODY = new Set([101, 103, 204, 205, 304]);

const pairs = (headers) => Object.entries(headers || {}).map(([name, value]) => ({ name, value }));

function headerValue(headers, name) {
  const key = Object.keys(headers || {}).find((k) => k.toLowerCase() === name);
  return key === undefined ? undefined : headers[key];
}

function cut(text) {
  if (typeof text !== "string" || text.length <= BODY_LIMIT) return { text };
  return { text: text.slice(0, BODY_LIMIT), _truncated: true };
}

/**
 * @param {object} options
 * @param {ReturnType<import("./mask.js").createMasker>} options.masker
 */
export function createHarRecorder({ masker }) {
  const entries = [];
  const pages = [];
  let sent = [];

  return {
    /** fetch that remembers each exchange; `inner` does the sending. */
    wrap(inner) {
      return async (url, init = {}) => {
        const started = Date.now();
        const exchange = {
          started,
          request: {
            method: init.method || "GET",
            url: String(url),
            headers: { ...init.headers },
            body: typeof init.body === "string" ? init.body : undefined,
          },
        };
        sent.push(exchange);
        let response;
        try {
          response = await inner(url, init);
        } catch (err) {
          exchange.wait = Date.now() - started;
          exchange.error = err?.message || String(err);
          throw err;
        }
        exchange.wait = Date.now() - started;
        const text = await response.text();
        exchange.receive = Date.now() - started - exchange.wait;
        const headers = {};
        response.headers?.forEach?.((v, k) => (headers[k] = v));
        exchange.response = {
          status: response.status,
          statusText: response.statusText || "",
          headers,
          text,
        };
        // The runtime reads the body too: hand it a fresh response with the same text
        return new Response(NULL_BODY.has(response.status) ? null : text, {
          status: response.status,
          statusText: response.statusText,
          headers,
        });
      };
    },

    /**
     * The exchanges sent since the last call: none for a stopped request, two when a 401 had the
     * request sent again with fresh credentials.
     */
    take() {
      const exchanges = sent;
      sent = [];
      return exchanges;
    },

    /** Starts a page for one workflow run. */
    page(id, startedAt) {
      pages.push({ startedDateTime: startedAt, id, title: id, pageTimings: {} });
    },

    /**
     * Adds an exchange as an entry; returns its index.
     * @param {object} exchange one of take()'s
     * @param {{ pageref: string, workflowId: string, stepId: string, attempt: number,
     *   result: string, checks: object[], source?: string }} meta
     */
    add(exchange, meta) {
      const request = masker.request({
        method: exchange.request.method,
        url: exchange.request.url,
        headers: exchange.request.headers,
        body: exchange.request.body,
      });
      let query = [];
      try {
        query = [...new URL(request.url).searchParams].map(([name, value]) => ({ name, value }));
      } catch {
        // not a URL HAR can split
      }
      const sentBody = request.body;
      const harRequest = {
        method: request.method,
        url: request.url,
        httpVersion: "HTTP/1.1",
        cookies: [],
        headers: pairs(request.headers),
        queryString: query,
        headersSize: -1,
        bodySize: typeof sentBody === "string" ? Buffer.byteLength(sentBody) : 0,
        ...(typeof sentBody === "string" && {
          postData: {
            mimeType: headerValue(request.headers, "content-type") || "",
            ...cut(sentBody),
          },
        }),
      };
      const got = exchange.response;
      const response = got
        ? masker.response({ status: got.status, headers: got.headers, body: got.text })
        : null;
      const harResponse = response
        ? {
            status: response.status,
            statusText: got.statusText,
            httpVersion: "HTTP/1.1",
            cookies: [],
            headers: pairs(response.headers),
            content: {
              size: Buffer.byteLength(got.text),
              mimeType: headerValue(got.headers, "content-type") || "",
              ...cut(response.body),
            },
            redirectURL: "",
            headersSize: -1,
            bodySize: Buffer.byteLength(got.text),
          }
        : {
            // No response (a timeout, a refused connection): status 0, as browsers record it
            status: 0,
            statusText: "",
            httpVersion: "",
            cookies: [],
            headers: [],
            content: { size: 0, mimeType: "" },
            redirectURL: "",
            headersSize: -1,
            bodySize: -1,
            _error: masker.text(exchange.error || "no response"),
          };
      const wait = exchange.wait ?? 0;
      const receive = exchange.receive ?? 0;
      entries.push({
        pageref: meta.pageref,
        startedDateTime: new Date(exchange.started).toISOString(),
        time: wait + receive,
        request: harRequest,
        response: harResponse,
        cache: {},
        timings: { send: 0, wait, receive },
        _workflowId: meta.workflowId,
        _stepId: meta.stepId,
        _attempt: meta.attempt,
        _result: meta.result,
        _checks: meta.checks,
        ...(meta.source && { _source: meta.source }),
      });
      return entries.length - 1;
    },

    /**
     * The HAR document.
     * @param {string} version
     * @param {Record<string, string>} [servers] each source's base URL, masked
     */
    toHar(version, servers = {}) {
      return {
        log: {
          version: "1.2",
          creator: { name: "@rapidoc/cli", version },
          pages,
          entries,
          _servers: servers,
        },
      };
    },
  };
}
