<h1 align="center">
  <a href="https://quilljs.com/" title="Quill">Quill Rich Text Editor</a>
</h1>
<p align="center">
  <a href="https://quilljs.com/" title="Quill"><img alt="Quill Logo" src="https://quilljs.com/assets/images/logo.svg" width="180"></a>
</p>
<p align="center">
  <a title="Documentation" href="https://quilljs.com/docs/quickstart"><strong>Documentation</strong></a>
  &#x2022;
  <a title="Development" href="https://github.com/slab/quill/blob/main/.github/DEVELOPMENT.md"><strong>Development</strong></a>
  &#x2022;
  <a title="Contributing" href="https://github.com/slab/quill/blob/main/.github/CONTRIBUTING.md"><strong>Contributing</strong></a>
  &#x2022;
  <a title="Interactive Playground" href="https://quilljs.com/playground/"><strong>Interactive Playground</strong></a>
</p>
<p align="center">
  <a href="https://github.com/slab/quill/actions" title="Build Status"><img src="https://github.com/slab/quill/actions/workflows/main.yml/badge.svg" alt="Build Status"></a>
  <a href="https://npmjs.com/package/quill" title="Version"><img src="https://img.shields.io/npm/v/quill.svg" alt="Version"></a>
  <a href="https://npmjs.com/package/quill" title="Downloads"><img src="https://img.shields.io/npm/dm/quill.svg" alt="Downloads"></a>
</p>

<hr/>

[Quill](https://quilljs.com/) is a modern rich text editor built for compatibility and extensibility. It was created by [Jason Chen](https://twitter.com/jhchen) and [Byron Milligan](https://twitter.com/byronmilligan) and actively maintained by [Slab](https://slab.com).

To get started, check out [https://quilljs.com/](https://quilljs.com/) for documentation, guides, and live demos!

## Quickstart

Instantiate a new Quill object with a css selector for the div that should become the editor.

```html
<!-- Include Quill stylesheet -->
<link
  href="https://cdn.jsdelivr.net/npm/quill@2/dist/quill.snow.css"
  rel="stylesheet"
/>

<!-- Create the toolbar container -->
<div id="toolbar">
  <button class="ql-bold">Bold</button>
  <button class="ql-italic">Italic</button>
</div>

<!-- Create the editor container -->
<div id="editor">
  <p>Hello World!</p>
  <p>Some initial <strong>bold</strong> text</p>
  <p><br /></p>
</div>

<!-- Include the Quill library -->
<script src="https://cdn.jsdelivr.net/npm/quill@2/dist/quill.js"></script>

<!-- Initialize Quill editor -->
<script>
  const quill = new Quill("#editor", {
    theme: "snow",
  });
</script>
```

Take a look at the [Quill](https://quilljs.com/) website for more documentation, guides and [live playground](https://quilljs.com/playground/)!

## Download

```shell
npm install quill
```

### CDN

```html
<!-- Main Quill library -->
<script src="https://cdn.jsdelivr.net/npm/quill@2/dist/quill.js"></script>

<!-- Theme included stylesheets -->
<link
  href="https://cdn.jsdelivr.net/npm/quill@2/dist/quill.snow.css"
  rel="stylesheet"
/>
<link
  href="https://cdn.jsdelivr.net/npm/quill@2/dist/quill.bubble.css"
  rel="stylesheet"
/>

<!-- Core build with no theme, formatting, non-essential modules -->
<link
  href="https://cdn.jsdelivr.net/npm/quill@2/dist/quill.core.css"
  rel="stylesheet"
/>
<script src="https://cdn.jsdelivr.net/npm/quill@2/dist/quill.core.js"></script>
```

## What's new in this fork

This fork of Quill 2.0.3 adds toolbar and accessibility improvements and a security fix on top of upstream. Unless noted, each change is on by default and needs no configuration.

### Installing this fork

Each fork release on the [Releases page](https://github.com/JimmiePhlink/quill/releases) has a ready-built npm tarball attached. Point the `quill` dependency in your `package.json` at it:

```json
{
  "dependencies": {
    "quill": "https://github.com/JimmiePhlink/quill/releases/download/v2.1.0/quill-2.1.0.tgz"
  }
}
```

The package is still named `quill`, so imports such as `import Quill from "quill"` and `quill/dist/quill.snow.css` keep working. This works with npm, Yarn and pnpm. A plain `github:` dependency on this repository does not work, because the package lives in `packages/quill` and has to be built first.

npm 12 refuses URL dependencies by default (`EALLOWREMOTE`). Allow the ones in your own `package.json` by adding this line to your project's `.npmrc`:

```ini
allow-remote=root
```

The same build is also published to GitHub Packages as `@jimmiephlink/quill`. GitHub Packages asks every installer to sign in, even for public packages: create a [personal access token (classic)](https://github.com/settings/tokens) with the `read:packages` scope and add this to your project's `.npmrc`:

```ini
@jimmiephlink:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${GITHUB_TOKEN}
```

Then install it under the name `quill` with an npm alias, so imports and plugins that expect `quill` keep working:

```json
{
  "dependencies": {
    "quill": "npm:@jimmiephlink/quill@^2.1.0"
  }
}
```

### Undo and redo toolbar buttons

`undo` and `redo` can now be used as toolbar controls. They call the history module, so they behave like Ctrl/⌘+Z and Ctrl+Y or ⌘⇧Z. Both buttons are disabled automatically while there is nothing to undo or redo, and update as you type.

```js
const quill = new Quill("#editor", {
  theme: "snow",
  modules: {
    toolbar: [["undo", "redo"], ["bold", "italic", "underline"]],
  },
});
```

With a custom HTML toolbar, add `<button class="ql-undo"></button>` and `<button class="ql-redo"></button>`. If you pass your own `undo` or `redo` handler, the toolbar leaves the button's disabled state to you.

The history module now emits a `history-change` event (`Quill.events.HISTORY_CHANGE`) whenever its stacks change, which you can use to drive your own controls:

```js
quill.on(Quill.events.HISTORY_CHANGE, (stack) => {
  myUndoButton.disabled = stack.undo.length === 0;
  myRedoButton.disabled = stack.redo.length === 0;
});
```

### Readable labels and shortcut tooltips

Every toolbar control gets a human-readable `aria-label` (for example "Bold", "Heading 2", "Bulleted list") and a `title` tooltip that includes its keyboard shortcut when it has one (for example "Bold (Ctrl+B)" or "Bold (⌘B)" on macOS). Buttons that toggle a format also expose `aria-pressed`.

Labels you set yourself in HTML are never overwritten. To rename or translate controls, change the label table before creating the editor:

```js
const labels = Quill.import("ui/toolbar-labels");
labels.bold = "Gras";
labels.italic = "Italique";
labels.header["1"] = "Titre 1";

const quill = new Quill("#editor", { theme: "snow" });
```

### Keyboard navigation in the toolbar

The toolbar now follows the ARIA toolbar pattern. It is a single Tab stop, and inside it the arrow keys move between controls:

| Key | Action |
| --- | --- |
| Tab / Shift+Tab | Move focus into or out of the toolbar |
| → / ← | Next / previous control (wraps around) |
| Home / End | First / last control |

Disabled controls, such as undo with an empty history, are skipped. Open dropdowns and text inputs keep handling their own keys. Nothing needs to be enabled; it works for both generated and custom HTML toolbars.

### Inline prompt instead of `window.prompt()`

Without a theme, the toolbar's link button and embed buttons such as `image` and `video` used to open the browser's `window.prompt()` dialog. They now show a small text input next to the selection. Enter applies the value, and Escape or clicking away cancels and restores the selection. The Snow and Bubble themes keep their own tooltips and are unchanged.

You can use the same input from your own handlers with `toolbar.prompt()`:

```js
const quill = new Quill("#editor", {
  modules: {
    toolbar: {
      container: [["bold", "italic"], ["mention"]],
      handlers: {
        mention() {
          const range = this.quill.getSelection(true);
          this.prompt(range, {
            label: "Enter a name",
            placeholder: "@name",
            onSubmit: (name, range) => {
              this.quill.insertText(range.index, `@${name}`, "user");
            },
          });
        },
      },
    },
  },
});
```

The input is a `.ql-inline-prompt` element inside the editor container, so you can restyle it with CSS.

### Overflow "more" menu (opt-in)

By default the toolbar wraps onto more lines when the editor is narrow. Set `overflow: true` to keep it on one line instead: groups that don't fit move into a "more" (⋯) menu at the end of the toolbar. The layout updates automatically when the toolbar is resized.

```js
const quill = new Quill("#editor", {
  theme: "snow",
  modules: {
    toolbar: {
      container: [
        ["undo", "redo"],
        [{ header: [1, 2, 3, false] }],
        ["bold", "italic", "underline", "strike"],
        [{ list: "ordered" }, { list: "bullet" }],
        ["link", "image", "video"],
        ["clean"],
      ],
      overflow: true,
    },
  },
});
```

The menu opens from its button, closes on Escape or an outside click, and its controls join the toolbar's arrow-key navigation while it is open. The Snow and Bubble themes style the menu for you; groups are moved whole, so keep related controls in the same group.

### Security fixes

- **CVE-2025-15056 (XSS in `getSemanticHTML()`)**: the `formula` and `video` formats, and the `data-language` attribute of syntax-highlighted code blocks, now escape their values when exported to HTML. Upstream has no fix yet, so this applies to this fork only. Nothing to enable.
- **lodash-es** is updated to `^4.17.23` to pick up the fix for CVE-2025-13465.

## Community

Get help or stay up to date.

- [Contribute](https://github.com/slab/quill/blob/main/.github/CONTRIBUTING.md) on [Issues](https://github.com/slab/quill/issues)
- Ask questions on [Discussions](https://github.com/slab/quill/discussions)

## License

BSD 3-clause
