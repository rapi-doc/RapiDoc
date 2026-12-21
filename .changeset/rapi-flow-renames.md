---
"rapidoc": minor
"@rapidoc/portal": minor
---

`<rapi-flow>`: `spec-url` is now `openapi-url`, `allow-run` is `allow-try`, `workflow-list` is `workflow-picker` (`dropdown`, `sidebar`, `none`), and the events `flow-loaded`, `step-end` and `workflow-run` are `after-load`, `after-step` and `after-workflow`. `show-view-toggle` is `show-view-picker` (part `view-picker`), and with the new `show-source-panel` (part `source-panel`, was `document`) both are hidden unless set to `true`. Its CSS parts are named by area (`arazzo-url-*`, `workflow-header`, `workflow-picker`, `workflow-select`, `workflow-title`, `workflow-description`, `back-button`, `run-panel`, `run-log-toggle`), and, as on `<rapi-doc>`, buttons also have the parts `btn` and `btn-primary` or `btn-outline`, text fields `textbox`, and headings `heading heading-N`. Upgrade `@rapidoc/portal` and `@rapidoc/cli` together with `rapidoc`: their 1.1 releases write the old names.
