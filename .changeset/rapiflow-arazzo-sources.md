---
"rapidoc": minor
"@rapidoc/cli": minor
"@rapidoc/mcp": minor
"@rapidoc/prerender": minor
---

RapiFlow runs workflows of other Arazzo files: a step that calls `$sourceDescriptions.<name>.<workflowId>`, where `<name>` is a `type: arazzo` source, runs that workflow as a call within one file does, in `rapidoc flow run`, in `<rapi-flow>` and in exported MCP servers. The other file is loaded with its own OpenAPI sources (the same file as one already loaded shares its name and server) and its own Arazzo sources, up to 16 deep; a loop is reported. Its workflows run only when called. The diagram labels the step with the file and the workflow, and clicking it opens that file at that workflow, with a **Back to** button. `report.html` holds the called files too. A recorded run lists a calling step right after its own steps, also when it ended in the millisecond the next step started.
