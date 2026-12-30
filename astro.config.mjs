import starlight from '@astrojs/starlight';
import { defineConfig } from 'astro/config';
import starlightBlog from 'starlight-blog';
import starlightThemeRapide from 'starlight-theme-rapide';

/** 체크리스트의 빈 체크박스는 누를 수 없는 표시다. 이름 없는 조작 요소로 읽히지 않게 숨긴다. */
const hideEmptyCheckboxes = {
  name: 'hide-empty-checkboxes',
  hooks: {
    'astro:config:setup': ({ config }) => {
      config.markdown.processor.options.hastPlugins.push({
        name: 'hide-empty-checkboxes',
        element: {
          filter: ['input'],
          visit(node, ctx) {
            if (node.properties.type === 'checkbox' && !node.properties.checked) {
              ctx.setProperty(node, 'ariaHidden', 'true');
            }
          },
        },
      });
    },
  },
};

export default defineConfig({
  site: 'https://oxix97.github.io',
  output: 'static',
  trailingSlash: 'always',
  redirects: {
    '/study/network/tcp-udp-mtu-mss-pmtud':
      '/study/network/tcp-udp-checksums-crc/',
    '/study/network/http-headers-and-versions':
      '/study/network/http-messages-and-http-1/',
  },
  integrations: [
    hideEmptyCheckboxes,
    starlight({
      title: 'oxix97의 개발 기록',
      description: '문제 해결 과정과 기술적 판단을 기록하는 백엔드 개발자 포트폴리오',
      disable404Route: true,
      locales: {
        root: { label: '한국어', lang: 'ko' },
      },
      plugins: [
        starlightThemeRapide(),
        starlightBlog({
          title: '개발 블로그',
          prefix: 'blog',
          navigation: 'none',
          authors: {
            oxix97: {
              name: 'oxix97',
              title: '백엔드 개발자',
              url: 'https://github.com/oxix97',
            },
          },
          metrics: {
            readingTime: true,
            words: 'rounded',
          },
          postCount: 5,
          recentPostCount: 5,
          rss: true,
          structuredData: true,
        }),
      ],
      customCss: ['./src/styles/custom.css'],
      components: {
        Footer: './src/components/Footer.astro',
        PageTitle: './src/components/PageTitle.astro',
        Search: './src/components/Search.astro',
        Sidebar: './src/components/Sidebar.astro',
        SiteTitle: './src/components/SiteTitle.astro',
      },
      routeMiddleware: './src/starlightRouteData.ts',
      social: [
        { icon: 'github', label: 'GitHub', href: 'https://github.com/oxix97' },
      ],
      sidebar: [
        { label: '홈', link: '/' },
        {
          label: '학습',
          items: [
            { slug: 'study' },
            {
              label: 'CS',
              items: [
                { slug: 'study/cs' },
                {
                  label: '디자인 패턴',
                  collapsed: true,
                  items: [{ autogenerate: { directory: 'study/cs/design-pattern' } }],
                },
                {
                  label: '네트워크',
                  collapsed: true,
                  items: [
                    { slug: 'study/network' },
                    {
                      label: '1. 네트워크 기초',
                      collapsed: true,
                      items: [
                        { slug: 'study/network/network-performance-metrics' },
                        { slug: 'study/network/topology-and-bottlenecks' },
                        { slug: 'study/network/network-classification' },
                      ],
                    },
                    {
                      label: '2. TCP/IP 및 OSI 계층',
                      collapsed: true,
                      items: [
                        { slug: 'study/network/tcp-ip-layers-and-encapsulation' },
                        { slug: 'study/network/tcp-udp-checksums-crc' },
                        { slug: 'study/network/mtu-mss-pmtud-nagle' },
                        { slug: 'study/network/tcp-connection-lifecycle' },
                      ],
                    },
                    {
                      label: '3. IP 주소 체계 및 라우팅',
                      collapsed: true,
                      items: [
                        { slug: 'study/network/routing-and-routing-table' },
                        { slug: 'study/network/ip-mac-arp-rarp' },
                        { slug: 'study/network/ipv4-ipv6-addressing' },
                        { slug: 'study/network/classful-cidr-subnetting-nat' },
                      ],
                    },
                    {
                      label: '4. 네트워크 장치',
                      collapsed: true,
                      items: [{ slug: 'study/network/network-devices-and-ethernet' }],
                    },
                    {
                      label: '5. 유선 및 무선 네트워크',
                      collapsed: true,
                      items: [{ slug: 'study/network/wired-lan-and-wifi' }],
                    },
                    {
                      label: '6. HTTP 및 REST API',
                      collapsed: true,
                      items: [
                        { slug: 'study/network/http-messages-and-http-1' },
                        { slug: 'study/network/http-2-and-http-3' },
                        { slug: 'study/network/http-methods-status-and-idempotency' },
                        { slug: 'study/network/rest-api' },
                      ],
                    },
                    {
                      label: '7. DNS 및 브라우저 동작',
                      collapsed: true,
                      items: [
                        { slug: 'study/network/browser-rendering' },
                        { slug: 'study/network/url-to-screen' },
                      ],
                    },
                    {
                      label: '8. 브라우저 저장소 및 캐싱',
                      collapsed: true,
                      items: [{ slug: 'study/network/browser-storage-and-cookies' }],
                    },
                    {
                      label: '9. 인증 및 인가',
                      collapsed: true,
                      items: [{ slug: 'study/network/session-vs-token-authentication' }],
                    },
                    {
                      label: '10. 네트워크 및 웹 보안',
                      collapsed: true,
                      items: [
                        { slug: 'study/network/https-cryptography-and-certificates' },
                        { slug: 'study/network/https-tls-1-3-handshake' },
                        { slug: 'study/network/browser-security-boundaries' },
                      ],
                    },
                    {
                      label: '11. 대규모 트래픽 대응',
                      collapsed: true,
                      items: [
                        { slug: 'study/network/traffic-overload-and-bottlenecks' },
                        { slug: 'study/network/circuit-breaker-and-failure-isolation' },
                      ],
                    },
                  ],
                },
                {
                  label: '데이터베이스',
                  collapsed: true,
                  items: [
                    { slug: 'study/database' },
                    {
                      label: '1. 데이터베이스의 기본',
                      items: [
                        { slug: 'study/database/database-fundamentals' },
                        { slug: 'study/database/mysql-data-types' },
                        { slug: 'study/database/relationships-keys-and-erd' },
                        { slug: 'study/database/mysql-crud' },
                        { slug: 'study/database/enrollment-and-joins' },
                        { slug: 'study/database/cross-join-and-natural-join' },
                      ],
                    },
                  ],
                },
              ],
            },
            {
              label: 'Spring',
              collapsed: true,
              items: [{ autogenerate: { directory: 'study/spring' } }],
            },
          ],
        },
        {
          label: '면접 질문',
          items: [
            { slug: 'interview' },
            {
              label: 'Java',
              collapsed: true,
              items: [{ autogenerate: { directory: 'interview/java' } }],
            },
            {
              label: 'Spring',
              collapsed: true,
              items: [{ autogenerate: { directory: 'interview/spring' } }],
            },
            {
              label: 'DB',
              collapsed: true,
              items: [{ autogenerate: { directory: 'interview/db' } }],
            },
          ],
        },
        {
          label: '프로젝트',
          collapsed: true,
          items: [{ autogenerate: { directory: 'projects' } }],
        },
        { label: '블로그', link: '/blog/' },
        { label: '소개', link: '/about/' },
      ],
    }),
  ],
});
