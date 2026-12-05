import { describe, expect, it } from 'vitest';
import { contrastRatio, paletteToCssVars, palettes, type ThemeName } from '../tokens';

const themes: ThemeName[] = ['light', 'dark'];

describe('palettes', () => {
  it('light and dark define the same tokens', () => {
    expect(Object.keys(paletteToCssVars(palettes.dark)).sort()).toEqual(
      Object.keys(paletteToCssVars(palettes.light)).sort(),
    );
  });

  it('flattens nested names to kebab-case CSS variables', () => {
    const vars = paletteToCssVars(palettes.light);
    expect(vars['--c-rose-text-deep']).toBe('#6E1E3A');
    expect(vars['--c-surface-translucent']).toBe('rgba(255,255,255,0.88)');
  });

  // Text pairs used by the design: body text, secondary text, and text on tinted fills.
  it.each(themes)('%s theme keeps AA contrast for text', (name) => {
    const p = palettes[name];
    const pairs: [string, string, number][] = [
      [p.ink, p.bg, 4.5],
      [p.ink, p.surface, 4.5],
      [p.muted, p.surface, 4.5],
      [p.rose.text, p.rose.soft, 4.5],
      [p.rose.text, p.surface, 4.5],
      [p.mint.text, p.mint.soft, 4.5],
      [p.lavender.text, p.lavender.soft, 4.5],
      [p.peach.text, p.peach.soft, 4.5],
      [p.danger.text, p.danger.soft, 4.5],
      [p.mint.textDeep, p.mint.strong, 4.5],
    ];
    for (const [fg, bg, min] of pairs)
      expect(contrastRatio(fg, bg), `${fg} on ${bg}`).toBeGreaterThanOrEqual(min);
  });
});
