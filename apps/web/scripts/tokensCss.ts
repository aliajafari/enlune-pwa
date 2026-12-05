import { paletteToCssVars, palettes, type Palette } from '@enlune/core/tokens';

const block = (selector: string, palette: Palette) =>
  `${selector}{${Object.entries(paletteToCssVars(palette))
    .map(([k, v]) => `${k}:${v}`)
    .join(';')}}`;

/**
 * CSS for both themes from the shared tokens. `data-theme` on <html> is set by public/theme-init.js
 * before first paint: "light" | "dark", or absent to follow the system setting.
 */
export function tokensCss(): string {
  return [
    block(':root', palettes.light),
    `:root{color-scheme:light}`,
    `@media (prefers-color-scheme: dark){${block(':root:not([data-theme="light"])', palettes.dark)}:root:not([data-theme="light"]){color-scheme:dark}}`,
    block(':root[data-theme="dark"]', palettes.dark),
    `:root[data-theme="dark"]{color-scheme:dark}`,
  ].join('\n');
}
