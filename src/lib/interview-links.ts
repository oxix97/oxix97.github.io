const JAVA = 'interview/java';
const SPRING = 'interview/spring';
const DB = 'interview/db';

/**
 * 학습 글이 본문에서 실제로 답하는 면접 질문 번호. 양쪽 화면의 링크를 모두 여기서 만든다.
 * 이름만 스치는 질문은 넣지 않는다. 글이나 질문이 바뀌면 이 목록만 고친다.
 */
export const INTERVIEW_LINKS: Record<string, Record<string, number[]>> = {
  'study/design-patterns/singleton-basics': { [`${SPRING}/spring-core`]: [15] },
  'study/design-patterns/singleton-implementations': {
    [`${JAVA}/threads-and-concurrency`]: [88, 90],
  },
  'study/design-patterns/factory-and-iterator': { [`${JAVA}/collections`]: [56] },
  'study/design-patterns/dependency-injection-and-strategy': {
    [`${SPRING}/spring-core`]: [4],
    [`${SPRING}/dependency-injection-proxy-aop`]: [21],
  },
  'study/design-patterns/observer-and-proxy': {
    [`${SPRING}/dependency-injection-proxy-aop`]: [25, 28, 29, 30],
  },
  'study/design-patterns/mvc-mvp-mvvm': {
    [`${SPRING}/spring-mvc-http`]: [31, 32, 33, 34, 35, 39],
  },
  'study/network/http-methods-status-and-idempotency': {
    [`${SPRING}/spring-mvc-http`]: [43, 44, 45, 46, 48],
  },
  'study/network/rest-api': { [`${SPRING}/spring-mvc-http`]: [49] },
  'study/database/database-fundamentals': { [`${DB}/database-rdb-basics`]: [5] },
  'study/database/relationships-keys-and-erd': { [`${DB}/database-rdb-basics`]: [6, 7] },
  'study/database/mysql-crud': { [`${DB}/transactions-acid`]: [67] },
  'study/database/enrollment-and-joins': { [`${DB}/sql`]: [20, 27] },
  'study/database/cross-join-and-natural-join': { [`${DB}/sql`]: [21] },
  'study/spring/ioc-container-and-dependency-injection': {
    [`${SPRING}/spring-core`]: [3, 5, 7, 8, 12, 13, 14, 17],
    [`${SPRING}/dependency-injection-proxy-aop`]: [21],
  },
};

/** 질문 묶음 페이지로 이어지는 학습 글과 질문 번호. */
export function studiesFor(interviewId: string) {
  return Object.entries(INTERVIEW_LINKS).flatMap(([studyId, pages]) =>
    pages[interviewId] ? [{ studyId, numbers: pages[interviewId] }] : [],
  );
}

const ENTITIES: Record<string, string> = { '&lt;': '<', '&gt;': '>', '&amp;': '&' };

/** 질문 묶음 원문에서 번호에 해당하는 질문을 읽는다. 질문이 없으면 빌드를 멈춘다. */
export function questionText(body: string, number: number): string {
  const summary = body.match(new RegExp(`<summary>${number}\\. (.+?)</summary>`))?.[1];
  if (!summary) throw new Error(`면접 질문 ${number}번을 찾을 수 없습니다.`);
  return summary.replaceAll('`', '').replace(/&(?:lt|gt|amp);/g, (entity) => ENTITIES[entity]);
}
