---
"rapidoc": minor
"@rapidoc/cli": minor
"@rapidoc/mcp": minor
---

`rapidoc flow run` writes its report (`--json-output`) as CTRF, the open Common Test Report Format, so tools that read CTRF show a run; RapiDoc's own fields (attempts, requests, responses) are under `extra["rapidoc.flow"]`. It also writes JUnit XML (`--junit-output`) and a HAR file of every request and response (`--har-output`), or all outputs into one folder (`--output-dir`); in GitHub Actions it annotates the failed step's line in the Arazzo file and writes a job summary. New `beforeRequest` and `afterResponse` hooks change each request of a workflow run (sign it, say) and read each response, with one module for `rapidoc flow run --hooks` and `<rapi-flow>`'s new `hooks` property; `<rapi-flow>` also fires `before-step` and `step-end` events.
