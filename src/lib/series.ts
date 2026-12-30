import type { StarlightRouteData } from '@astrojs/starlight/route-data';

type SidebarEntry = StarlightRouteData['sidebar'][number];

/** 연재 목록 페이지와 화면에 보이는 연재 이름. */
const SERIES = [
  { id: 'study/design-patterns', name: '디자인 패턴' },
  { id: 'study/network', name: '네트워크' },
  { id: 'study/database', name: '데이터베이스' },
  { id: 'study/spring', name: 'Spring' },
] as const;

/** 연재가 아닌 영역. 검색 결과에 영역 이름을 붙일 때 쓴다. */
const AREAS = [
  { id: 'interview/java', name: '면접 질문 · Java' },
  { id: 'interview/spring', name: '면접 질문 · Spring' },
  { id: 'interview/db', name: '면접 질문 · DB' },
  { id: 'interview', name: '면접 질문' },
  { id: 'study', name: '학습' },
  { id: 'projects', name: '프로젝트' },
  { id: 'blog', name: '블로그' },
] as const;

const contains = (parent: string, id: string) => id === parent || id.startsWith(`${parent}/`);

export function findSeries(id: string) {
  return SERIES.find((series) => contains(series.id, id));
}

export function areaLabel(id: string): string | undefined {
  const series = findSeries(id);
  if (series) return `학습 · ${series.name}`;
  return AREAS.find((area) => contains(area.id, id))?.name;
}

function flattenLinks(entries: readonly SidebarEntry[]): string[] {
  return entries.flatMap((entry) =>
    entry.type === 'link' ? [entry.href] : flattenLinks(entry.entries),
  );
}

/** 사이드바 순서를 기준으로 현재 글이 연재의 몇 번째인지 계산한다. */
export function seriesPosition(sidebar: readonly SidebarEntry[], id: string) {
  const series = findSeries(id);
  if (!series) return undefined;
  const hub = `/${series.id}/`;
  const articles = flattenLinks(sidebar).filter((href) => href.startsWith(hub) && href !== hub);
  const index = articles.indexOf(`/${id}/`);
  if (index === -1 || articles.length < 2) return undefined;
  return { name: series.name, hub, order: index + 1, total: articles.length };
}
