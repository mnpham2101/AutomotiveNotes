/**
 * Styles are injected once, automatically, so consumers only import the library.
 * Override the look with CSS custom properties on .pt-root or any ancestor:
 *   --pt-paper, --pt-paper-back, --pt-ink, --pt-font, --pt-radius, --pt-shadow
 */
const STYLE_ID = 'page-turn-styles';

const CSS = `
page-turn { display: block; width: 100%; }

.pt-root {
  --pt-paper: #fdfbf7;
  --pt-paper-back: #f4efe6;
  --pt-ink: #1f1c18;
  position: relative;
  box-sizing: border-box;
  overflow: hidden;
  background: var(--pt-paper);
  color: var(--pt-ink);
  font-family: var(--pt-font, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);
  border-radius: var(--pt-radius, 0px);
  box-shadow: var(--pt-shadow, none);
  outline: none;
  touch-action: pan-y;
  user-select: none;
  -webkit-user-select: none;
  -webkit-tap-highlight-color: transparent;
}

/* ---- the pages themselves ---------------------------------------------- */

.pt-pages { position: absolute; inset: 0; }

/* margin: 0 matters - a page may be a figure, blockquote or other element that
   carries a UA margin, which would inset it from the paper edge. */
.pt-page {
  position: absolute;
  inset: 0;
  margin: 0;
  overflow: hidden;
  background: var(--pt-paper);
}
.pt-page[hidden] { display: none; }

/* ---- the curl ---------------------------------------------------------- */

/* Holds the 3D scene. No overflow and no transform of its own: either would
   flatten the preserve-3d chain below it. Clipping is done by .pt-root. */
.pt-curl {
  position: absolute;
  inset: 0;
  pointer-events: none;
  perspective-origin: 50% 45%;
}

/* Rotated into the curl frame: its local +x runs along the sweep direction. */
.pt-frame,
.pt-band {
  position: absolute;
  left: 0;
  top: 0;
  width: 0;
  height: 0;
  transform-origin: 0 0;
  transform-style: preserve-3d;
}
.pt-band { will-change: transform; }

/* One rigid band of the paper. Clips to its slice; must stay flattened so the
   sheet inside it is rasterised as a single plane. */
.pt-cell {
  position: absolute;
  left: 0;
  overflow: hidden;
  transform-origin: 0 0;
}

/* Maps page coordinates into the cell's slice. Only this moves per frame. */
.pt-wrap {
  position: absolute;
  left: 0;
  top: 0;
  width: 0;
  height: 0;
  transform-origin: 0 0;
  will-change: transform;
}

.pt-sheet { position: absolute; left: 0; top: 0; }
/* The turned-over paper floats above the page below it. */
.pt-lift { box-shadow: 0 0 16px rgba(0,0,0,0.22), 0 0 3px rgba(0,0,0,0.14); }
.pt-paper { position: absolute; inset: 0; background: var(--pt-paper); }
.pt-paper-back { background: var(--pt-paper-back); }
.pt-content { position: absolute; inset: 0; }
.pt-ghost { filter: saturate(0.2) blur(0.4px); }
.pt-shade { position: absolute; inset: 0; pointer-events: none; }

/* Shadow the roll casts on the page it has just uncovered. Starts at the fold
   and runs away from it: the roll itself hides the first ~38%, so what you see
   is the umbra hugging the paper, then the penumbra fading out. */
.pt-drop {
  position: absolute;
  pointer-events: none;
  background: linear-gradient(to right,
    rgba(0,0,0,0.32) 0%,
    rgba(0,0,0,0.32) 34%,
    rgba(0,0,0,0.27) 52%,
    rgba(0,0,0,0.17) 68%,
    rgba(0,0,0,0.07) 84%,
    rgba(0,0,0,0) 100%);
}

/* ---- chrome ------------------------------------------------------------ */

.pt-nav {
  position: absolute;
  right: 18px;
  bottom: 14px;
  z-index: 5;
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 13px;
  color: var(--pt-ink);
}
.pt-btn {
  width: 32px;
  height: 32px;
  display: grid;
  place-items: center;
  padding: 0;
  font: inherit;
  font-size: 17px;
  line-height: 1;
  color: inherit;
  cursor: pointer;
  background: rgba(255,255,255,0.72);
  border: 1px solid rgba(0,0,0,0.14);
  border-radius: 50%;
  backdrop-filter: blur(6px);
  transition: background 0.18s, opacity 0.18s;
}
.pt-btn:hover { background: #fff; }
.pt-btn:disabled { opacity: 0.32; cursor: default; }
.pt-count { font-variant-numeric: tabular-nums; opacity: 0.6; letter-spacing: 0.04em; }

.pt-hint {
  position: absolute;
  left: 18px;
  bottom: 18px;
  z-index: 5;
  font-size: 12px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  opacity: 0.42;
  transition: opacity 0.4s;
  pointer-events: none;
}
.pt-root[data-turned="1"] .pt-hint { opacity: 0; }

/* Dog-eared corner: shows which corner to grab. */
.pt-corner {
  position: absolute;
  right: 0;
  bottom: 0;
  z-index: 4;
  width: 46px;
  height: 46px;
  cursor: pointer;
  background:
    linear-gradient(315deg, rgba(0,0,0,0.10) 0%, rgba(0,0,0,0.05) 42%, rgba(0,0,0,0) 56%);
  transition: opacity 0.25s;
}
.pt-corner::after {
  content: "";
  position: absolute;
  right: 0;
  bottom: 0;
  width: 26px;
  height: 26px;
  background: linear-gradient(315deg, var(--pt-paper-back) 50%, transparent 50%);
  box-shadow: -2px -2px 5px rgba(0,0,0,0.16);
}
.pt-root[data-turning="1"] .pt-corner,
.pt-root[data-turning="1"] .pt-nav { opacity: 0; }
.pt-root[data-turning="1"] .pt-nav { pointer-events: none; }
.pt-nav, .pt-corner { transition: opacity 0.2s; }

@media (prefers-reduced-motion: reduce) {
  .pt-corner { display: none; }
}
`;

/** Injects the stylesheet once per document. Safe to call repeatedly. */
export function injectStyles(doc = document) {
  if (!doc || doc.getElementById(STYLE_ID)) return;
  const style = doc.createElement('style');
  style.id = STYLE_ID;
  style.textContent = CSS;
  (doc.head ?? doc.documentElement).appendChild(style);
}

export { CSS as styleText };
