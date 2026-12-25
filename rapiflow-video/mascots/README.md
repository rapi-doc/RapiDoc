# Sprout, the RapiDoc mascot

A seedling that wears the logo's three leaves in a headband. Approved on 2026-12-25, with and without an OpenAPI spec. Reuse this code in new videos; don't redraw the character.

| File | What it is |
| :--- | :--- |
| `mascots.js` | **The mascot.** One classic script, no dependencies. Every change to Sprout is made here. |
| `mascot-samples.html` | Every mood, with and without the spec. Open it in a browser. It contains a copy of `mascots.js`. |
| `update-page.mjs` | Copies `mascots.js` into the page. Run `node update-page.mjs` after a change. |
| `scene.html` | The 14-second sample scene, for `../render.mjs`. An example to start a new scene from. |

## Put it in a scene

Sprout is drawn on a 2D canvas, and only where it is: the canvas behind it stays as it was. Its feet are at (0, 0) and it is about 300 units tall.

```html
<canvas id="c" width="1920" height="1080"></canvas>
<script src="mascots.js"></script>
<script>
  const g = document.getElementById("c").getContext("2d");
  window.LENGTH = 4; // seconds
  window.frame = async (t) => {
    g.fillStyle = "#0b1120"; g.fillRect(0, 0, 1920, 1080);
    g.save();
    g.translate(300 + t * 330, 700); // where its feet are
    g.scale(1.2, 1.2);
    MASCOTS.sprout.draw(g, { t, fly: 1, lean: 0.8, spec: 1 });
    g.restore();
    return g.canvas.toDataURL("image/jpeg", 0.95);
  };
</script>
```

`window.LENGTH` and `window.frame(t)` are what `../render.mjs` calls. In a 3D scene, draw Sprout on a canvas of its own and use that as a texture, or draw it over the finished 3D frame.

## The pose

`draw(g, pose)` depends only on the pose, so frames can be rendered in any order. Everything is optional.

| Key | Range | Meaning |
| :--- | :--- | :--- |
| `t` | seconds | Runs the breathing, blinking, fluttering and hopping. Always pass it. |
| `fly` | 0 to 1 | Travelling: body forward, leaves and scarf streaming |
| `lean` | -1 to 1 | Direction and speed while it flies. Below 0 it turns to face left; the spec's text stays readable. |
| `spec` | 0 or 1 | 1: it carries an OpenAPI spec. Values between make the sheet grow into its hand or shrink away. |
| `wave` | 0 to 1 | Waves; with the spec, it waves the spec |
| `happy` | 0 to 1 | Hops with raised arms and closed, smiling eyes |
| `sad` | 0 to 1 | Leaves droop, worried face (a failed call) |
| `squash` | -1 to 1 | Above 0 is flattened (landing), below 0 stretched (take-off) |
| `look` | `[x, y]`, -1 to 1 | Where the eyes look |

Move the values smoothly between 0 and 1, over about 0.25 seconds, to change mood. `storyPose` in `mascots.js` shows flights in an arc, take-off, landing and the mood changes.

## Render

From the folder above:

```bash
SCENE=mascots/scene.html node render.mjs <frames folder> 60
swift encode.swift <frames folder> 60 <out.mp4>
```

`scene.html?spec` carries the spec, and `&light` uses the light background.

## Keep

- The leaves keep the logo's shape, order and colours (`brand/README.md`): green at the back, yellow, orange in front.
- Sprout is a seedling with a leaf crown. Don't add feathers, braids or face paint, and don't describe it as a Native American character.
