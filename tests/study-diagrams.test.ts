import { readdir, readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';

const docsRoot = new URL('../src/content/docs/', import.meta.url);
const publicRoot = new URL('../public/', import.meta.url);

describe('study diagrams', () => {
  it('reserves space for every image with the size of its SVG', async () => {
    const files = (await readdir(docsRoot, { recursive: true })).filter((file) =>
      /\.mdx?$/.test(file),
    );
    let imageCount = 0;

    for (const file of files) {
      const markdown = await readFile(new URL(file, docsRoot), 'utf8');
      for (const [image] of markdown.matchAll(/<img\b[^>]*>/g)) {
        const src = image.match(/src="\/([^"]+)"/)?.[1] ?? '';
        const svg = await readFile(new URL(src, publicRoot), 'utf8');
        const [, viewWidth, viewHeight] = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/) ?? [];
        const width = Number(image.match(/\bwidth="(\d+)"/)?.[1]);
        const height = Number(image.match(/\bheight="(\d+)"/)?.[1]);

        expect(width / height, `${file}: ${src}`).toBeCloseTo(
          Number(viewWidth) / Number(viewHeight),
        );
        imageCount += 1;
      }
    }

    expect(imageCount).toBeGreaterThan(0);
  });
});
