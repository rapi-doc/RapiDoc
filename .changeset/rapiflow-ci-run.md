---
"@rapidoc/cli": minor
---

New `rapidoc flow run`: runs Arazzo workflows against an API as tests in CI, with credentials from `RAPIDOC_FLOW_AUTH_*` variables, secrets masked, a JSON report (`--json-output`) and exit codes for passed (0), failed (1) and could not run (3).
