import { defineRouteMiddleware } from '@astrojs/starlight/route-data';
import { findSeries } from './lib/series';

/** 본문의 이전·다음 줄과 같도록, 연재 글의 이전·다음 카드도 연재 안에서만 움직인다. */
export const onRequest = defineRouteMiddleware((context) => {
  const { id, pagination } = context.locals.starlightRoute;
  const series = findSeries(id);
  if (!series) return;
  for (const direction of ['prev', 'next'] as const) {
    if (!pagination[direction]?.href.startsWith(`/${series.id}/`)) pagination[direction] = undefined;
  }
});
