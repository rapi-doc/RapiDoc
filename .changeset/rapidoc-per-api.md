---
"@rapidoc/portal": minor
"@rapidoc/cli": patch
"create-rapidoc": patch
---

An API can have its own RapiDoc attributes, under `apis[].rapidoc`: for example `generate-missing-tags` for the one spec without tags, or `allow-try: false` for one API. They are added to those of the portal's `rapidoc:` and win over them.
