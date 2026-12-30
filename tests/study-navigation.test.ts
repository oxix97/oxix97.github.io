import { readdir, readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import { INTERVIEW_LINKS, questionText, studiesFor } from '../src/lib/interview-links';
import { areaLabel, seriesPosition } from '../src/lib/series';

const docsRoot = new URL('../src/content/docs/', import.meta.url);

/** slug를 키로 삼아 문서 원문을 모은다. */
async function readDocsBySlug(directory: string) {
  const files = (await readdir(new URL(directory, docsRoot), { recursive: true })).filter((file) =>
    /\.mdx?$/.test(file),
  );
  const entries = await Promise.all(
    files.map(async (file) => {
      const body = await readFile(new URL(`${directory}${file}`, docsRoot), 'utf8');
      return [body.match(/^slug: (.+)$/m)?.[1], body] as const;
    }),
  );
  return new Map(entries);
}

const link = (href: string) => ({ type: 'link', href }) as never;
const group = (...entries: never[]) => ({ type: 'group', entries }) as never;

describe('series position', () => {
  const sidebar = [
    link('/study/'),
    group(
      link('/study/network/'),
      group(link('/study/network/a/')),
      group(link('/study/network/b/'), link('/study/network/c/')),
    ),
    group(link('/study/spring/'), link('/study/spring/only/')),
  ];

  it('counts articles across topic groups without counting the hub', () => {
    expect(seriesPosition(sidebar, 'study/network/b')).toEqual({
      name: '네트워크',
      hub: '/study/network/',
      order: 2,
      total: 3,
    });
  });

  it('stays silent on hubs, single-article series, and pages outside a series', () => {
    for (const id of ['study/network', 'study/spring/only', 'study', 'interview/db/sql']) {
      expect(seriesPosition(sidebar, id), id).toBeUndefined();
    }
  });

  it('names the area of every kind of page', () => {
    expect(areaLabel('study/network/rest-api')).toBe('학습 · 네트워크');
    expect(areaLabel('study/cs')).toBe('학습');
    expect(areaLabel('interview/db/sql')).toBe('면접 질문 · DB');
    expect(areaLabel('about')).toBeUndefined();
  });
});

describe('study and interview links', () => {
  it('points only at existing articles and existing questions', async () => {
    const studies = await readDocsBySlug('study/');
    const interviews = await readDocsBySlug('interview/');

    for (const [studyId, pages] of Object.entries(INTERVIEW_LINKS)) {
      expect(studies.has(studyId), studyId).toBe(true);
      for (const [interviewId, numbers] of Object.entries(pages)) {
        const body = interviews.get(interviewId);
        expect(body, interviewId).toBeDefined();
        for (const number of numbers) {
          expect(questionText(body!, number), `${interviewId} ${number}`).not.toBe('');
        }
      }
    }
  });

  it('reads the same mapping from the interview side', () => {
    expect(studiesFor('interview/db/sql')).toEqual([
      { studyId: 'study/database/enrollment-and-joins', numbers: [20, 27] },
      { studyId: 'study/database/cross-join-and-natural-join', numbers: [21] },
    ]);
    expect(studiesFor('interview/java/exceptions')).toEqual([]);
  });

  it('turns summary markup into plain text and rejects missing questions', () => {
    const body = '<summary>3. `A`와 List&lt;T&gt;의 차이는?</summary>';
    expect(questionText(body, 3)).toBe('A와 List<T>의 차이는?');
    expect(() => questionText(body, 4)).toThrow('4번');
  });
});
