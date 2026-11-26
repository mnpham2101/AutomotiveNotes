import { injectStyles } from "./styles.js";
import { Curl, geometry, foldRange } from "./curl.js";

export const DEFAULTS = {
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
export class PageTurn {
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
