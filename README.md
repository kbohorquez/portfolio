# portfolio

Kat Bohorquez's product design portfolio. Plain HTML, CSS and JS, with no build step.

## Structure

```
index.html                         Home: short intro and project tiles
about/index.html                   About: bio, bookshelf, history
contact/index.html                 Contact
dark-mode/index.html               Case study: dark mode for the BID Component Library
design-system-case-study/index.html  Case study: the BID Design System
assets/css/tokens.css              Primitive + semantic tokens (light and dark)
assets/css/site.css                Components and layout (semantic tokens only)
assets/js/site.js                  Theme toggle, token inspector, TOC, lightbox
assets/img/                        Images 
```

The case study URLs match the old Webflow site (`/dark-mode`, `/design-system-case-study`).

## Run locally

```sh
python3 -m http.server 8000
# open http://localhost:8000
```

Opening the files directly also works. The token inspector needs a local server
to read `tokens.css`; without one it shows raw hex values.

## Tokens

`tokens.css` follows the same two-layer model as the dark mode case study:

- **Primitives** are literal values named `family-grade` (`paper-0`, `ink-90`, `night-95`, `cobalt-60`).
- **Semantics** are named `category-component-property-state` (`color-text-primary`,
  `color-surface-raised`) and point at a primitive. `[data-theme="dark"]` remaps them.

`site.css` only uses semantic tokens. To retheme, change the mappings in `tokens.css`.
Any element can be pinned to a theme with `data-theme="light"` or `data-theme="dark"`.
Image frames use this (`.canvas`), because most diagrams were drawn on a light artboard.

## Features

- **Light/dark wipe:** the dark mode project tile on the home page sweeps between
  `wireframe-light.png` and `wireframe-dark.png` on a loop (CSS only; holds at a 50/50
  split for reduced motion).
- **USWDS → BID morph:** the design system tile cycles through four components
  (`assets/img/ds-anim/<name>-uswds.png` / `<name>-bid.png`), crossfading each USWDS
  version into its BID version. CSS only; 24s loop. To add a pair, copy a `.ds-pair`
  block in `index.html`, set `--i`, the width `--w`, and `--ratio` (tallest image's
  height ÷ width), then bump the loop length in `site.css`.
- **Inspect (press I, no button):** hover any element to see its semantic tokens, the primitive
  behind each, and its type specs.
- **Theme toggle:** follows the system setting, remembered in localStorage.

## Deploy

It's a static site, so any static host works. For GitHub Pages: Settings → Pages →
deploy from `main` / root. Then point katbohorquez.com at it with a `CNAME` file.
