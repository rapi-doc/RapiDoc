import test from "node:test";
import assert from "node:assert/strict";
import themeTokens, {
  THEME_PRESETS,
  THEMES,
  isValidHexColor,
  isValidTheme,
  normalizeTheme,
  applyCustomTheme,
  contrastRatio,
  readableAccent,
} from "../../packages/rapidoc/src/styles/theme-tokens.js";
import navStyles from "../../packages/rapidoc/src/styles/nav-styles.js";

test("theme-validation", async (t) => {
  await t.test("isValidHexColor validates 3, 6, and 8 digit hex color codes", () => {
    // Valid hex colors
    assert.equal(isValidHexColor("#fff"), true);
    assert.equal(isValidHexColor("#FFF"), true);
    assert.equal(isValidHexColor("#3b82f6"), true);
    assert.equal(isValidHexColor("#10B981"), true);
    assert.equal(isValidHexColor("#12345678"), true);
    assert.equal(isValidHexColor("  #abc  "), true);

    // Invalid hex colors
    assert.equal(isValidHexColor("fff"), false);
    assert.equal(isValidHexColor("#gg1234"), false);
    assert.equal(isValidHexColor("#12"), false);
    assert.equal(isValidHexColor("#12345"), false);
    assert.equal(isValidHexColor("rgb(255, 0, 0)"), false);
    assert.equal(isValidHexColor("red"), false);
    assert.equal(isValidHexColor(""), false);
    assert.equal(isValidHexColor(null), false);
    assert.equal(isValidHexColor(undefined), false);
  });

  await t.test("isValidTheme accepts only presets and valid hex colors", () => {
    // Presets
    for (const preset of THEME_PRESETS) {
      assert.equal(isValidTheme(preset), true, `Preset "${preset}" should be valid`);
      assert.equal(
        isValidTheme(preset.toUpperCase()),
        true,
        `Uppercase "${preset}" should be valid`,
      );
    }

    // Hex colors
    assert.equal(isValidTheme("#3b82f6"), true);
    assert.equal(isValidTheme("#fff"), true);

    // Invalid themes
    assert.equal(isValidTheme("default"), false);
    assert.equal(isValidTheme("modern"), false);
    assert.equal(isValidTheme("dark"), false);
    assert.equal(isValidTheme("light"), false);
    assert.equal(isValidTheme("custom-blue"), false);
    assert.equal(isValidTheme("rgb(0, 0, 0)"), false);
    assert.equal(isValidTheme(""), false);
    assert.equal(isValidTheme(null), false);
  });

  await t.test("normalizeTheme returns allowed presets as-is", () => {
    for (const preset of THEME_PRESETS) {
      const res = normalizeTheme(preset);
      assert.equal(res.theme, preset);
    }

    // Case-insensitive preset
    const resUpper = normalizeTheme("COBALT");
    assert.equal(resUpper.theme, "cobalt");
  });

  await t.test("normalizeTheme returns valid hex color as-is", () => {
    assert.deepEqual(normalizeTheme("#3b82f6"), { theme: "#3b82f6" });
    assert.deepEqual(normalizeTheme("#10B981"), { theme: "#10B981" });
    assert.deepEqual(normalizeTheme("#fff"), { theme: "#fff" });
  });

  await t.test('normalizeTheme falls back to "amber" for any invalid or missing theme', () => {
    assert.deepEqual(normalizeTheme("foobar"), { theme: "amber" });
    assert.deepEqual(normalizeTheme("default"), { theme: "amber" });
    assert.deepEqual(normalizeTheme("modern"), { theme: "amber" });
    assert.deepEqual(normalizeTheme("dark"), { theme: "amber" });
    assert.deepEqual(normalizeTheme("light"), { theme: "amber" });
    assert.deepEqual(normalizeTheme("rgb(255, 0, 0)"), { theme: "amber" });
    assert.deepEqual(normalizeTheme("hsl(200, 50%, 50%)"), { theme: "amber" });
    assert.deepEqual(normalizeTheme(""), { theme: "amber" });
    assert.deepEqual(normalizeTheme(null), { theme: "amber" });
    assert.deepEqual(normalizeTheme(undefined), { theme: "amber" });
  });

  await t.test("navigation uses the shadcn/ui --sidebar-* tokens", () => {
    for (const token of [
      "--sidebar",
      "--sidebar-foreground",
      "--sidebar-primary",
      "--sidebar-border",
      "--sidebar-ring",
      "--sidebar-width",
    ]) {
      assert.match(themeTokens.cssText, new RegExp(`${token}:`), `${token} must be defined`);
    }
    assert.match(navStyles.cssText, /background:\s*var\(--sidebar\);/);
    assert.match(
      navStyles.cssText,
      /color:\s*var\(--sidebar-accent-foreground\);\s*background:\s*var\(--sidebar-accent\);/,
    );
    // The current item is a filled block, its text in the accent and its weight unchanged
    assert.match(
      navStyles.cssText,
      /color:\s*var\(--sidebar-primary\);\s*background:\s*var\(--sidebar-active-background\);\s*\}/,
    );
    assert.match(
      themeTokens.cssText,
      /--sidebar-active-background:\s*color-mix\(in srgb, var\(--sidebar-primary\) 14%, transparent\);/,
    );
    // the accent as text: the readable variant, not the fill color
    assert.match(themeTokens.cssText, /--sidebar-primary:\s*var\(--primary-text\);/);
    assert.doesNotMatch(navStyles.cssText, /\.left-bar\.active/);
    assert.doesNotMatch(navStyles.cssText, /\.colored-block\.active/);
  });

  await t.test("sidebar logo slot uses --sidebar-logo-max-height and overflow clipping", () => {
    assert.match(themeTokens.cssText, /--sidebar-logo-max-height:\s*60px;/);
    assert.match(navStyles.cssText, /max-height:\s*var\(--sidebar-logo-max-height\);/);
    assert.match(navStyles.cssText, /overflow:\s*hidden;/);
  });

  await t.test("the five presets each define dark, light and system-light rules", () => {
    assert.deepEqual(THEME_PRESETS, ["ember", "carbon", "cobalt", "jade", "indigo", "amber"]);
    for (const preset of THEME_PRESETS) {
      assert.match(
        themeTokens.cssText,
        new RegExp(`:host\\(\\[theme='${preset}'\\]\\)`),
        `${preset} dark rule`,
      );
      assert.match(
        themeTokens.cssText,
        new RegExp(`:host\\(\\[theme='${preset}'\\]\\[color-scheme='light'\\]\\)`),
        `${preset} light rule`,
      );
      assert.match(
        themeTokens.cssText,
        new RegExp(`:host\\(\\[theme='${preset}'\\]\\[color-scheme='system'\\]\\)`),
        `${preset} system rule`,
      );
    }
    // Only the default preset applies without a theme attribute
    assert.match(themeTokens.cssText, /:host\(\[theme='amber'\]\),\s*:host\(:not\(\[theme\]\)\)/);
    assert.doesNotMatch(themeTokens.cssText, /:host\(\[theme='carbon'\]\),\s*:host\(:not/);
  });

  await t.test("a hex color is kept as a custom theme, not mapped to a preset", () => {
    assert.deepEqual(normalizeTheme("#f76b39"), { theme: "#f76b39" });
  });

  await t.test(
    "light theme default surfaces use #27272a foreground and derived card-foreground",
    () => {
      assert.match(
        themeTokens.cssText,
        /:host\(\[color-scheme='light'\]\)[\s\S]*?--foreground:\s*#27272a;/,
      );
      assert.match(
        themeTokens.cssText,
        /:host\(\[color-scheme='light'\]\)[\s\S]*?--card-foreground:\s*color-mix/,
      );
    },
  );

  await t.test("--ring follows --primary so every theme has a focus ring", () => {
    assert.match(themeTokens.cssText, /--ring:\s*var\(--primary\);/);
    assert.match(themeTokens.cssText, /--focus-shadow:[^;]*var\(--ring\)/);
  });

  await t.test("--font-sans and --font-mono are plain shadcn/ui font tokens", () => {
    assert.match(themeTokens.cssText, /--font-sans:\s*-apple-system/);
    assert.match(themeTokens.cssText, /--font-mono:\s*ui-monospace/);
  });

  await t.test("applyCustomTheme ignores a value that is not a string", () => {
    const removed = [];
    const element = {
      style: { removeProperty: (n) => removed.push(n), setProperty: () => assert.fail("no set") },
    };
    assert.doesNotThrow(() => applyCustomTheme(element, 42));
    assert.doesNotThrow(() => applyCustomTheme(element, { theme: "#ff0000" }));
    const cleared = [
      "--primary",
      "--primary-foreground",
      "--primary-text-dark",
      "--primary-text-light",
    ];
    assert.deepEqual(removed, [...cleared, ...cleared]);
  });

  await t.test("--primary-text is readable (4.5:1) in every preset and color scheme", () => {
    const css = themeTokens.cssText;
    for (const [name, schemes] of Object.entries(THEMES)) {
      for (const scheme of ["dark", "light"]) {
        const declared = (token) =>
          new RegExp(`--${token}:\\s*(#[0-9a-f]{6});`).exec(schemes[scheme])?.[1];
        const value = readableAccent(declared("primary"), scheme, {
          background: declared("background"),
          foreground: declared("foreground"),
          card: declared("card"),
        });
        assert.ok(css.includes(`--primary-text-${scheme}: ${value};`), `${name} ${scheme}`);
        const background = declared("background") || (scheme === "dark" ? "#1f1f23" : "#ffffff");
        assert.ok(contrastRatio(value, background) >= 4.5, `${name} ${scheme}: ${value}`);
      }
    }
    assert.match(css, /--primary-text: var\(--primary-text-dark\);/);
    assert.equal(css.match(/--primary-text: var\(--primary-text-light\);/g).length, 2);
  });

  await t.test("readableAccent darkens or lightens a custom accent just enough", () => {
    const samples = ["#f76b39", "#ff791a", "#f59e0b", "#2563eb", "#16a34a", "#0ea5e9", "#ffff00"];
    for (const hex of samples) {
      const dark = readableAccent(hex, "dark");
      const light = readableAccent(hex, "light");
      assert.ok(contrastRatio(dark, "#1f1f23") >= 4.5, `${hex} dark: ${dark}`);
      assert.ok(contrastRatio(light, "#ffffff") >= 4.5, `${hex} light: ${light}`);
    }
    assert.equal(readableAccent("#f76b39", "dark"), "#f76b39", "already readable: unchanged");
    assert.equal(readableAccent("var(--x)", "light"), "var(--x)", "not hex: as given");

    const set = {};
    applyCustomTheme({ style: { setProperty: (n, v) => (set[n] = v) } }, "#2563eb");
    assert.equal(set["--primary-text-dark"], readableAccent("#2563eb", "dark"));
    assert.equal(set["--primary-text-light"], readableAccent("#2563eb", "light"));
  });

  await t.test("every method is readable on every theme's background, dark and light", () => {
    const methods = "get post put delete patch head options trace query".split(" ");
    const [dark, light, systemLight] = methods.reduce(
      (schemes, method) => {
        const values = [
          ...themeTokens.cssText.matchAll(new RegExp(`--method-${method}: (#\\w{6});`, "g")),
        ];
        assert.equal(values.length, 3, `${method}: dark, light and system-light`);
        values.forEach((match, i) => (schemes[i][method] = match[1]));
        return schemes;
      },
      [{}, {}, {}],
    );
    assert.deepEqual(systemLight, light);
    for (const theme of Object.values(THEMES)) {
      for (const [colors, css, base] of [
        [dark, theme.dark, "#1f1f23"],
        [light, theme.light, "#ffffff"],
      ]) {
        // A theme without a background of its own has the default one
        const background = /--background:\s*(#[0-9a-f]{6});/.exec(css)?.[1] || base;
        for (const [method, color] of Object.entries(colors)) {
          const ratio = contrastRatio(color, background);
          assert.ok(ratio >= 4.5, `${method} ${color} on ${background}: ${ratio}`);
        }
      }
    }
  });

  await t.test("color-scheme system under a light OS uses the light --code-bg", () => {
    const codeBg = [...themeTokens.cssText.matchAll(/--code-bg:\s*(color-mix\([^;]+\));/g)].map(
      (m) => m[1],
    );
    assert.equal(codeBg.length, 2, "one value for light, one for system-light");
    assert.equal(codeBg[0], codeBg[1]);
  });
});
