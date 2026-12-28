---
"rapidoc": minor
"@rapidoc/prerender": minor
"@rapidoc/mcp": minor
---

`<rapi-flow animate>` now marks where a workflow starts and ends, and its controls are on the diagram. The first box shows START: press it to play the animation from the start; the chips beside it change the speed and, once it plays, pause and resume it. Where a path stops, the dot becomes END, green or red, on the top edge of the box it stopped at, held for two seconds before a loop restarts; a path cut short by a goto back shows an orange END, and one that leaves for another workflow shows GOTO. A workflow with no inputs gets a first box, titled "No inputs", while `animate` is on. The play, replay and speed buttons above the diagram are gone, and with them the CSS part `animation-replay`; `animation-play` and `animation-speed` are now chips, and `animation-pause` is new. The row above the diagram is gone: **Simulated** and the path's caption are plain text left of the first box (a workflow with one path has **Simulated** alone, under that box), and the view picker of `show-view-picker="true"` is three icons beside the diagram's top right corner, with or without `animate`. The animated SVG of `renderArazzoWorkflow` shows START and END too.
