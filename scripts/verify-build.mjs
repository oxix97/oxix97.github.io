import { access, readFile, readdir } from 'node:fs/promises';

const distUrl = new URL('../dist/', import.meta.url);

const expectedFiles = [
  'index.html',
  '404.html',
  'about/index.html',
  'interview/index.html',
  'study/design-patterns/index.html',
  'study/design-patterns/introduction/index.html',
  'study/design-patterns/singleton-basics/index.html',
  'study/design-patterns/singleton-implementations/index.html',
  'study/design-patterns/factory-and-iterator/index.html',
  'study/design-patterns/dependency-injection-and-strategy/index.html',
  'study/design-patterns/observer-and-proxy/index.html',
  'study/design-patterns/mvc-mvp-mvvm/index.html',
  'study/design-patterns/flux-and-review/index.html',
  'study/network/index.html',
  'study/network/network-performance-metrics/index.html',
  'study/network/topology-and-bottlenecks/index.html',
  'study/network/network-classification/index.html',
  'study/network/tcp-ip-layers-and-encapsulation/index.html',
  'study/network/tcp-udp-checksums-crc/index.html',
  'study/network/mtu-mss-pmtud-nagle/index.html',
  'study/network/tcp-connection-lifecycle/index.html',
  'study/network/routing-and-routing-table/index.html',
  'study/network/ip-mac-arp-rarp/index.html',
  'study/network/ipv4-ipv6-addressing/index.html',
  'study/network/classful-cidr-subnetting-nat/index.html',
  'study/network/http-messages-and-http-1/index.html',
  'study/network/http-2-and-http-3/index.html',
  'study/network/https-cryptography-and-certificates/index.html',
  'study/network/https-tls-1-3-handshake/index.html',
  'study/network/browser-storage-and-cookies/index.html',
  'study/network/session-vs-token-authentication/index.html',
  'study/network/http-methods-status-and-idempotency/index.html',
  'study/network/rest-api/index.html',
  'study/network/network-devices-and-ethernet/index.html',
  'study/network/wired-lan-and-wifi/index.html',
  'study/network/traffic-overload-and-bottlenecks/index.html',
  'study/network/circuit-breaker-and-failure-isolation/index.html',
  'study/network/browser-security-boundaries/index.html',
  'study/network/browser-rendering/index.html',
  'study/network/url-to-screen/index.html',
  'study/network/tcp-udp-mtu-mss-pmtud/index.html',
  'study/network/http-headers-and-versions/index.html',
  'blog/index.html',
  'blog/recording-technical-decisions/index.html',
  'blog/tags/engineering/index.html',
  'blog/authors/oxix97/index.html',
  'blog/rss.xml',
  'projects/stockwellness/index.html',
  'rss.xml',
  'robots.txt',
  'sitemap-index.xml',
  'pagefind/pagefind-entry.json',
  'resume.pdf',
  'resume/index.html',
];

for (const relativePath of expectedFiles) {
  await access(new URL(relativePath, distUrl));
}

const legacyTcpArticle = await readFile(
  new URL('study/network/tcp-udp-mtu-mss-pmtud/index.html', distUrl),
  'utf8',
);
if (!legacyTcpArticle.includes('/study/network/tcp-udp-checksums-crc/')) {
  throw new Error('legacy TCP/MTU URL does not redirect to the TCP and checksum article');
}

const legacyHttpArticle = await readFile(
  new URL('study/network/http-headers-and-versions/index.html', distUrl),
  'utf8',
);
if (!legacyHttpArticle.includes('/study/network/http-messages-and-http-1/')) {
  throw new Error('legacy HTTP URL does not redirect to the HTTP/1.x article');
}

async function assertMissing(relativePath) {
  try {
    await access(new URL(relativePath, distUrl));
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 'ENOENT') return;
    throw error;
  }
  throw new Error(`unexpected production file exists: ${relativePath}`);
}

await assertMissing('retrospectives/index.html');
await assertMissing('retrospectives/2026-first-half/index.html');
await assertMissing('projects/developer-hub/index.html');
await assertMissing('study/http-cache-control/index.html');
await assertMissing('troubleshooting/index.html');

const home = await readFile(new URL('index.html', distUrl), 'utf8');
for (const requiredText of [
  'lang="ko"',
  'Java·Spring 백엔드 개발자',
  '대표 프로젝트',
  '학습에서 지식을, 면접 질문에서 복습할 질문을, 블로그에서 시간순 기록을',
  '/projects/stockwellness/',
  '/blog/',
  '포트폴리오',
  '/study/',
  '/resume/',
  'href="https://app.notion.com/p/41a935bbdc2b81479eaed91f355c8b1c"',
  'https://github.com/oxix97',
]) {
  if (!home.includes(requiredText)) {
    throw new Error(`dist/index.html is missing required content: ${requiredText}`);
  }
}

const studyHeaderIndex = home.indexOf('href="/study/"');
if (
  studyHeaderIndex === -1 ||
  !home.slice(studyHeaderIndex, studyHeaderIndex + 300).includes('>학습</a>')
) {
  throw new Error('home header 학습 link must point to /study/');
}

const homeHeadingCount = (home.match(/<h1\b/g) ?? []).length;
if (homeHeadingCount !== 1) {
  throw new Error(`home must contain exactly one h1, found ${homeHeadingCount}`);
}

const notFound = await readFile(new URL('404.html', distUrl), 'utf8');
if (!notFound.includes('길을 잃은 것 같습니다')) {
  throw new Error('custom Korean 404 content was not rendered');
}
for (const requiredText of ['<site-search', 'href="/study/"', 'content="noindex"']) {
  if (!notFound.includes(requiredText)) {
    throw new Error(`dist/404.html is missing site navigation: ${requiredText}`);
  }
}

const designPatternHub = await readFile(
  new URL('study/design-patterns/index.html', distUrl),
  'utf8',
);
const designPatternMain = designPatternHub.match(
  /<main\b[^>]*>([\s\S]*?)<\/main>/,
);
if (!designPatternMain) {
  throw new Error('design pattern hub is missing its <main>...</main> content');
}

const expectedDesignPatternLinks = [
  { href: './introduction/', title: '디자인 패턴이란 무엇인가' },
  { href: './singleton-basics/', title: '싱글톤 패턴의 원리와 장단점' },
  { href: './singleton-implementations/', title: '싱글톤 구현 방식 비교' },
  { href: './factory-and-iterator/', title: '팩토리 패턴과 이터레이터 패턴' },
  {
    href: './dependency-injection-and-strategy/',
    title: 'DI·DIP와 전략 패턴',
  },
  { href: './observer-and-proxy/', title: '옵저버 패턴과 프록시 패턴' },
  { href: './mvc-mvp-mvvm/', title: 'MVC·MVP·MVVM과 Spring MVC' },
  { href: './flux-and-review/', title: 'Flux 패턴과 디자인 패턴 총정리' },
];
const designPatternLinks = [
  ...designPatternMain[1].matchAll(
    /<a\b[^>]*\bhref="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g,
  ),
]
  .map(([, href, title]) => ({ href, title }))
  .filter(({ href }) => href.startsWith('./'));

if (
  JSON.stringify(designPatternLinks) !==
  JSON.stringify(expectedDesignPatternLinks)
) {
  throw new Error(
    `design pattern hub <main> links do not match the expected order: ${JSON.stringify(designPatternLinks)}`,
  );
}

const networkHub = await readFile(
  new URL('study/network/index.html', distUrl),
  'utf8',
);
const networkMain = networkHub.match(/<main\b[^>]*>([\s\S]*?)<\/main>/);
if (!networkMain) {
  throw new Error('network hub is missing its <main>...</main> content');
}

const expectedNetworkGroups = [
  '1. 네트워크 기초',
  '2. TCP/IP 및 OSI 계층',
  '3. IP 주소 체계 및 라우팅',
  '4. 네트워크 장치',
  '5. 유선 및 무선 네트워크',
  '6. HTTP 및 REST API',
  '7. DNS 및 브라우저 동작',
  '8. 브라우저 저장소 및 캐싱',
  '9. 인증 및 인가',
  '10. 네트워크 및 웹 보안',
  '11. 대규모 트래픽 대응',
];

const expectedNetworkLinks = [
  {
    href: './network-performance-metrics/',
    title: '1.1 네트워크와 성능 지표 — 트래픽·처리량·대역폭·RTT',
  },
  {
    href: './topology-and-bottlenecks/',
    title: '1.2 네트워크 토폴로지와 병목',
  },
  {
    href: './network-classification/',
    title: '1.3 네트워크 분류 — 유니캐스트부터 WAN까지',
  },
  {
    href: './tcp-ip-layers-and-encapsulation/',
    title: '2.1 TCP/IP 4계층과 캡슐화 — PDU와 OSI 7계층',
  },
  {
    href: './tcp-udp-checksums-crc/',
    title: '2.2 TCP와 UDP — 신뢰성·체크섬·CRC',
  },
  {
    href: './mtu-mss-pmtud-nagle/',
    title: '2.3 MTU·MSS·PMTUD와 네이글 알고리즘',
  },
  {
    href: './tcp-connection-lifecycle/',
    title: '2.4 TCP 연결 생명주기 — 3-way에서 TIME_WAIT까지',
  },
  {
    href: './routing-and-routing-table/',
    title: '3.1 라우팅과 라우팅 테이블 — 최장 프리픽스 일치',
  },
  {
    href: './ip-mac-arp-rarp/',
    title: '3.2 IP·MAC 주소와 ARP·RARP',
  },
  {
    href: './ipv4-ipv6-addressing/',
    title: '3.3 IPv4와 IPv6 주소 표현 — 이진수부터 헤더 차이까지',
  },
  {
    href: './classful-cidr-subnetting-nat/',
    title: '3.4 클래스풀·CIDR·서브네팅과 NAT',
  },
  {
    href: './network-devices-and-ethernet/',
    title: '4.1 계층별 네트워크 장치와 이더넷 — 스위치·라우터·로드밸런서',
  },
  {
    href: './wired-lan-and-wifi/',
    title: '5.1 유선 LAN과 Wi-Fi — 케이블·CSMA/CD·CSMA/CA·주파수',
  },
  {
    href: './http-messages-and-http-1/',
    title: '6.1 HTTP 메시지와 HTTP/1.x — 헤더·지속 연결·HOL',
  },
  {
    href: './http-2-and-http-3/',
    title: '6.2 HTTP/2와 HTTP/3 — 멀티플렉싱과 HOL의 변화',
  },
  {
    href: './http-methods-status-and-idempotency/',
    title: '6.3 HTTP 메서드·상태 코드와 멱등성',
  },
  {
    href: './rest-api/',
    title: '6.4 REST API — 리소스·표현·아키텍처 제약',
  },
  {
    href: './browser-rendering/',
    title: '7.1 브라우저 렌더링 — HTML에서 화면까지',
  },
  {
    href: './url-to-screen/',
    title: '7.2 주소 입력부터 화면까지 — DNS 조회·연결·렌더링',
  },
  {
    href: './browser-storage-and-cookies/',
    title: '8.1 브라우저 저장소와 캐시 — 로컬스토리지·세션스토리지·쿠키',
  },
  {
    href: './session-vs-token-authentication/',
    title: '9.1 세션 인증과 토큰 인증 — Access·Refresh Token 비교',
  },
  {
    href: './https-cryptography-and-certificates/',
    title: '10.1 HTTPS 암호화와 인증서 — 기밀성·키 합의·서버 인증',
  },
  {
    href: './https-tls-1-3-handshake/',
    title: '10.2 TLS 1.3 핸드셰이크 — 키 파생과 0-RTT',
  },
  {
    href: './browser-security-boundaries/',
    title: '10.3 브라우저 보안 경계 — CORS·XSS·CSRF',
  },
  {
    href: './traffic-overload-and-bottlenecks/',
    title: '11.1 서버 과부하 진단과 완화 — 모니터링·캐시·블랙스완 대비',
  },
  {
    href: './circuit-breaker-and-failure-isolation/',
    title: '11.2 서킷 브레이커와 장애 격리 — 연쇄 장애와 Resilience4j',
  },
];
const stripHtml = (value) => value.replace(/<[^>]+>/g, '').trim();

const networkGroupHeadings = [
  ...networkMain[1].matchAll(/<h3\b[^>]*>([\s\S]*?)<\/h3>/g),
].map(([, heading]) => stripHtml(heading));

if (
  JSON.stringify(networkGroupHeadings) !== JSON.stringify(expectedNetworkGroups)
) {
  throw new Error(
    `network hub <main> group headings do not match the expected 11 groups: ${JSON.stringify(networkGroupHeadings)}`,
  );
}

const networkLinks = [
  ...networkMain[1].matchAll(
    /<a\b[^>]*\bhref="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g,
  ),
]
  .map(([, href, title]) => ({ href, title }))
  .filter(({ href }) => href.startsWith('./'));

if (JSON.stringify(networkLinks) !== JSON.stringify(expectedNetworkLinks)) {
  throw new Error(
    `network hub <main> links do not match the expected order: ${JSON.stringify(networkLinks)}`,
  );
}

const expectedSidebarNetworkLinks = expectedNetworkLinks.map(
  ({ href, title }) => ({
    href: `/study/network/${href.slice(2)}`,
    title,
  }),
);

for (const pagePath of [
  'study/network/index.html',
  'study/network/url-to-screen/index.html',
]) {
  const html = await readFile(new URL(pagePath, distUrl), 'utf8');
  const sidebarMatch = html.match(
    /<div id="starlight__sidebar"[\s\S]*?<\/nav>/,
  );
  if (!sidebarMatch) {
    throw new Error(`${pagePath} is missing its Starlight sidebar markup`);
  }
  const sidebarHtml = sidebarMatch[0];
  const networkMarker = sidebarHtml.indexOf('href="/study/network/"');
  if (networkMarker === -1) {
    throw new Error(`${pagePath} sidebar is missing /study/network/ hub link`);
  }
  const databaseMarker = sidebarHtml.indexOf('>데이터베이스<', networkMarker);
  const springMarker = sidebarHtml.indexOf('>Spring<', databaseMarker);
  if (databaseMarker === -1 || springMarker === -1) {
    throw new Error(`${pagePath} sidebar must list 네트워크, 데이터베이스, then Spring`);
  }
  const databaseSidebar = sidebarHtml.slice(databaseMarker, springMarker);
  for (const href of [
    '/study/database/',
    '/study/database/database-fundamentals/',
    '/study/database/mysql-data-types/',
    '/study/database/relationships-keys-and-erd/',
    '/study/database/mysql-crud/',
    '/study/database/enrollment-and-joins/',
    '/study/database/cross-join-and-natural-join/',
  ]) {
    if (!databaseSidebar.includes(`href="${href}"`)) {
      throw new Error(`${pagePath} database sidebar is missing ${href}`);
    }
  }
  const networkSidebar = sidebarHtml.slice(networkMarker, databaseMarker);

  const sidebarGroups = [
    ...networkSidebar.matchAll(/<summary\b[^>]*>([\s\S]*?)<\/summary>/g),
  ].map(([, summary]) => stripHtml(summary));

  if (JSON.stringify(sidebarGroups) !== JSON.stringify(expectedNetworkGroups)) {
    throw new Error(
      `${pagePath} sidebar topic groups do not match expected 11 groups: ${JSON.stringify(sidebarGroups)}`,
    );
  }

  const sidebarArticleLinks = [
    ...networkSidebar.matchAll(
      /<a\b[^>]*\bhref="(\/study\/network\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/g,
    ),
  ].map(([, href, title]) => ({ href, title: stripHtml(title) }));

  if (
    JSON.stringify(sidebarArticleLinks) !==
    JSON.stringify(expectedSidebarNetworkLinks)
  ) {
    throw new Error(
      `${pagePath} sidebar network article links do not match expected 26 articles: ${JSON.stringify(sidebarArticleLinks)}`,
    );
  }
}

const checklistArticle = await readFile(
  new URL('study/network/rest-api/index.html', distUrl),
  'utf8',
);
const emptyCheckboxes = [...checklistArticle.matchAll(/<input\b[^>]*type="checkbox"[^>]*>/g)]
  .map(([input]) => input)
  .filter((input) => !/\schecked\b/.test(input));
if (
  emptyCheckboxes.length === 0 ||
  emptyCheckboxes.some((input) => !input.includes('aria-hidden="true"'))
) {
  throw new Error('empty checklist checkboxes must be hidden from assistive technology');
}

const article = await readFile(
  new URL('projects/stockwellness/index.html', distUrl),
  'utf8',
);
const blogPost = await readFile(
  new URL('blog/recording-technical-decisions/index.html', distUrl),
  'utf8',
);
for (const requiredText of ['oxix97', 'engineering', 'BlogPosting']) {
  if (!blogPost.includes(requiredText)) {
    throw new Error(`blog post is missing Blog output: ${requiredText}`);
  }
}

const blogIndex = await readFile(new URL('blog/index.html', distUrl), 'utf8');
const blogTag = await readFile(
  new URL('blog/tags/engineering/index.html', distUrl),
  'utf8',
);
const blogAuthor = await readFile(
  new URL('blog/authors/oxix97/index.html', distUrl),
  'utf8',
);
const blogArtifacts = [blogPost, blogIndex, blogTag, blogAuthor];

if (blogArtifacts.some((artifact) => artifact.includes('starlightBlog.'))) {
  throw new Error('Blog output contains unresolved starlight-blog translation keys');
}

for (const requiredText of [
  '2026년 8월 5일',
  '읽는 데',
  '모든 글',
  '최근 글',
  '태그',
  'RSS',
]) {
  if (!blogArtifacts.some((artifact) => artifact.includes(requiredText))) {
    throw new Error(`blog output is missing Korean UI text: ${requiredText}`);
  }
}
const astroDir = new URL('_astro/', distUrl);
const cssFiles = (await readdir(astroDir)).filter((file) => file.endsWith('.css'));
const cssBundle = (
  await Promise.all(cssFiles.map((file) => readFile(new URL(file, astroDir), 'utf8')))
).join('\n');

if (!cssBundle.includes('--sl-rapide-ui-border-color')) {
  throw new Error('production CSS is missing the Rapide theme variables');
}

for (const forbiddenText of ['<graph-component', 'slsg-backlinks-panel']) {
  if (article.includes(forbiddenText)) {
    throw new Error(`project detail still contains Obsidian UI: ${forbiddenText}`);
  }
}

for (const requiredText of ['목차']) {
  if (!article.includes(requiredText)) {
    throw new Error(`project detail is missing reading UI: ${requiredText}`);
  }
}

console.log(
  `Verified ${expectedFiles.length} production files, home content, search, Rapide, and TOC.`,
);
