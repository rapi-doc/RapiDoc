---
"rapidoc": minor
"@rapidoc/cli": minor
"@rapidoc/prerender": minor
"@rapidoc/mcp": minor
---

RapiFlow shows recorded runs. `<rapi-flow report-url="report.json">` (or `run.har`, or `showReport()`) draws a `rapidoc flow run` result on the diagram, each step passed, failed or not reached with its number of attempts, and lists every attempt's request and response as the Recorded run; Run live switches to running in the page and Show recorded run switches back. The Live run panel says where the run's requests will go. Each log entry shows how long it took, and Expand all / Collapse all opens or closes every entry. The workflow dropdown is labelled Workflow. With a report, the workflow picker marks each workflow passed, failed or not run; `workflow-list="side"` lists the workflows, numbered, in a column beside the diagram (the dropdown where the element is narrow), and picking one fires `workflow-change`; `workflow-list="none"` leaves the choice to the page. `allow-report-drop="true"` takes a dropped report file. `rapidoc flow run --output-dir` also writes `report.html` (or `--html-output <file>`): one self-contained page, the "RapiFlow report", with a card per workflow in a column beside `<rapi-flow>`, which shows the chosen one's run, expanded. Arazzo diagrams take step notes (`stepBadges`) and style `rf-passed`, `rf-failed` and `rf-skipped` steps.
