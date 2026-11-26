# page-turn

A page transition that behaves like paper. The top page lifts at the bottom-right corner, rolls up and travels diagonally across the sheet, uncovering the page below it a little more with every frame. The copy you see rolling is the real content of the page you are leaving: its lines compress towards the crease, go over the crest, and vanish as the paper turns its back to you.

Arrow keys, the scroll wheel, and dragging the corner all drive it. Dependency-free ES module; styles are injected automatically.

## Run the demo

Go into the `demo` folder and start the server from there. No packages need to be installed.

With npm:

```sh
cd page-turn/demo
npm start
```

With Python:

```sh
cd page-turn/demo
npm run build                # copies the library into demo/lib/ (npm start does this too)
python -m http.server 8000
```

Then open **http://localhost:8000/**.

`npm start` copies the library into `demo/lib/` and serves the folder. Python does not copy anything, so run `npm run build` after changing `src/`. The demo's `main.js` imports the library by package name (`import "page-turn"`), and the `importmap` in `index.html` maps that name to `./lib/page-turn/index.js`.

The demo page carries two frame-rate readouts: a live meter counting every frame the browser paints, and the per-turn average the library measures itself. Sliders for the angle, duration, roll radius, band count and show-through let you see what each one costs.

## Install

Copy the `page-turn/` folder into your project, or publish it to npm and install it normally.

For a bundled project (Vite, Webpack, Parcel, etc.), import it directly:

```js
import { PageTurn } from "page-turn";
```

For a plain HTML page without a bundler, add an [import map](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/script/type/importmap) so the browser can resolve the package name. Adjust the path to where you placed the folder:

```html
<script type="importmap">
  { "imports": { "page-turn": "./page-turn/src/index.js" } }
</script>
<script type="module" src="./main.js"></script>
```

The library is an ES module with no build step. Browsers block ES modules on `file://`, so serve the page over HTTP (any static server works).

## Use

Import once, then use either the element or the class.

### 1. Element (plain HTML, React, Vue, Svelte, etc.)

Every child element becomes a page. That is the whole setup:

```html
<script type="module">
  import "page-turn";            // registers <page-turn>
</script>

<page-turn>
  <section>Page one</section>
  <section>Page two</section>
  <section>Page three</section>
</page-turn>
```

```html
<!-- fixed size, slower turn, no wrap-around at the ends -->
<page-turn width="900" height="600" duration="1200" no-loop>...</page-turn>

<script type="module">
  const book = document.querySelector("page-turn");
  book.next();
  book.addEventListener("change", (e) => console.log("now on", e.detail.index));
</script>
```

### 2. Class (any JavaScript)

```js
import { PageTurn } from "page-turn";

const book = new PageTurn("#book", {
  pages: ["<h1>One</h1>", "<h1>Two</h1>"],   // or leave out to use the children
  duration: 900,
  angle: 34,
  onChange: (index, page) => console.log(index, page),
});

book.next();
book.prev();
book.goTo(2);
book.destroy();       // hands your page elements back untouched
```

### Sizing

| Setup | Result |
|---|---|
| nothing set | fills the parent width, height from `aspectRatio` (default `3 / 2`) |
| `width` + `height` | fixed pixel size |
| `height="100%"` in a parent with a set height | fills the parent |
| `width` only | fixed width, height from `aspectRatio` |

Resizing the container re-reads the geometry automatically. A resize mid-turn lands the turn rather than animating with stale measurements.

## Options

| Option | Default | Notes |
|---|---|---|
| `pages` | `null` | HTML strings or elements; omit to use the container's children |
| `startIndex` | `0` | |
| `width`, `height` | `null` | px number or CSS string; `null` = responsive |
| `aspectRatio` | `'3 / 2'` | used when `height` is null |
| `duration` | `900` | ms for a full turn; a partial turn is proportionally shorter |
| `angle` | `34` | degrees the sweep runs below the horizontal; `0` = straight across |
| `radius` | `'auto'` | roll radius in px. `'auto'` = 10% of the short side, 36-128 |
| `strips` | `22` | rigid bands across the roll. Fewer = cheaper, more faceted |
| `perspective` | `1800` | px |
| `showThrough` | `0.055` | how much print shows through the back of the paper, 0-1 |
| `easing` | `null` | `t => t`, 0-1; defaults to ease-in-out cubic |
| `loop` | `true` | wrap around at the ends |
| `keyboard` | `true` | `true` listens on the document, `'focus'` only when focused, `false` off |
| `wheel` | `true` | wheel and trackpad; consumes the event so the host page will not scroll |
| `drag` | `true` | grab the paper and drag it across, with mouse or finger |
| `showNav`, `showHint`, `showCorner` | `true` | the arrows and counter, the hint line, the dog-eared corner |
| `hint` | `'Arrow keys · scroll · drag the corner'` | |
| `onChange(index, page)` | `null` | fires only when the page actually changed |
| `onTurnStart(from, to, dir)`, `onTurnEnd(index, changed)` | `null` | |

Element attributes map to these: `width`, `height`, `aspect-ratio`, `duration`, `angle`, `radius`, `strips`, `perspective`, `show-through`, `start-index`, `hint`, and the flags `no-loop`, `no-keyboard`, `focus-keyboard`, `no-wheel`, `no-drag`, `no-nav`, `no-hint`, `no-corner`. Any other option goes through `el.options = { ... }`.

### Controls

| Input | Does |
|---|---|
| `←` `→`, `PageUp` `PageDown` | turn back / forward |
| `Home` `End` | jump to the first / last page |
| wheel or trackpad | down or right turns forward; one flick is one page |
| drag | the fold follows your hand; let go past 40% (or flick) to complete, short of it to spring back |
| click the corner, or the arrows | turn forward / back |

Keys are ignored while you are typing in an input, a textarea, a select or anything `contenteditable`.

### Events and readings

`turnstart`, `turnend` and `change` are dispatched on the container and bubble.

```js
book.addEventListener("turnend", (e) => {
  e.detail; // { index, from, dir, fps, completed }
});
```

`fps` is the average over that turn's animated frames, measured by the library. `book.index`, `book.length`, `book.turning` and `book.fps` are also readable directly.

## Theming

Set CSS variables on the container or any ancestor:

```css
page-turn {
  --pt-paper: #fdfbf7;        /* the page, and the paper behind your content */
  --pt-paper-back: #f3ece0;   /* the back of the sheet, seen once it turns over */
  --pt-ink: #1f1c18;          /* the nav chrome */
  --pt-font: Georgia, serif;
  --pt-radius: 3px;
  --pt-shadow: 0 18px 42px -12px rgba(60, 44, 24, 0.42);
}
```

Give each page its own background if you do not want the paper colour showing. Note that `--pt-paper-back` is what the reverse of a dark page looks like, so set it deliberately if your pages are dark.

## How it works

A turn happens in a rotated frame where `s` runs along the direction the fold travels. A fold at `s = sF` leaves the sheet flat behind it and wraps everything past it around a cylinder of radius `R` tangent to the page:

```
l = s - sF                                     arc length past the fold
l <= PI*R:  s'' = sF + R*sin(l/R),  z = R*(1 - cos(l/R))     the roll
l >  PI*R:  s'' = sF - (l - PI*R),  z = 2R                   the flipped tail
```

The two cases share a tangent where they meet, so the surface is smooth, and the tail is the part that has already gone over the top and lies back-side-up over the page.

Because the deformation depends only on `s`, the surface can be cut into narrow bands of constant `s`, each of which is rigid. So each band is one element holding a snapshot of the page, clipped to its slice and placed with a single 3D transform. Bands sit on the **chord** of their arc segment rather than the tangent, which makes neighbours meet exactly; they are then overlapped by 0.6px so no antialiased hairline can show between them.

What makes it cheap is that a band's angle never changes during a turn - only the fold moves. Its transform, which face of the paper it shows, and its Lambert shading are therefore all solved once, at build time. Per frame the library writes the band group's position and each band's window onto the page: 23 transforms at the default settings, no layout and no repaint. Bands past 90 degrees have their backs to you, so they carry no snapshot at all, which halves the clones a turn needs - 13 composited layers rather than 24.

Shading is normalised so flat paper comes out at exactly 1.0, which is how the roll joins the untouched part of the page invisibly. It puts a bright crest around 31 degrees, a dark hollow inside the roll, and a flipped tail as bright as a fresh page. The cast shadow is placed where the geometry says the umbra falls: out to about 1.6R past the fold, on the side the page was just lifted off.

Going backwards is the same code mirrored. Forwards, the page being rolled is the one leaving and the arriving page lies flat underneath; backwards, the arriving page unrolls on top of the page that stays. Same geometry, swept the other way.

## Files

```
src/index.js        entry point; registers <page-turn>
src/page-turn.js    PageTurn class: pages, input, the turn lifecycle
src/curl.js         the renderer: geometry, bands, shading
src/element.js      <page-turn> custom element wrapper
src/styles.js       CSS, injected once
demo/
  index.html        the demo book, as markup
  main.js           frame-rate meters and the options panel
  style.css         demo chrome and page interiors
  serve.mjs         npm start: copies the library and serves the folder
  package.json      npm start / npm run build
```

## Notes and limits

- **Pages are absolutely positioned** and fill the container, so a page's own `position` or margins are overridden. Each child gets the `pt-page` class; style your pages through your own classes.
- **The rolling paper is a DOM snapshot**, cloned when the turn starts. Live state inside a page does not come with it: a `<canvas>` copies as a blank canvas, a `<video>` or `<iframe>` restarts, and script-driven content is frozen at the moment of the turn. The page you land on is always the real element, not a copy, so only the page that is leaving is ever a snapshot.
- Snapshots have their `id` attributes stripped, so `getElementById` and `label[for]` keep pointing at your live page.
- `prefers-reduced-motion: reduce` turns pages instantly, with the events still firing.
- The roll needs enough bands to look round: at `strips: 8` the facets are visible, and the default 22 puts the in-band error at about 0.2px. Above ~30 you are paying for layers you cannot see.
- Uses CSS 3D transforms, so it runs on any modern browser without WebGL. It does need `transform-style: preserve-3d`, which rules out IE and very old Edge.
- One page is on screen at a time. This is a single-sheet curl, not a two-page book spread with a spine.
- `wheel` consumes the scroll while the pointer is over the book. Set `wheel: false` if the book is embedded in a scrolling page and should not trap it.
