---
"rapidoc": minor
"@rapidoc/cli": minor
---

`<rapi-flow>` with a report marks the workflows the report has no run of (○, "Not in the recorded run") in the dropdown and the side list, counts the report's results under **Workflow run report**, the report's file name and when the run started (part `report-tally`) and says so above such a workflow's diagram (part `not-run`), so a report of a few of a file's workflows doesn't read as the rest failing. A workflow that could not run (missing inputs, a server it can't reach, something in the file that can't run) is marked with an orange ⚠ instead of the red ✗ of a failed one, also in `report.html`.
