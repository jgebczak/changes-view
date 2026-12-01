# changes-view

A small script that draws a word-level "what changed" widget for a draft message and its polished version. It's loaded from jsDelivr by Claude's inline visuals, so each widget only needs one script tag and its data.

The repo holds only the generic display code. No drafts, messages or personal data are ever stored here: those live inside each widget.

## Usage

```html
<div id="cv"></div>
<script src="https://cdn.jsdelivr.net/gh/USER/changes-view@v1.1.0/cv.js"></script>
<script>
if (window.CV) CV.render("#cv", { S: [/* segments */], K: [/* key rows */] });
else document.getElementById("cv").textContent = "Changes view couldn't load. The polished version is below.";
</script>
```

Replace `USER` with your GitHub username. Always load a tagged version (e.g. `@v1.1.0`), never a branch: tagged files are cached permanently and can't change under you.

## What it shows

- Three toggle buttons: **Polished** (default), **Changes**, **Original**. The active one is highlighted.
- **Changes**: removed text red and struck through, added text green, a numbered badge after each change, colored by category. Small errors kept on purpose get a dotted underline and a `K` badge.
- A key below the text (only in Changes), plus an HTML tooltip on each badge in the text (hover, tap or keyboard focus) with the category and the explanation.
- If the data is inconsistent (a badge with no key row, a key row with no badge, an unknown type or category), a short red note appears under the key in Changes.

## Data format

`S`: the text in order, as segments:

| Segment | Meaning |
|---|---|
| `["s", text]` | unchanged |
| `["d", text]` | removed |
| `["i", text]` | added |
| `["k", text]` | small error kept on purpose |
| `["n", id]` | badge: a number, or `"K"` |
| `["br"]` | line break inside a message |
| `["split"]` | a `---` message split, shown as a dashed "message split" line |

Put a removal right before its replacement, then the badge.

`K`: key rows as `[id, description, category]`. Categories: `ai` (AI tell, violet), `style` (style rule, blue), `grammar` (amber), `other` (outlined gray), `kept` (gray).

Optional fields: `title` (screen-reader summary), `view` (`"pol"`, `"diff"` or `"orig"`, default `"pol"`).

## Releasing a new version

1. Edit `cv.js` and bump `VERSION` at the top.
2. Commit, then create a matching tag, e.g. `v1.0.1`, and push the tag.
3. Update the version in the URL in the project instructions.

## Local testing

Open `example.html` in a browser (it loads `cv.js` from the same folder). Colors fall back to built-in values outside Claude, so it looks close to the real thing.
