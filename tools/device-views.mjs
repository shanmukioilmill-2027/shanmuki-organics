/* Compose device-specific rendering into the original shared engine. */
import { readFileSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
export const views = ['mobile', 'desktop'];
const regions = {
  "app": [
    [
      "cards",
      "  function stars(v, cls) {",
      "  function carousel(root) {"
    ],
    [
      "navigation",
      "  const NAV = [",
      "  /* ----------------------------------------------------------- language --- */"
    ],
    [
      "hero",
      "  function heroSlider() {",
      "  function createMobileSidebarV111("
    ],
    [
      "header-controls",
      "  function createMobileSidebarV111(",
      "  function refreshHeaderAvatar() {"
    ],
    [
      "mobile-controls",
      "  function mountMobileV62Styles() {",
      "  window.App = {"
    ]
  ],
  "pages": [
    [
      "catalog-rendering",
      "  function rails() {",
      "  function cart() {"
    ],
    [
      "loading",
      "  function beginProductCardLoading() {",
      "  /* ========================================================= dispatch ==== */"
    ]
  ]
};
export function composeDeviceEngine(frontend, view, engine) {
  if (!views.includes(view) || !Object.hasOwn(regions, engine)) throw new Error('Unknown device engine');
  let code = readFileSync(join(frontend, 'assets/js', engine + '.js'), 'utf8');
  for (const [name, start, end] of [...regions[engine]].reverse()) {
    const a = code.indexOf(start), b = code.indexOf(end, a + start.length);
    if (a < 0 || b < 0) throw new Error('Shared engine boundary missing: ' + engine + '/' + name);
    const fragment = readFileSync(join(frontend, view + '-view/source', engine + '-' + name + '.inc'), 'utf8');
    code = code.slice(0, a) + fragment + code.slice(b);
  }
  if (engine === 'app') code = code.replaceAll('assets/css/mobile-sidebar-v111.css', view + '-view/css/mobile-sidebar-v111.css').replaceAll('assets/css/mobile-v62.css', view + '-view/css/mobile-v62.css');
  return code;
}
export function buildDeviceViews(frontend, dist) {
  for (const view of views) {
    for (const engine of Object.keys(regions)) {
      writeFileSync(join(dist, view + '-view/js', engine + '.js'), composeDeviceEngine(frontend, view, engine));
    }
    rmSync(join(dist, view + '-view/source'), { recursive: true, force: true });
  }
}
