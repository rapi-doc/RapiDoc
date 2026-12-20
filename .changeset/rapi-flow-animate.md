---
"rapidoc": minor
---

`<rapi-flow>` can animate a workflow: with `animate="happy"` a dot travels the diagram and step boxes light up as they run, on a layer marked "Simulated" (nothing is sent). `animate="tour"` plays the default path, then each branch a run could take once (a retry twice: recovering, and running out), with a caption. A scenario tells one story: `animate="pay:503,200"` gives a step its status codes in turn, `animate="pay:bigOrder"` has it take one of its actions. `animate-loop`, `animate-speed`, `animate-start` and `animate-controls` set how it plays, `play()`, `pause()` and `restart()` control it, and `animate-step`, `animate-variant` and `animate-end` events follow it. It pauses off-screen, follows `prefers-reduced-motion`, and shows a pointer at the edge when the playing step is out of view, without scrolling the page.
