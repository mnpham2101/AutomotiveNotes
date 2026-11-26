import { PageTurnElement } from "./element.js";

export { PageTurn, DEFAULTS } from "./page-turn.js";
export { PageTurnElement } from "./element.js";
export { injectStyles, styleText } from "./styles.js";
export { Curl, geometry, shade, deform, foldRange } from "./curl.js";

// Registering on import means `import "page-turn"` is enough to use <page-turn>.
if (typeof customElements !== "undefined" && !customElements.get("page-turn")) {
  customElements.define("page-turn", PageTurnElement);
}
