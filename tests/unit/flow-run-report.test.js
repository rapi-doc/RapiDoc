import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  readRunReport,
  findRecordedRun,
} from "../../packages/rapidoc/src/utils/arazzo/run-report.js";

const NS = "rapidoc.flow";

/** A report of `rapidoc flow run` (CTRF), cut down to what the viewer reads. */
const ctrf = {
  reportFormat: "CTRF",
  specVersion: "0.3.0",
  results: {
    tool: { name: "rapidoc flow run", version: "1.1.0" },
    summary: {
      tests: 3,
      passed: 1,
      failed: 1,
      other: 1,
      start: 1765900000000,
      stop: 1765900000100,
    },
    tests: [
      {
        name: "checkout",
        status: "failed",
        filePath: "workflows/shop.arazzo.yaml",
        message: "at step pay: $statusCode == 201",
        parameters: { sku: "A1", pin: "********" },
        steps: [
          {
            name: "pay",
            status: "failed",
            extra: {
              [NS]: {
                operation: { source: "shop", method: "POST", path: "/payments" },
                attempts: [
                  // listed after the step it came after: the viewer orders attempts by start
                  {
                    attempt: 1,
                    result: "failed",
                    startedAt: "2025-12-16T16:00:00.050Z",
                    status: 503,
                    checks: [
                      {
                        check: "SCHEMA_CHECK",
                        passed: false,
                        severity: "warn",
                        message: "extra field",
                      },
                      {
                        check: "SUCCESS_CRITERIA_CHECK",
                        passed: false,
                        severity: "error",
                        message: "$statusCode == 201",
                      },
                    ],
                    action: { type: "retry" },
                    request: { method: "POST", url: "http://api/payments", headers: {} },
                    response: { status: 503, headers: {}, body: "" },
                    harEntry: 1,
                  },
                  {
                    attempt: 2,
                    result: "failed",
                    startedAt: "2025-12-16T16:00:00.080Z",
                    status: 400,
                    checks: [{ check: "STATUS_CODE_CHECK", passed: false, severity: "error" }],
                    request: { method: "POST", url: "http://api/payments", headers: {} },
                    response: { status: 400, headers: {}, body: { error: "no" } },
                    harEntry: 2,
                  },
                ],
              },
            },
          },
          {
            name: "find",
            status: "passed",
            extra: {
              [NS]: {
                operation: { source: "shop", method: "GET", path: "/items" },
                attempts: [
                  {
                    attempt: 1,
                    result: "passed",
                    startedAt: "2025-12-16T16:00:00.010Z",
                    status: 200,
                    checks: [],
                    outputs: { id: 7 },
                    request: { method: "GET", url: "http://api/items", headers: {} },
                    response: { status: 200, headers: {}, body: [{ id: 7 }] },
                    harEntry: 0,
                  },
                ],
              },
            },
          },
          { name: "receipt", status: "skipped" },
          {
            name: "lookup",
            status: "passed",
            extra: {
              [NS]: {
                calls: "findItem",
                attempts: [
                  // starts a moment before its sub-step and ends after it, in the millisecond the
                  // next step (find) starts
                  {
                    attempt: 1,
                    result: "passed",
                    startedAt: "2025-12-16T15:59:59.999Z",
                    durationMs: 11,
                    status: null,
                  },
                ],
              },
            },
          },
          {
            name: "lookup › get",
            status: "passed",
            extra: {
              [NS]: {
                attempts: [
                  {
                    attempt: 1,
                    result: "passed",
                    startedAt: "2025-12-16T16:00:00.000Z",
                    request: { method: "GET", url: "http://api/item" },
                    response: { status: 200 },
                    harEntry: 9,
                  },
                ],
              },
            },
          },
        ],
        extra: { [NS]: { outputs: null } },
      },
      {
        name: "checkout",
        status: "passed",
        filePath: "legacy/shop.arazzo.yaml",
        steps: [],
        extra: { [NS]: { outputs: { order: 1 } } },
      },
      {
        name: "broken",
        status: "other",
        rawStatus: "error",
        filePath: "x.arazzo.yaml",
        message: "no server",
        steps: [],
      },
    ],
    extra: { [NS]: { formatVersion: 1, result: "failed", mocked: ["shop"] } },
  },
};

describe("readRunReport", () => {
  it("reads a CTRF report: runs, steps, attempts in the order they ran", () => {
    const report = readRunReport(JSON.stringify(ctrf));
    assert.equal(report.format, "ctrf");
    assert.equal(report.tool, "rapidoc flow run 1.1.0");
    assert.equal(report.start, 1765900000000);
    assert.deepEqual(report.mocked, ["shop"]);
    assert.equal(report.runs.length, 3);
    const [checkout] = report.runs;
    assert.equal(checkout.status, "failed");
    assert.equal(checkout.message, "at step pay: $statusCode == 201");
    assert.deepEqual(checkout.inputs, { sku: "A1", pin: "********" });
    // a called workflow's steps are not this diagram's
    assert.deepEqual(checkout.steps, {
      pay: { status: "failed", attempts: 2 },
      find: { status: "passed", attempts: 1 },
      receipt: { status: "skipped", attempts: 0 },
      lookup: { status: "passed", attempts: 1 },
    });
    // a step that calls a workflow comes after the steps it ran, which started with it
    assert.deepEqual(
      checkout.log.map((e) => `${e.stepId}#${e.attempt} ${e.outcome}`),
      [
        "lookup › get#1 success",
        "lookup#1 success",
        "find#1 success",
        "pay#1 failure",
        "pay#2 failure",
      ],
    );
    assert.equal(checkout.log[1].workflow, "findItem");
    // a calling step lasts as long as the steps it ran
    assert.equal(checkout.log[1].durationMs, 11);
    const [find, pay1, pay2] = checkout.log.slice(2);
    // the first check that failed at error level; warnings don't fail a step
    assert.equal(pay1.failedCriterion, "$statusCode == 201");
    assert.equal(pay2.failedCriterion, "STATUS_CODE_CHECK");
    assert.deepEqual(pay1.action, { type: "retry" });
    assert.deepEqual(find.outputs, { id: 7 });
    assert.equal(find.source, "shop");
    assert.equal(report.runs[1].outputs.order, 1);
    assert.equal(report.runs[2].status, "error");
  });

  it("reads a HAR file of flow run", () => {
    const entry = (stepId, attempt, result, status, extra = {}) => ({
      pageref: "workflows/shop.arazzo.yaml#checkout",
      request: {
        method: "POST",
        url: "http://api/payments",
        headers: [{ name: "Content-Type", value: "application/json" }],
        postData: { mimeType: "application/json", text: '{"amount":5}' },
      },
      response: {
        status,
        headers: [],
        content: { mimeType: "application/json", text: '{"ok":true}' },
      },
      _workflowId: "checkout",
      _stepId: stepId,
      _attempt: attempt,
      _result: result,
      _checks:
        result === "passed"
          ? []
          : [{ check: "STATUS_CODE_CHECK", passed: false, severity: "error" }],
      _source: "shop",
      ...extra,
    });
    const har = {
      log: {
        creator: { name: "@rapidoc/cli", version: "1.1.0" },
        pages: [
          {
            id: "workflows/shop.arazzo.yaml#checkout",
            startedDateTime: "2025-12-16T16:00:00.000Z",
          },
        ],
        entries: [
          entry("pay", 1, "failed", 503, { time: 212.6 }),
          entry("pay", 2, "passed", 201),
          { ...entry("slow", 1, "failed", 0), response: { status: 0, headers: [], content: {} } },
          { request: { method: "GET", url: "http://elsewhere/" }, response: { status: 200 } },
        ],
      },
    };
    const report = readRunReport(har);
    assert.equal(report.format, "har");
    assert.equal(report.tool, "@rapidoc/cli 1.1.0");
    assert.equal(report.start, Date.parse("2025-12-16T16:00:00.000Z"));
    assert.equal(report.runs.length, 1);
    const [run] = report.runs;
    assert.equal(run.file, "workflows/shop.arazzo.yaml");
    assert.equal(run.workflowId, "checkout");
    assert.deepEqual(run.steps, {
      pay: { status: "passed", attempts: 2 },
      slow: { status: "failed", attempts: 1 },
    });
    assert.equal(run.status, "failed");
    assert.deepEqual(run.log[0].request.body, { amount: 5 });
    assert.deepEqual(run.log[1].response.body, { ok: true });
    assert.equal(run.log[0].failedCriterion, "STATUS_CODE_CHECK");
    // the entry's time, in whole milliseconds; none when the HAR has none
    assert.equal(run.log[0].durationMs, 213);
    assert.equal(run.log[1].durationMs, undefined);
    // no response was received
    assert.equal(run.log[2].response, undefined);
  });

  it("says what it expected for anything else", () => {
    assert.throws(() => readRunReport("<testsuites/>"), /not JSON/);
    assert.throws(() => readRunReport({ results: {} }), /report\.json \(CTRF\) or run\.har/);
  });
});

describe("findRecordedRun", () => {
  const report = readRunReport(ctrf);
  it("picks the run of the shown file when several files have the workflow", () => {
    assert.equal(
      findRecordedRun(report, "checkout", "https://docs.example.com/legacy/shop.arazzo.yaml").file,
      "legacy/shop.arazzo.yaml",
    );
    assert.equal(
      findRecordedRun(report, "checkout", "http://localhost/workflows/shop.arazzo.yaml").file,
      "workflows/shop.arazzo.yaml",
    );
    // no document to match: the first
    assert.equal(findRecordedRun(report, "checkout").file, "workflows/shop.arazzo.yaml");
    assert.equal(findRecordedRun(report, "nope"), null);
  });
});
