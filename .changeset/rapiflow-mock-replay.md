---
"@rapidoc/cli": minor
"@rapidoc/mock": minor
---

`rapidoc flow run --mock` runs Arazzo workflows against RapiMock, started for every source without `--server` (stateful, with a step's `x-mock-server-status-code` as `Prefer: code=`), and `--from-report` runs a `report.json`'s workflows again with the inputs it recorded. `rapidoc mock --har <file>` plays back the responses a HAR file recorded, matched by method, path and order; a `flow run` HAR now names each request's source (`_source`, `log._servers`), so each source is served under `/<source>` to replay a run offline.
