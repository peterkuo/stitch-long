# Long Screenshot Stitcher (`stitch-long`)

Combine multiple screenshots vertically or horizontally right inside your browser — reorder cards, trim repeated status bars and navigation bars, fine-tune overlap alignment, and export clean PNG or WebP images with zero uploads and no watermark.

> Live site (pending GH Publisher): `https://peterkuo.github.io/stitch-long/`
> Directory: `https://peterkuo.github.io/webApps/`

## Features (`v001 · Beta`)

- **Drag, drop, pick, or paste** multiple phone/desktop screenshots (`Ctrl/⌘+V` clipboard paste supported).
- **One-click demo**: built-in 3-part simulated chat screenshots to try cropping, alignment, and export immediately.
- **Reorder effortlessly**: drag-and-drop cards or use accessible arrow buttons; remove and clear actions include Undo toast and two-step confirmation.
- **Vertical & horizontal stitching**: switch direction instantly with automatic width/height alignment and safety downscaling for oversized canvases.
- **Per-image crop & overlap**: top/bottom (or left/right) crop sliders with fine step buttons, overlap offset with previous image, **Auto align** (local pixel-strip SAD matching), **Apply crop to all** (smartly preserves first top and last bottom), and clickable seam guide lines.
- **Clean export**: PNG or WebP (with adjustable quality and canvas background in Help), zero watermarks, zero guide lines in exported files.
- **Privacy & offline**: 100% client-side processing with zero external CDN dependencies and a standalone `offline.html` bundle.
- **Languages**: complete `zh-TW` and `en` UI (other locales safely fall back to English while shared Help/install strings cover 18 languages).

## Add to Home Screen & Offline Use

- **iPhone / iPad (Safari)**: Share → Add to Home Screen → Add.
- **Android (Chrome)**: Menu `⋮` → Install or Add to Home screen.
- **Standalone offline HTML**: Open `?` Help → Download offline HTML (`Ctrl+S` / `⌘S`). The downloaded file stays pinned to its release and works offline.

## Privacy

- All image decoding, cropping, seam detection, rendering, and export happen strictly inside your browser memory. No image is ever uploaded or written to `localStorage`.
- Only basic preferences (language, orientation, format, seam guides, background, WebP quality) are saved locally in `localStorage`.
- When hosted on `https://peterkuo.github.io/stitch-long/`, online page views are counted once per visit via GoatCounter with fixed path `/stitch-long/` (no query parameters, filenames, or user content).

## Development & Verification

```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

License: MIT (`by TaiOne`).
