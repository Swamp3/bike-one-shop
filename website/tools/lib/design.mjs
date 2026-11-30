// Pure helpers of the `design` check (tools/checks/design.mjs): which CSS a source file holds, and what in it breaks the design system's
// rules: a colour literal, a raw font size, a var() that no token defines, a custom property defined outside the tokens.
const NAMED = new Set(`aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen`.split(/\s+/));
const COLOUR_PROP = /color|background|border|outline|fill|stroke|shadow|decoration|column-rule|mask|filter/;
const FN = /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(/i;
// #rgb, #rgba, #rrggbb, #rrggbbaa that stands alone: not a fragment link such as #add-to-cart, not the tail of a URL
const HEX = /(?<![\w&/-])#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![\w-])/i;

const stripComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, ' ');

/** The CSS inside a source file: the whole file of a .css, the <style> bodies and style="" attributes of an .astro, nothing for other kinds. */
export function cssParts(file, text) {
  if (file.endsWith('.css')) return [text];
  if (!file.endsWith('.astro')) return [];
  return [...text.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1] ?? '').concat([...text.matchAll(/\bstyle="([^"]*)"/g)].map((m) => m[1] ?? ''));
}

/** [{ prop, value }] of every declaration (nested rules and at-rules are walked through; selectors are not declarations). */
export function declarations(css) {
  const out = [];
  const push = (seg) => { const m = /^\s*(-{0,2}[a-z][a-z0-9-]*)\s*:\s*([\s\S]+?)\s*$/i.exec(seg); if (m) out.push({ prop: (m[1] ?? '').toLowerCase(), value: m[2] ?? '' }); };
  let seg = '';
  for (const ch of stripComments(css)) {
    if (ch === '{') seg = '';
    else if (ch === ';' || ch === '}') { push(seg); seg = ''; } else seg += ch;
  }
  push(seg);
  return out;
}

/** Problems of one source file; `tokens` is the Set of custom properties tokens.css defines; `defines` lets the file set custom properties (the interim file only). */
export function fileProblems(rel, text, tokens, { defines = false } = {}) {
  const problems = [];
  const at = (msg) => problems.push(`${rel}: ${msg}`);
  const noComments = rel.endsWith('.css') ? stripComments(text) : text;
  const hex = HEX.exec(noComments)?.[0], fn = FN.exec(noComments)?.[0];
  if (hex) at(`colour literal ${hex}: use a colour token (var(--...))`);
  if (fn) at(`colour function ${fn}...): use a colour token (var(--...))`);
  for (const css of cssParts(rel, text)) {
    for (const { prop, value } of declarations(css)) {
      if (COLOUR_PROP.test(prop) && !prop.startsWith('--')) {
        const words = value.replace(/(["']).*?\1|var\([^)]*\)|url\([^)]*\)/g, ' ').toLowerCase().match(/[a-z]+/g) ?? [];
        const named = words.find((w) => NAMED.has(w));
        if (named) at(`named colour "${named}" in ${prop}: use a colour token`);
      }
      if (prop === 'font-size' && !/^(var\(--text-[\w-]+\)|inherit|initial|unset)$/.test(value)) at(`font-size: ${value}: use a --text-* token`);
      if (prop === 'font' && !/^inherit$|var\(--text-[\w-]+\)/.test(value)) at(`font: ${value}: the size must be a --text-* token`);
      if (prop.startsWith('--') && !defines) at(`custom property ${prop} defined here: tokens belong in design-system/tokens/tokens.json`);
    }
  }
  for (const m of noComments.matchAll(/var\(\s*(--[\w-]+)/g)) if (!tokens.has(m[1] ?? '')) at(`var(${m[1]}) is no token of tokens.css`);
  return [...new Set(problems)];
}

/** The one marked file that may set custom properties: today's Roboto stacks until Stage 1c (d96). Its problems, or [] when it is exactly that. */
export const INTERIM = { file: 'src/styles/interim-fonts.css', marker: 'interim until Stage 1c (d96)', allowed: ['--font-display', '--font-body'] };
export function interimProblems(text) {
  const problems = [];
  if (!text.includes(INTERIM.marker)) problems.push(`${INTERIM.file}: the marker comment "${INTERIM.marker}" is missing`);
  const names = declarations(text).filter((d) => d.prop.startsWith('--')).map((d) => d.prop);
  for (const n of names) if (!INTERIM.allowed.includes(n)) problems.push(`${INTERIM.file}: may only set ${INTERIM.allowed.join(' and ')}, not ${n}`);
  for (const n of INTERIM.allowed) if (!names.includes(n)) problems.push(`${INTERIM.file}: does not set ${n} (delete the file and its import when Stage 1c lands)`);
  return problems;
}

/** Custom property names defined by tokens.css: Set('--bg', ...). */
export const definedTokens = (css) => new Set([...stripComments(css).matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1] ?? ''));
