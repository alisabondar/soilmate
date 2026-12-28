/**
 * The custom properties set in a stylesheet outside any @media, each with its var() references filled in.
 * With a theme, its own values replace Day's first.
 */
export function readTokens(css: string, theme?: "night"): Record<string, string> {
  const declared: Record<string, string> = {};
  const rules = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const everyday = rules.replace(/@media[^{]*\{(?:[^{}]*\{[^{}]*\})*\s*\}/g, "");
  const themed = theme ? rules.match(new RegExp(`\\[data-theme="${theme}"\\]\\s*\\{([^{}]*)\\}`))?.[1] ?? "" : "";
  for (const [, name, value] of `${everyday};${themed}`.matchAll(/(--[\w-]+)\s*:\s*([^;}]+)/g)) {
    declared[name] = value.trim();
  }
  const resolve = (value: string): string =>
    value.replace(/var\((--[\w-]+)\)/g, (_, name: string) => {
      if (!(name in declared)) throw new Error(`${name} is used but never set`);
      return resolve(declared[name]);
    });
  return Object.fromEntries(Object.entries(declared).map(([name, value]) => [name, resolve(value)]));
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG 2 contrast between two #rrggbb colors, from 1 to 21. */
export function contrastRatio(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}
