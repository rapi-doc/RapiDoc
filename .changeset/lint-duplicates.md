---
"@rapidoc/cli": patch
---

`rapidoc lint` lints a spec with a repeated operationId or parameter again. Since version 0.1.21 of the spec validator, such a spec was reported as invalid and its other rules did not run, whatever severity you gave `operation-operationId-unique` and `operation-parameters-unique`. `rapidoc validate` now reports both as errors.
