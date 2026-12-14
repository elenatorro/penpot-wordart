# WordArt plugin for Penpot

Text effects in the style of Microsoft Office WordArt: pick a tile from the
gallery, or a shape and a style, then insert new text or apply the effect to
the selected texts.

- **Follow** shapes lay the glyphs along a curve: arch up, arch down, circle,
  wave, slant up and slant down. Start offset and flip only apply to these.
- **Envelope** shapes stretch the text between a top and a bottom edge:
  inflate, deflate, wave, perspective, triangle up, fade right and cascade up.
- Styles set the font, fills (some with gradients), outer strokes and drop
  shadows.

The plugin stores its settings on each shape, so selecting a WordArt text
brings its settings back. "Make flat" removes the curve.

## Requirements

A Penpot build whose files have the `text/path` feature. Text only bends when
the file also uses the new render engine (`render-wasm/v1`).

## Run

```sh
npm install
npm run dev
```

Then open the plugin manager in Penpot and install
`http://localhost:4420/manifest.json`.

`npm run build` type-checks and writes the plugin to `dist/`.

## Deploy

Netlify builds the site from `netlify.toml` (`npm run build`, publishes
`dist/`, Node 22). Install the deployed plugin in Penpot with
`https://<site>.netlify.app/manifest.json`.
