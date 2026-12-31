---
"rapidoc": patch
"@rapidoc/prerender": minor
"@rapidoc/portal": patch
---

A sidebar bound with `bindNavBar` jumps to the current item when it is out of view, where it used to glide there, and marks the operation a pre-rendered page opens at, where the tag stayed marked. `@rapidoc/prerender` has a new function, `getNavStateScript(key)`: an inline script for sites with a page per tag that gives the sidebar back as the reader left it on the page before, with tags open or closed as they were and the list where it was, for each API. A portal's API sidebar uses it, so the item you click does not move when the click loads another tag's page, and an API's tab goes back to the operation you last had open there (the tab of the API you are in goes to its first page).
