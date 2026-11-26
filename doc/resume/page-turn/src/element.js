import { PageTurn } from "./page-turn.js";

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
export class PageTurnElement extends HTMLElement {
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
