/**
 * 학습 그림(SVG)에 어두운 테마 색을 넣는다. 그림을 새로 만들거나 색을 바꾼 뒤 실행한다.
 *
 *   node scripts/diagram-dark-theme.mjs
 *
 * <img>로 넣은 SVG의 prefers-color-scheme은 페이지의 color-scheme을 따르므로 테마 버튼과 함께 바뀐다.
 */
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const imagesUrl = new URL('../public/images/study/', import.meta.url);

/** 밝은 색마다 어두운 테마에서 같은 역할을 하는 색. */
const DARK = {
  // 바탕과 면
  '#f8fafc': '#1a1c20',
  '#ffffff': '#24272d',
  '#f1f5f9': '#2a2e35',
  '#e2e8f0': '#343941',
  // 글자와 선
  '#0f172a': '#e8eaee',
  '#172b4d': '#e8eaee',
  '#334155': '#c5cad3',
  '#475569': '#aab1bd',
  '#64748b': '#8d95a3',
  '#94a3b8': '#6f7785',
  '#aab7c8': '#5d6572',
  '#cbd5e1': '#4a505b',
  // 파랑
  '#1d4ed8': '#8fb5ff',
  '#2563eb': '#8fb5ff',
  '#1e40af': '#a9c6ff',
  '#eff6ff': '#1c273b',
  '#eaf2ff': '#1c273b',
  '#89aee5': '#4f77b8',
  '#93c5fd': '#4f77b8',
  // 보라
  '#6d28d9': '#c3a8ff',
  '#f5f3ff': '#282140',
  '#ede9fe': '#2f2749',
  '#c4b5fd': '#7a64ba',
  // 초록
  '#047857': '#63cfa5',
  '#15803d': '#63cfa5',
  '#166534': '#86d9a3',
  '#ecfdf5': '#18302a',
  '#e5f4ef': '#18302a',
  '#dcfce7': '#1a3324',
  '#6dab97': '#418570',
  '#a7f3d0': '#418570',
  // 주황
  '#b45309': '#f2b168',
  '#92400e': '#f0bd86',
  '#fff1e1': '#33271a',
  '#fff7ed': '#33271a',
  '#fef3c7': '#372d15',
  '#d4a268': '#9a7139',
  // 빨강
  '#b91c1c': '#ff9b94',
  '#991b1b': '#ffb0aa',
  '#fee2e2': '#42211f',
  '#fff1f2': '#371e1f',
  '#fef2f2': '#371e1f',
  '#fecaca': '#8a4a47',
};

/** 진한 색 면이 밝아지므로 그 위의 흰 글자는 어두운 글자가 된다. */
const DARK_WHITE_TEXT = '#15171a';

const darkBlock = /\n?<style data-theme="dark">[\s\S]*?<\/style>/;
const paint = /\b(fill|stroke):\s*(#[0-9a-f]{3,6})\b/gi;

function darkColor(color, isText) {
  const hex = color.toLowerCase().replace(/^#(.)(.)(.)$/, '#$1$1$2$2$3$3');
  if (hex === '#ffffff' && isText) return DARK_WHITE_TEXT;
  if (!DARK[hex]) throw new Error(`어두운 테마 색이 정해지지 않았습니다: ${color}`);
  return DARK[hex];
}

export function withDarkTheme(source) {
  const svg = source.replace(darkBlock, '');
  const css = [...svg.matchAll(/<style>([\s\S]*?)<\/style>/g)].map(([, rules]) => rules).join('');
  const markup = svg.replace(/<style>[\s\S]*?<\/style>/g, '');
  const textClasses = new Set(
    [...markup.matchAll(/<text\b[^>]*\bclass="([^"]+)"/g)].flatMap(([, names]) => names.split(' ')),
  );
  const rules = new Set();

  // 속성으로 칠한 색은 원래도 모든 CSS보다 우선순위가 낮다. :where()로 그 순서를 지킨다.
  for (const [, tag, attributes] of markup.matchAll(/<(\w+)\b([^>]*)>/g)) {
    for (const [, property, color] of attributes.matchAll(/\b(fill|stroke)="(#[0-9a-f]{3,6})"/gi)) {
      const isText = tag === 'text' || tag === 'tspan';
      const element = isText ? tag : ':not(text,tspan)';
      rules.add(`:where(${element}[${property}="${color}"]){${property}:${darkColor(color, isText)}}`);
    }
  }
  for (const [, selector, declarations] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const isText = selector.trim() === 'text' || textClasses.has(selector.trim().slice(1));
    const colors = [...declarations.matchAll(paint)].map(
      ([, property, color]) => `${property}:${darkColor(color, isText)}`,
    );
    if (colors.length > 0) rules.add(`${selector.trim()}{${colors.join(';')}}`);
  }

  const block = `<style data-theme="dark">@media (prefers-color-scheme:dark){${[...rules].join('')}}</style>`;
  return svg.replace(/\n?<\/svg>\s*$/, `\n${block}\n</svg>\n`);
}

export async function listDiagrams() {
  const files = await readdir(imagesUrl, { recursive: true });
  return files.filter((file) => file.endsWith('.svg')).map((file) => new URL(file, imagesUrl));
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  for (const url of await listDiagrams()) {
    const source = await readFile(url, 'utf8');
    const updated = withDarkTheme(source);
    if (updated !== source) await writeFile(url, updated);
  }
}
