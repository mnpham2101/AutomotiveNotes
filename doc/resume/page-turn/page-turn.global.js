/* page-turn library — classic build, GENERATED from src/. Edit src/ and re-run the resume generator, not this file. */

/* --- styles.js --- */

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
function injectStyles(doc = document) {
  if (!doc || doc.getElementById(STYLE_ID)) return;
  const style = doc.createElement('style');
  style.id = STYLE_ID;
  style.textContent = CSS;
  (doc.head ?? doc.documentElement).appendChild(style);
}


/* --- curl.js --- */

/**
 * curl.js - the page-curl renderer.
 *
 * THE MODEL
 *
 * A turn happens in a rotated "curl frame": `s` runs along the direction the
 * fold line travels (towards the corner that gets lifted), `t` runs along the
 * fold line itself, and `z` points at the viewer. A fold sitting at s = sF
 * leaves the sheet flat for s < sF and wraps everything past it around a
 * cylinder of radius R that is tangent to the page at the fold:
 *
 *     l = s - sF                                      (arc length past the fold)
 *     l <= PI*R:  s'' = sF + R*sin(l/R),  z = R*(1 - cos(l/R))
 *     l >  PI*R:  s'' = sF - (l - PI*R),  z = 2R      (flat, flipped-over tail)
 *
 * The first case is the roll you watch travel across the paper; the second is
 * the part that has already gone over the top and lies back-side-up. The two
 * meet with a shared tangent at l = PI*R, so the surface is smooth.
 *
 * THE RENDERING
 *
 * The deformation depends only on `s`, so the surface is cut into narrow bands
 * of constant `s`. Each band is rigid, which means one DOM element can carry a
 * snapshot of the page, clip itself to that band, and be placed with a single
 * 3D transform. A band is placed on the *chord* of its arc segment (not the
 * tangent), so neighbouring bands meet exactly and the set inscribes the
 * cylinder with no gaps.
 *
 * A band's angle - and therefore its transform, its facing and its shading -
 * depends only on its distance from the fold, which never changes. So all of
 * that is computed once, at build time. Per frame the only writes are the band
 * group's position and each band's window onto the page: pure transforms, no
 * layout, no repaint. That is what keeps the frame cost flat.
 *
 * Bands past 90 degrees have turned their backs to the viewer, so they carry
 * no page snapshot at all - just paper. Only the ~half that still faces you
 * needs a clone, which halves the cost of a turn.
 */

const DEG = Math.PI / 180;

/** Light direction inside the curl plane (from the upper left, towards you). */
const LX = -0.50;
const LZ = 0.84;
/** How much of the paper brightness survives in full shade. */
const AMBIENT = 0.36;
/** Bands overlap by this much (px) so antialiased edges cannot show seams. */
const SEAM = 0.6;
/** Lifts the curl a hair above the flat page so depth sorting is unambiguous. */
const ZBIAS = 1.2;

const el = (cls) => {
  const d = document.createElement("div");
  d.className = cls;
  return d;
};
const r3 = (n) => Math.round(n * 1000) / 1000;

/**
 * Describes the curl frame for a page of W x H at a given sweep angle.
 *
 * @param {number} W
 * @param {number} H
 * @param {number} angleDeg  tilt of the sweep direction below the horizontal
 * @param {1|-1} dir  1: sweep from the bottom-right corner towards the
 *                    top-left. -1: mirrored, from the bottom-left corner.
 */
function geometry(W, H, angleDeg, dir) {
  const a = (dir > 0 ? angleDeg : 180 - angleDeg) * DEG;
  const ca = Math.cos(a);
  const sa = Math.sin(a);
  let sMin = Infinity, sMax = -Infinity, tMin = Infinity, tMax = -Infinity;
  for (const [x, y] of [[0, 0], [W, 0], [0, H], [W, H]]) {
    const s = x * ca + y * sa;
    const t = -x * sa + y * ca;
    if (s < sMin) sMin = s;
    if (s > sMax) sMax = s;
    if (t < tMin) tMin = t;
    if (t > tMax) tMax = t;
  }
  return { W, H, a, ca, sa, sMin, sMax, tMin, tMax };
}

/**
 * Lambert shading for a band whose surface sits at angle `psi` along the roll.
 * Normalised so a flat band (psi = 0) comes out at exactly 1.0 - the flat part
 * of the page carries no overlay, and the first band has to match it.
 *
 * The front of the paper faces you while psi < 90deg; past that you see its
 * back, whose normal is the opposite one. The result: a bright crest around
 * 31deg, a dark hollow on the inside of the roll, and a flipped tail as bright
 * as an untouched page - which is what a turning page actually looks like.
 */
function shade(psi) {
  const sp = Math.sin(psi);
  const cp = Math.cos(psi);
  const front = cp > 0;
  const ndl = front ? (-sp * LX + cp * LZ) : (sp * LX - cp * LZ);
  const lum = AMBIENT + (1 - AMBIENT) * Math.min(Math.max(ndl, 0) / LZ, 1.4);
  return { front, lum };
}

/**
 * Where a page point at coordinate `s` ends up, in frame coordinates.
 * Exported for the geometry tests; the renderer never calls it.
 */
function deform(s, sF, R) {
  const l = s - sF;
  if (l <= 0) return { s, z: 0 };
  if (l <= Math.PI * R) {
    const phi = l / R;
    return { s: sF + R * Math.sin(phi), z: R * (1 - Math.cos(phi)) };
  }
  return { s: sF - (l - Math.PI * R), z: 2 * R };
}

/** The fold travel of a full turn: across the page, plus the roll's own arc. */
function foldRange(geo, R) {
  return { start: geo.sMax, end: geo.sMin - Math.PI * R };
}

class Curl {
  /** @param {HTMLElement} host an element laid over the page stack */
  constructor(host) {
    this.host = host;
    this.cells = [];
    this.frame = null;
    this.band = null;
    this.drop = null;
    this.geo = null;
    this.R = 0;
  }

  /**
   * Builds the band set for one turn. Everything that does not depend on the
   * fold position is baked in here.
   *
   * @param {object} o
   * @param {HTMLElement} o.source  the page being turned
   * @param {object} o.geo          from geometry()
   * @param {number} o.radius       roll radius in px
   * @param {number} o.strips       bands across the roll half-turn
   * @param {number} o.showThrough  0-1, how much print shows through the back
   * @param {number} o.perspective  px
   */
  build(o) {
    this.clear();
    const geo = this.geo = o.geo;
    const R = this.R = o.radius;
    const N = Math.max(6, Math.round(o.strips));
    const dphi = Math.PI / N;
    const ds = R * dphi;
    // Chord, not arc: neighbours then share an edge exactly. The extra SEAM
    // overlaps them by a sub-pixel so no hairline can appear between them.
    const kx = (2 * R * Math.sin(dphi / 2) + SEAM) / ds;

    const tSpan = geo.tMax - geo.tMin;
    const sSpan = geo.sMax - geo.sMin;
    const flatW = sSpan + 2 * R + 8;
    const tailW = sSpan + Math.PI * R + 8;

    // A snapshot to clone from. Ids are stripped once, here, so the copies
    // cannot collide with the live page. The source is usually hidden by now -
    // it is the page the copies stand in for - so clear that too, or every
    // copy inherits display:none.
    const template = o.source.cloneNode(true);
    template.removeAttribute("id");
    template.removeAttribute("hidden");
    for (const n of template.querySelectorAll("[id]")) n.removeAttribute("id");

    this.host.style.perspective = `${o.perspective}px`;

    const frame = this.frame = el("pt-frame");
    // Full precision, and the same ca/sa the band windows use below: the two
    // rotations then cancel exactly, so flat paper stays pixel-crisp.
    frame.style.transform = `matrix(${geo.ca},${geo.sa},${-geo.sa},${geo.ca},0,0)`;
    const band = this.band = el("pt-band");
    frame.appendChild(band);

    // 1. The part not lifted yet: one flat band ending at the fold. Unrotated,
    //    so its placement and its window offset are the same number.
    this.#cell(band, {
      width: flatW,
      offset: SEAM - flatW,
      transform: `translate3d(${r3(SEAM - flatW)}px,0,0)`,
      lum: 1,
      back: false,
      template,
    });

    // 2. The shadow the roll throws on the page it has uncovered. With the
    //    light up and to the left, a point of the roll at angle phi shadows the
    //    plane out to sin(phi)*R + 0.6*R*(1 - cos(phi)), so the umbra reaches
    //    about 1.6R past the fold - all of it on the newly revealed page, none
    //    of it behind the fold. Fixed relative to the fold, so it rides along
    //    with the band group and never needs repositioning.
    const drop = this.drop = el("pt-drop");
    drop.style.left = "0px";
    drop.style.top = `${r3(geo.tMin)}px`;
    drop.style.width = `${r3(2.6 * R)}px`;
    drop.style.height = `${r3(tSpan)}px`;
    drop.style.transform = "translate3d(0,0,0.6px)";
    band.appendChild(drop);

    // 3. The roll: N rigid bands inscribing the half-cylinder.
    for (let i = 0; i < N; i++) {
      const phi = i * dphi;
      const psi = phi + dphi / 2;
      const { front, lum } = shade(psi);
      this.#cell(band, {
        width: ds,
        offset: i * ds,
        transform:
          `translate3d(${r3(R * Math.sin(phi))}px,0,${r3(R * (1 - Math.cos(phi)) + ZBIAS)}px)` +
          ` rotateY(${r3(-psi)}rad) scaleX(${r3(kx)})`,
        lum,
        back: !front,
        template: front ? template : null,
      });
    }

    // 4. The tail: already over the top, lying back-side-up at z = 2R. Its
    //    rotateY(180deg) is what mirrors the show-through print for free.
    this.#cell(band, {
      width: tailW,
      offset: Math.PI * R - SEAM,
      transform: `translate3d(${SEAM}px,0,${r3(2 * R + ZBIAS)}px) rotateY(180deg)`,
      lum: shade(Math.PI).lum,
      back: true,
      template: o.showThrough > 0 ? template : null,
      ghost: o.showThrough,
      // The flipped paper floats a roll's height above the page below it, so
      // its outline needs a shadow. It sits on the paper outline rather than
      // being projected, which is a cheat, but it is the edge your eye checks.
      lift: true,
    });

    this.host.appendChild(frame);
  }

  #cell(parent, o) {
    const geo = this.geo;
    const cell = el("pt-cell");
    cell.style.top = `${r3(geo.tMin)}px`;
    cell.style.width = `${r3(o.width)}px`;
    cell.style.height = `${r3(geo.tMax - geo.tMin)}px`;
    cell.style.transform = o.transform;

    const wrap = el("pt-wrap");
    const sheet = el(o.lift ? "pt-sheet pt-lift" : "pt-sheet");
    sheet.style.width = `${geo.W}px`;
    sheet.style.height = `${geo.H}px`;
    sheet.appendChild(el(o.back ? "pt-paper pt-paper-back" : "pt-paper"));

    if (o.template) {
      const holder = el(o.ghost ? "pt-content pt-ghost" : "pt-content");
      if (o.ghost) holder.style.opacity = String(o.ghost);
      holder.appendChild(o.template.cloneNode(true));
      sheet.appendChild(holder);
    }

    // Shading lives inside the sheet so it is clipped to the outline of the
    // paper and never tints the background past the page edge.
    if (o.lum !== 1) {
      const sh = el("pt-shade");
      sh.style.background = o.lum < 1
        ? `rgba(0,0,0,${r3((1 - o.lum) * 0.92)})`
        : `rgba(255,255,255,${r3((o.lum - 1) * 0.95)})`;
      sheet.appendChild(sh);
    }

    wrap.appendChild(sheet);
    cell.appendChild(wrap);
    parent.appendChild(cell);
    this.cells.push({ cell, wrap, offset: o.offset, width: o.width, vis: null });
  }

  /**
   * Moves the fold to `sF`. `lift` (0-1) is how far into the turn we are, used
   * only to fade the cast shadow in.
   */
  set(sF, lift) {
    const geo = this.geo;
    if (!geo) return;
    const { ca, sa, tMin, sMin, sMax } = geo;
    // Rotation terms at full precision so they invert the frame exactly.
    const rot = `${ca},${-sa},${sa},${ca}`;
    const f = r3(-tMin);

    this.band.style.transform = `translate3d(${r3(sF)}px,0,0)`;

    for (const c of this.cells) {
      const sOff = sF + c.offset;
      // A band whose window has slid off the paper has nothing to draw.
      const vis = sOff + c.width > sMin && sOff < sMax;
      if (vis !== c.vis) {
        c.cell.style.visibility = vis ? "" : "hidden";
        c.vis = vis;
      }
      if (vis) c.wrap.style.transform = `matrix(${rot},${r3(-sOff)},${f})`;
    }

    // Fade the cast shadow in as the corner lifts and out again as the fold
    // runs off the far edge, where the band would otherwise sit on open paper.
    const l = Math.max(0, Math.min(1, lift));
    this.drop.style.opacity = String(r3(Math.min(1, l * 6) * Math.min(1, (1 - l) * 6)));
  }

  /** Tears the scene down and releases the clones. */
  clear() {
    this.frame?.remove();
    this.frame = this.band = this.drop = this.geo = null;
    this.cells = [];
    this.host.style.perspective = "";
  }
}

/* --- page-turn.js --- */


const DEFAULTS = {
  /** Pages: HTML strings or elements. Omit to use the container's children. */
  pages: null,
  startIndex: 0,
  /** px or CSS string; null fills the parent width. */
  width: null,
  /** px or CSS string; null uses aspectRatio. */
  height: null,
  aspectRatio: "3 / 2",

  /** Full-turn duration in ms. */
  duration: 900,
  /** Tilt of the sweep below the horizontal, in degrees. 0 = straight across. */
  angle: 34,
  /** Roll radius in px, or "auto" to scale it with the page. */
  radius: "auto",
  /** Bands across the roll's half-turn. Higher = smoother, more layers. */
  strips: 22,
  perspective: 1800,
  /** How much print shows through the back of the turned paper, 0-1. */
  showThrough: 0.055,
  /** t in 0-1 -> eased 0-1. */
  easing: null,

  /** Wrap around at the ends. */
  loop: true,
  /** true: listen on the document. "focus": only when focused. false: off. */
  keyboard: true,
  /** Wheel and trackpad. Prevents the page from scrolling while over the book. */
  wheel: true,
  /** Grab the paper and drag it across, with mouse or finger. */
  drag: true,

  showNav: true,
  showHint: true,
  hint: "Arrow keys  ·  scroll  ·  drag the corner",
  showCorner: true,

  onChange: null,
  onTurnStart: null,
  onTurnEnd: null,
};

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const cubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const cssSize = (v) => (typeof v === "number" ? `${v}px` : v);

const div = (cls) => {
  const d = document.createElement("div");
  d.className = cls;
  return d;
};

/**
 * A stack of pages that turn like paper.
 *
 *   const book = new PageTurn("#book", { pages: ["<h1>One</h1>", "<h1>Two</h1>"] });
 *   book.next();
 */
class PageTurn {
  #host;
  #root;
  #pagesEl;
  #curl;
  #pages = [];
  #i = 0;
  #o;
  #w = 0;
  #h = 0;
  #turn = null;
  #raf = 0;
  #ro = null;
  #wheelAcc = 0;
  #wheelAt = 0;
  #drag = null;
  #count = null;
  #prevBtn = null;
  #nextBtn = null;
  #fps = 0;
  #off = [];

  constructor(target, options = {}) {
    const host = typeof target === "string" ? document.querySelector(target) : target;
    if (!host) throw new Error(`PageTurn: no element matched ${target}`);
    this.#host = host;
    this.#o = { ...DEFAULTS, ...options };
    injectStyles(host.ownerDocument);
    this.#build();
  }

  // ---- public API --------------------------------------------------------

  /** Index of the page currently on top. */
  get index() { return this.#i; }
  get length() { return this.#pages.length; }
  /** The page elements, in order. */
  get pages() { return this.#pages.slice(); }
  get root() { return this.#root; }
  /** True while a turn is running or being dragged. */
  get turning() { return this.#turn !== null; }
  /** Average frames per second measured over the last animated turn. */
  get fps() { return this.#fps; }

  /** Turns to the next page. Returns false if there is nowhere to go. */
  next() {
    const to = this.#next(1);
    return to == null ? false : this.#begin(1, to, false);
  }

  /** Turns back to the previous page. */
  prev() {
    const to = this.#next(-1);
    return to == null ? false : this.#begin(-1, to, false);
  }

  /**
   * Turns to `i` with one animation, whichever side it is on.
   * @param {number} i
   * @param {1|-1} [dir] force the direction the paper moves
   */
  goTo(i, dir) {
    const to = clamp(Math.round(i), 0, this.#pages.length - 1);
    if (to === this.#i) return false;
    return this.#begin(dir ?? (to > this.#i ? 1 : -1), to, false);
  }

  /** Re-reads the container size. Called automatically on resize. */
  resize() {
    const r = this.#root.getBoundingClientRect();
    this.#w = r.width;
    this.#h = r.height;
  }

  /** Removes everything this instance added and hands the pages back. */
  destroy() {
    cancelAnimationFrame(this.#raf);
    this.#raf = 0;
    this.#turn = null;
    this.#curl.clear();
    for (const off of this.#off) off();
    this.#off = [];
    this.#ro?.disconnect();
    this.#ro = null;
    for (const p of this.#pages) {
      p.classList.remove("pt-page");
      p.hidden = false;
      this.#host.appendChild(p);
    }
    this.#root.remove();
    this.#pages = [];
  }

  // ---- construction ------------------------------------------------------

  #build() {
    const o = this.#o;
    const host = this.#host;
    const taken = o.pages ? [] : [...host.children];

    const root = this.#root = div("pt-root");
    root.tabIndex = 0;
    root.setAttribute("role", "group");
    root.setAttribute("aria-roledescription", "page turner");
    if (o.width != null) root.style.width = cssSize(o.width);
    if (o.height != null) root.style.height = cssSize(o.height);
    else root.style.aspectRatio = o.aspectRatio;

    const pagesEl = this.#pagesEl = div("pt-pages");
    root.appendChild(pagesEl);

    for (const src of o.pages ?? taken) {
      let page;
      if (typeof src === "string") {
        page = div("pt-page");
        page.innerHTML = src;
      } else if (src instanceof Element) {
        page = src;
        page.classList.add("pt-page");
      } else {
        continue;
      }
      pagesEl.appendChild(page);
      this.#pages.push(page);
    }

    // The 3D scene sits over the page stack. It only ever holds copies, so it
    // is hidden from assistive tech and from hit testing and focus.
    const curlHost = div("pt-curl");
    curlHost.setAttribute("aria-hidden", "true");
    curlHost.inert = true;
    root.appendChild(curlHost);
    this.#curl = new Curl(curlHost);

    if (o.showHint && o.hint) {
      const hint = div("pt-hint");
      hint.textContent = o.hint;
      root.appendChild(hint);
    }

    if (o.showCorner) {
      const corner = div("pt-corner");
      corner.setAttribute("aria-hidden", "true");
      this.#on(corner, "click", () => this.next());
      root.appendChild(corner);
    }

    if (o.showNav) {
      const nav = div("pt-nav");
      this.#prevBtn = this.#button("‹", "Previous page", () => this.prev());
      this.#nextBtn = this.#button("›", "Next page", () => this.next());
      this.#count = div("pt-count");
      this.#count.setAttribute("aria-live", "polite");
      nav.append(this.#prevBtn, this.#count, this.#nextBtn);
      root.appendChild(nav);
    }

    host.appendChild(root);

    this.#i = clamp(Math.round(o.startIndex), 0, Math.max(0, this.#pages.length - 1));
    this.#showOnly(this.#i);
    this.resize();
    this.#sync();
    this.#bind();
  }

  #button(label, aria, fn) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "pt-btn";
    b.textContent = label;
    b.setAttribute("aria-label", aria);
    this.#on(b, "click", fn);
    return b;
  }

  #on(el, type, fn, opts) {
    el.addEventListener(type, fn, opts);
    this.#off.push(() => el.removeEventListener(type, fn, opts));
  }

  #bind() {
    const o = this.#o;
    const root = this.#root;

    if (o.wheel) this.#on(root, "wheel", this.#onWheel, { passive: false });

    if (o.keyboard) {
      const target = o.keyboard === "focus" ? root : root.ownerDocument;
      this.#on(target, "keydown", this.#onKey);
    }

    if (o.drag) {
      this.#on(root, "pointerdown", this.#onDown);
      this.#on(root, "pointermove", this.#onMove);
      this.#on(root, "pointerup", this.#onUp);
      this.#on(root, "pointercancel", this.#onUp);
      // A drag that starts on the paper should not also drag the page content.
      this.#on(root, "dragstart", (e) => e.preventDefault());
    }

    if (typeof ResizeObserver !== "undefined") {
      this.#ro = new ResizeObserver(() => {
        const before = this.#w;
        this.resize();
        // Geometry built for the old size cannot be reused; land the turn.
        if (this.#turn && before !== this.#w) this.#commit(this.#turn.to);
      });
      this.#ro.observe(this.#root);
    }
  }

  // ---- input -------------------------------------------------------------

  #onWheel = (e) => {
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    e.preventDefault();
    if (!d || this.#turn) return;
    const now = performance.now();
    // A fresh gesture, or a reversal, starts the count over. Trackpads fire a
    // long tail of small deltas; this keeps one flick to one page.
    if (now - this.#wheelAt > 220 || Math.sign(d) !== Math.sign(this.#wheelAcc)) this.#wheelAcc = 0;
    this.#wheelAt = now;
    this.#wheelAcc += d;
    if (Math.abs(this.#wheelAcc) >= 28) {
      this.#wheelAcc = 0;
      if (d > 0) this.next();
      else this.prev();
    }
  };

  #onKey = (e) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    const t = e.target;
    if (t && (t.isContentEditable || /^(input|textarea|select)$/i.test(t.tagName))) return;
    let hit = true;
    switch (e.key) {
      case "ArrowRight": case "PageDown": this.next(); break;
      case "ArrowLeft": case "PageUp": this.prev(); break;
      case "Home": this.goTo(0, -1); break;
      case "End": this.goTo(this.#pages.length - 1, 1); break;
      default: hit = false;
    }
    if (hit) e.preventDefault();
  };

  #onDown = (e) => {
    if (!this.#o.drag || this.#turn || e.button > 0) return;
    if (e.target.closest(".pt-btn")) return;
    this.#drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, armed: false, prog: 0, v: 0, at: performance.now() };
  };

  #onMove = (e) => {
    const D = this.#drag;
    if (!D || e.pointerId !== D.id) return;

    if (!D.armed) {
      const dx = e.clientX - D.x0;
      const dy = e.clientY - D.y0;
      // Wait for a clearly horizontal intent so vertical scrolling still works.
      if (Math.abs(dx) < 10 || Math.abs(dx) <= Math.abs(dy)) return;
      const dir = dx < 0 ? 1 : -1;
      const to = this.#next(dir);
      if (to == null || !this.#begin(dir, to, true)) {
        this.#drag = null;
        return;
      }
      D.armed = true;
      D.rect = this.#root.getBoundingClientRect();
      D.s0 = this.#sAt(e, D.rect, this.#turn.geo);
      D.sF0 = this.#turn.sA;
      try { this.#root.setPointerCapture(e.pointerId); } catch { /* not critical */ }
    }

    const T = this.#turn;
    if (!T) { this.#drag = null; return; }
    e.preventDefault();

    // The fold tracks the pointer's travel along the sweep axis, so the paper
    // follows the hand from wherever it was grabbed.
    const sF = D.sF0 + T.dir * (this.#sAt(e, D.rect, T.geo) - D.s0);
    const prog = clamp((sF - T.sA) / (T.sB - T.sA), 0, 1);
    const now = performance.now();
    if (now > D.at) D.v = (prog - D.prog) / (now - D.at);
    D.prog = prog;
    D.at = now;
    this.#set(prog);
  };

  #onUp = () => {
    const D = this.#drag;
    this.#drag = null;
    if (!D?.armed || !this.#turn) return;
    const flick = D.v * 1000; // progress per second
    const target = flick > 0.6 ? 1 : flick < -0.6 ? 0 : this.#turn.prog > 0.4 ? 1 : 0;
    this.#animate(target);
  };

  #sAt(e, rect, geo) {
    return (e.clientX - rect.left) * geo.ca + (e.clientY - rect.top) * geo.sa;
  }

  // ---- turning -----------------------------------------------------------

  #next(dir) {
    const n = this.#pages.length;
    if (n < 2) return null;
    let to = this.#i + dir;
    if (to < 0 || to >= n) {
      if (!this.#o.loop) return null;
      to = (to + n) % n;
    }
    return to;
  }

  #radius() {
    const o = this.#o;
    if (o.radius !== "auto" && o.radius != null) return Number(o.radius);
    // A tenth of the short side: tight enough to read as a roll, loose enough
    // that the content bending over it is still legible.
    return clamp(Math.min(this.#w, this.#h) * 0.1, 36, 128);
  }

  #reduced() {
    return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  /**
   * Sets a turn up. Progress 0 always means "current page on top" and 1 means
   * "target page on top", whichever way the paper is moving.
   *
   * Forwards, the page being curled is the one leaving, and the page that
   * arrives lies flat underneath it. Backwards it is the mirror image: the
   * arriving page unrolls on top of the one that stays. Same code, same
   * geometry, swept the other way.
   */
  #begin(dir, to, manual) {
    if (this.#turn || to === this.#i || !this.#pages.length) return false;
    if (!this.#w || !this.#h) this.resize();

    if (this.#reduced()) {
      const from = this.#i;
      this.#emit("turnstart", { from, to, dir });
      this.#commit(to, { from, dir });
      return true;
    }

    const geo = geometry(this.#w, this.#h, this.#o.angle, dir);
    const R = this.#radius();
    const { start, end } = foldRange(geo, R);
    const sA = dir > 0 ? start : end;
    const sB = dir > 0 ? end : start;
    const curling = dir > 0 ? this.#i : to;
    const under = dir > 0 ? to : this.#i;

    this.#showOnly(under);
    this.#curl.build({
      source: this.#pages[curling],
      geo,
      radius: R,
      strips: this.#o.strips,
      showThrough: this.#o.showThrough,
      perspective: this.#o.perspective,
    });

    this.#turn = { dir, from: this.#i, to, geo, R, sA, sB, prog: 0, manual, frames: 0, t0: 0, anim: null };
    this.#root.dataset.turning = "1";
    this.#set(0);
    this.#o.onTurnStart?.(this.#i, to, dir);
    this.#emit("turnstart", { from: this.#i, to, dir });
    if (!manual) this.#animate(1);
    return true;
  }

  #ease(t) {
    return (this.#o.easing ?? cubic)(t);
  }

  #set(prog) {
    const T = this.#turn;
    if (!T) return;
    T.prog = prog;
    T.frames++;
    const sF = T.sA + (T.sB - T.sA) * prog;
    // How lifted the paper is, for the cast shadow: full at the turned end.
    this.#curl.set(sF, T.dir > 0 ? prog : 1 - prog);
  }

  #animate(target) {
    const T = this.#turn;
    if (!T) return;
    const dist = Math.abs(target - T.prog);
    if (dist < 1e-4) { this.#commit(target >= 0.5 ? T.to : T.from); return; }
    T.anim = { from: T.prog, to: target, t0: 0, dur: Math.max(90, this.#o.duration * dist) };
    cancelAnimationFrame(this.#raf);
    this.#raf = requestAnimationFrame(this.#tick);
  }

  #tick = (now) => {
    const T = this.#turn;
    if (!T?.anim) return;
    const A = T.anim;
    if (!A.t0) { A.t0 = now; T.t0 = now; T.frames = 0; }
    const u = Math.min(1, (now - A.t0) / A.dur);
    this.#set(A.from + (A.to - A.from) * this.#ease(u));
    if (u < 1) {
      this.#raf = requestAnimationFrame(this.#tick);
      return;
    }
    const ms = now - T.t0;
    if (T.frames > 1 && ms > 0) this.#fps = Math.round(((T.frames - 1) * 1000) / ms);
    this.#commit(A.to >= 0.5 ? T.to : T.from);
  };

  /** Lands on a page: real page up, scene down, in that order. */
  #commit(idx, info) {
    const T = this.#turn ?? info ?? {};
    cancelAnimationFrame(this.#raf);
    this.#raf = 0;
    this.#turn = null;
    const changed = idx !== this.#i;
    this.#i = idx;
    this.#showOnly(idx);
    this.#curl.clear();
    delete this.#root.dataset.turning;
    this.#root.dataset.turned = "1";
    this.#sync();
    this.#o.onTurnEnd?.(idx, changed);
    this.#emit("turnend", { index: idx, from: T.from, dir: T.dir, fps: this.#fps, completed: changed });
    if (changed) {
      this.#o.onChange?.(idx, this.#pages[idx]);
      this.#emit("change", { index: idx, page: this.#pages[idx] });
    }
  }

  #showOnly(i) {
    const pages = this.#pages;
    for (let k = 0; k < pages.length; k++) pages[k].hidden = k !== i;
  }

  #sync() {
    const n = this.#pages.length;
    if (this.#count) this.#count.textContent = `${this.#i + 1} / ${n}`;
    if (this.#prevBtn) this.#prevBtn.disabled = !this.#o.loop && this.#i === 0;
    if (this.#nextBtn) this.#nextBtn.disabled = !this.#o.loop && this.#i === n - 1;
  }

  #emit(type, detail) {
    this.#host.dispatchEvent(new CustomEvent(type, { detail, bubbles: true }));
  }
}

/* --- element.js --- */


// Attribute -> option name. Numeric strings become numbers.
const OPTION_ATTRS = {
  "width": "width",
  "height": "height",
  "aspect-ratio": "aspectRatio",
  "duration": "duration",
  "angle": "angle",
  "radius": "radius",
  "strips": "strips",
  "perspective": "perspective",
  "show-through": "showThrough",
  "start-index": "startIndex",
  "hint": "hint",
};

// Boolean attribute -> [option, value when present].
const FLAG_ATTRS = {
  "no-loop": ["loop", false],
  "no-keyboard": ["keyboard", false],
  "focus-keyboard": ["keyboard", "focus"],
  "no-wheel": ["wheel", false],
  "no-drag": ["drag", false],
  "no-nav": ["showNav", false],
  "no-hint": ["showHint", false],
  "no-corner": ["showCorner", false],
};

const parseValue = (raw) => (raw.trim() !== "" && !Number.isNaN(Number(raw)) ? Number(raw) : raw);

/**
 * <page-turn> custom element. Each child element becomes a page.
 *
 *   <page-turn angle="34" duration="900">
 *     <section>One</section>
 *     <section>Two</section>
 *   </page-turn>
 */
class PageTurnElement extends HTMLElement {
  static get observedAttributes() {
    return [...Object.keys(OPTION_ATTRS), ...Object.keys(FLAG_ATTRS)];
  }

  #book = null;
  #options = {};
  #queued = false;

  connectedCallback() {
    // A parser-inserted element is upgraded before its children exist, so wait
    // for the document if there is nothing to page through yet.
    if (!this.children.length && this.ownerDocument.readyState === "loading") {
      this.ownerDocument.addEventListener("DOMContentLoaded", () => this.#queue(), { once: true });
      return;
    }
    this.#queue();
  }

  disconnectedCallback() {
    this.#book?.destroy();
    this.#book = null;
  }

  attributeChangedCallback() {
    // Only rebuild once the element is live; connectedCallback does the first.
    if (this.#book) this.#queue();
  }

  /** Extra PageTurn options, e.g. { easing, onChange }. */
  set options(opts) { this.#options = opts ?? {}; this.#queue(); }
  get options() { return this.#options; }

  /** The underlying PageTurn instance, or null before it is connected. */
  get book() { return this.#book; }
  get index() { return this.#book?.index ?? 0; }
  get length() { return this.#book?.length ?? 0; }
  get fps() { return this.#book?.fps ?? 0; }

  next() { return this.#book?.next() ?? false; }
  prev() { return this.#book?.prev() ?? false; }
  goTo(i, dir) { return this.#book?.goTo(i, dir) ?? false; }

  // Batches several attribute or property changes into one rebuild.
  #queue() {
    if (this.#queued || !this.isConnected) return;
    this.#queued = true;
    queueMicrotask(() => {
      this.#queued = false;
      this.#mount();
    });
  }

  #mount() {
    if (!this.isConnected) return;
    const startIndex = this.#book?.index;
    this.#book?.destroy();
    this.#book = new PageTurn(this, {
      ...(startIndex ? { startIndex } : {}),
      ...this.#attrOptions(),
      ...this.#options,
    });
  }

  #attrOptions() {
    const o = {};
    for (const [attr, key] of Object.entries(OPTION_ATTRS)) {
      if (this.hasAttribute(attr)) o[key] = parseValue(this.getAttribute(attr));
    }
    for (const [attr, [key, value]] of Object.entries(FLAG_ATTRS)) {
      if (this.hasAttribute(attr)) o[key] = value;
    }
    return o;
  }
}

/* --- index.js --- */



// Registering on import means `import "page-turn"` is enough to use <page-turn>.
if (typeof customElements !== "undefined" && !customElements.get("page-turn")) {
  customElements.define("page-turn", PageTurnElement);
}