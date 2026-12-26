---
"@rapidoc/portal": minor
---

New setting `auth.picture`: with `false`, the signed-in reader's icon in the header is their initials in the portal's colors, not the picture the sign-in provider sends. The default, `true`, shows the picture as before. The initials are easier to read (the portal's accent color, with black or white letters) and also stay when a picture doesn't load, where the header had a broken image.
