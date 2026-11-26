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
export function geometry(W, H, angleDeg, dir) {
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
export function shade(psi) {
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
export function deform(s, sF, R) {
  const l = s - sF;
  if (l <= 0) return { s, z: 0 };
  if (l <= Math.PI * R) {
    const phi = l / R;
    return { s: sF + R * Math.sin(phi), z: R * (1 - Math.cos(phi)) };
  }
  return { s: sF - (l - Math.PI * R), z: 2 * R };
}

/** The fold travel of a full turn: across the page, plus the roll's own arc. */
export function foldRange(geo, R) {
  return { start: geo.sMax, end: geo.sMin - Math.PI * R };
}

export class Curl {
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
