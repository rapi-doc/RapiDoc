import test from "node:test";
import assert from "node:assert/strict";
import { createMockApp } from "../src/index.js";
import { createHarPlayback } from "../src/har.js";

const entry = (method, url, status, body, extra = {}) => ({
  request: { method, url, headers: [], queryString: [] },
  response: {
    status,
    statusText: "",
    headers: [
      { name: "Content-Type", value: "application/json" },
      { name: "Content-Length", value: "999" },
    ],
    content: { mimeType: "application/json", text: body },
  },
  ...extra,
});

const flowHar = {
  log: {
    version: "1.2",
    entries: [
      entry("GET", "https://api.example.com/v1/items?b=2&a=1", 503, '{"busy":true}', {
        _source: "shop",
      }),
      entry("GET", "https://api.example.com/v1/items?a=1&b=2", 200, '{"n":1}', { _source: "shop" }),
      entry("GET", "https://api.example.com/v1/items?a=9", 200, '{"n":9}', { _source: "shop" }),
      entry("POST", "https://api.example.com/v1/items", 201, '{"id":7}', { _source: "shop" }),
      { ...entry("GET", "https://api.example.com/v1/slow", 0, ""), _source: "shop" },
    ],
    _servers: { shop: "https://api.example.com/v1/" },
  },
};

test("HAR playback", async (t) => {
  await t.test("serves a flow run's source under /<source>, in the order recorded", async () => {
    const playback = createHarPlayback(flowHar);
    assert.deepEqual(playback.sources, ["shop"]);
    assert.equal(playback.entries, 4);
    assert.match(playback.notes[0], /1 request\(s\) got no response/);
    const get = (url) => playback.handle("GET", new URL(url));
    // the query in any order; the first recorded, then the next
    const first = get("http://localhost/shop/items?a=1&b=2");
    assert.equal(first.response.status, 503);
    assert.equal(first.index, 0);
    assert.equal((await get("http://localhost/shop/items?a=1&b=2").response.json()).n, 1);
    // all played: the last one again
    assert.equal(get("http://localhost/shop/items?b=2&a=1").response.status, 200);
    // a query never recorded: the path's next unplayed one
    assert.equal((await get("http://localhost/shop/items?a=9").response.json()).n, 9);
    assert.equal(get("http://localhost/shop/items/x"), null);
    assert.equal(get("http://localhost/v1/items"), null);
    const created = playback.handle("POST", new URL("http://localhost/shop/items"));
    assert.equal(created.response.status, 201);
    // the recorded transfer headers are not played back
    assert.equal(created.response.headers.get("content-length"), null);
    assert.equal(created.response.headers.get("x-mock-har-entry"), "3");
  });

  await t.test("serves any other HAR at its requests' own paths", () => {
    const playback = createHarPlayback({
      log: { entries: [entry("GET", "https://example.com/api/pets", 200, "[]")] },
    });
    assert.deepEqual(playback.sources, []);
    assert.equal(playback.handle("GET", new URL("http://localhost/api/pets")).response.status, 200);
  });

  await t.test("refuses a file that isn't a HAR", () => {
    assert.throws(() => createHarPlayback({}), /not a HAR file/);
  });

  await t.test(
    "createMockApp({ har }) answers from the recording, and says what wasn't recorded",
    async () => {
      const { app, apis, har } = await createMockApp({ apis: [], har: flowHar, log: () => {} });
      assert.deepEqual(apis, []);
      assert.deepEqual(har.sources, ["shop"]);
      const created = await app.fetch(
        new Request("http://localhost/shop/items", { method: "POST" }),
      );
      assert.equal(created.status, 201);
      assert.deepEqual(await created.json(), { id: 7 });
      const missing = await app.fetch(new Request("http://localhost/shop/orders"));
      assert.equal(missing.status, 404);
      assert.match((await missing.json()).detail, /Nothing was recorded for GET \/shop\/orders/);
    },
  );
});

test("HAR playback leaves out a response whose status can't be played back", () => {
  // A browser's HAR: a WebSocket upgrade (101) recorded at a path that is also fetched
  const playback = createHarPlayback({
    log: {
      entries: [
        entry("GET", "https://app.example.com/live", 101, ""),
        entry("GET", "https://app.example.com/live", 200, '{"ok":true}'),
      ],
    },
  });
  assert.equal(playback.entries, 1);
  assert.match(
    playback.notes.join("\n"),
    /1 response\(s\) have a status that can't be played back/,
  );
  const { response } = playback.handle("GET", new URL("http://localhost/live"));
  assert.equal(response.status, 200);
});
