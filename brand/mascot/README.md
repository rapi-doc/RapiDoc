# Sprout, the RapiDoc mascot

A seedling that wears the logo's three leaves in a headband, for every RapiDoc product, on websites and in videos. It comes with and without an OpenAPI spec in its hand. Reuse these files; don't redraw the character.

| File | What it is |
| :--- | :--- |
| `stills/` | Images with a transparent background, for pages, READMEs and slides |
| `sprout.js` | **The mascot**, animated. One classic script, no dependencies. Every change to Sprout is made here. |
| `samples.html` | Every mood, with and without the spec. Open it in a browser. It contains a copy of `sprout.js`. |
| `video-scene.html` | A 14-second sample scene, to start a new video scene from |
| `update-page.mjs` | Copies `sprout.js` into `samples.html` |
| `make-stills.mjs` | Draws `stills/` again from `sprout.js` (needs Google Chrome) |

After a change to `sprout.js`, run `node brand/mascot/update-page.mjs` and `node brand/mascot/make-stills.mjs`.

## Still images

PNG, 840 × 760, transparent. All have the same size with the feet in the same place, so one can replace another on a page without a jump.

| Mood | Without the spec | With the spec |
| :--- | :--- | :--- |
| Standing | `sprout-idle.png` | `sprout-idle-spec.png` |
| Waving | `sprout-wave.png` | `sprout-wave-spec.png` |
| Travelling | `sprout-travel.png` | `sprout-travel-spec.png` |
| Something failed | `sprout-sad.png` | `sprout-sad-spec.png` |
| Celebrating | `sprout-celebrate.png` | `sprout-celebrate-spec.png` |

A site copies the ones it uses into its `public/` folder, as it does with the logos. Give the image an `alt` text, or `alt=""` where it is only decoration.

## Animated, on a web page

Sprout is drawn on a 2D canvas, and only where it is: the rest stays transparent. Its feet are at (0, 0) and it is about 300 units tall.

```html
<canvas id="sprout" width="840" height="760" style="width: 420px" role="img" aria-label="Sprout, the RapiDoc mascot, waving"></canvas>
<script src="sprout.js"></script>
<script>
  const g = document.getElementById("sprout").getContext("2d");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  requestAnimationFrame(function draw(now) {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, 840, 760);
    g.setTransform(2, 0, 0, 2, 420, 710); // twice its size, feet near the bottom
    MASCOTS.sprout.draw(g, { t: now / 1000, wave: 1 });
    if (!still) requestAnimationFrame(draw);
  });
</script>
```

## In a video

A scene for `rapiflow-video/render.mjs` sets `window.LENGTH` (seconds) and `window.frame(t)`, which draws the moment `t` and returns the picture:

```html
<canvas id="c" width="1920" height="1080"></canvas>
<script src="/brand/mascot/sprout.js"></script>
<script>
  const g = document.getElementById("c").getContext("2d");
  window.LENGTH = 4;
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

The sample scene, from `rapiflow-video/` (`?spec` carries the spec, `&light` uses the light background):

```bash
SCENE='brand/mascot/video-scene.html?spec' node render.mjs <frames folder> 60
swift encode.swift <frames folder> 60 <out.mp4>
```

`rapiflow-video/` with these two tools is a local folder, not in the repository. In a 3D scene, draw Sprout on a canvas of its own and use that as a texture, or draw it over the finished 3D frame.

## The pose

`draw(g, pose)` depends only on the pose, so frames can be drawn in any order. Everything is optional.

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

Move the values smoothly between 0 and 1, over about 0.25 seconds, to change mood. `storyPose` in `sprout.js` shows flights in an arc, take-off, landing and the mood changes.

## Keep

- The leaves keep the logo's shape, order and colours ([`brand/README.md`](../README.md)): green at the back, yellow, orange in front.
- Sprout is a seedling with a leaf crown. Don't add feathers, braids or face paint, and don't describe it as a Native American character.
