---
title: "9.1 세션 인증과 토큰 인증 — Access·Refresh Token 비교"
description: 세션 기반 인증과 토큰 기반 인증의 상태 저장 위치, 요청 흐름, 로그아웃과 탈취 대응 방식을 비교합니다.
slug: study/network/session-vs-token-authentication
contentType: study
publishedAt: 2026-08-25
tags: [Network, Authentication, Session, JWT]
series: CS 지식의 정석 - 네트워크
topic: Network
difficulty: intermediate
sidebar:
  order: 21
---

세션 기반 인증과 토큰 기반 인증은 클라이언트가 보내는 값과 서버가 확인하는 상태의 위치가 다르다. 로그인 뒤의 같은 요청을 두 방식으로 처리하면 이 차이가 드러난다.

같은 `/me` 요청을 두 방식으로 보낸다고 생각해 보자. 세션 방식에서는 브라우저가 세션 ID를 보내고 서버가 저장소를 찾는다. 자체 검증형 토큰 방식에서는 클라이언트가 Access Token을 보내고 서버가 서명과 조건을 검증한다. 뒤의 JWT와 Refresh Token은 이 기본 차이를 이해한 다음 읽는다.

## 핵심 요약

- 세션 기반 인증은 서버가 사용자 상태를 보관하고, 클라이언트는 그 상태를 찾을 세션 ID를 보낸다.
- 토큰 기반 인증은 클라이언트가 Access Token을 보내고, 서버는 토큰의 유효성과 권한을 확인한다. Access Token이 항상 JWT인 것은 아니다.
- 서명된 JWT의 페이로드는 암호문이 아니다. 서명은 변조 여부를 검증하지만 내용을 숨기지 않는다.
- 짧은 수명의 Access Token은 탈취 피해 시간을 줄인다. Refresh Token은 편의를 위한 자격 증명이므로 더 엄격하게 보호해야 한다.
- 토큰을 검증할 때 세션 저장소를 조회하지 않을 수는 있다. 하지만 폐기 목록이나 Refresh Token 회전을 운영하면 서버 상태가 다시 필요하다.

## HTTP가 요청 사이의 로그인 상태를 기억하지 않는 이유

HTTP 요청은 각각 독립적으로 처리된다. 로그인에 성공해도 다음 요청이 같은 사용자의 것인지는 HTTP 메시지만으로 알 수 없다. 그래서 요청을 연결할 식별 수단이 필요하다.

세션 방식은 서버가 로그인 상태를 저장하고 세션 ID로 찾는다. 토큰 방식은 요청에 함께 온 토큰을 검증해 사용자와 권한을 판단한다. 둘 다 매 요청에 자격 증명을 보내지만, 그 값이 가리키는 상태의 위치가 다르다.

인증과 인가도 구분해야 한다. 로그인은 사용자가 누구인지 확인하는 인증이다. 인증 뒤 특정 자원에 접근할 수 있는지 판단하는 과정은 인가다. 세션이나 Access Token은 이미 인증된 주체를 후속 요청에서 식별하고 인가 판단에 연결하는 수단이다.

**세션과 토큰의 차이는 브라우저에 무엇을 저장하느냐보다 서버가 요청을 검증할 때 무엇을 조회하느냐에서 드러난다.**

## 세션 기반 인증은 서버가 상태를 보관한다

사용자가 자격 증명을 제출하면 서버는 이를 확인한 뒤 세션을 만든다. 세션 저장소에는 사용자 식별자와 필요한 상태를 넣고, 클라이언트에는 이 세션을 찾을 수 있는 임의의 세션 ID만 전달한다.

```http
POST /login HTTP/1.1
Host: example.com
Content-Type: application/json

{"username":"user","password":"password"}
```

```http
HTTP/1.1 204 No Content
Set-Cookie: sessionId=opaque-id; Path=/; Secure; HttpOnly; SameSite=Lax
```

브라우저는 적용 조건이 맞는 후속 요청에 쿠키를 자동으로 넣는다. 서버는 `sessionId`를 키로 세션 저장소를 조회한다. 세션이 살아 있고 요청에 필요한 권한이 있으면 처리를 계속한다.

```http
GET /me HTTP/1.1
Host: example.com
Cookie: sessionId=opaque-id
```

세션 ID는 사용자 정보 자체가 아니다. 충분히 예측하기 어려워야 하고 로그인 성공처럼 권한이 바뀌는 시점에는 새 값으로 교체해야 한다. 로그아웃할 때는 서버 저장소의 세션을 지우고 쿠키도 만료시킨다.

Express의 `express-session`도 세션 데이터가 아니라 세션 ID만 쿠키에 저장한다. `secret` 옵션은 이 세션 ID 쿠키에 서명할 때 쓴다. 세션 ID를 생성하는 단순한 씨앗으로 설명하면 실제 역할을 놓치게 된다.

서버가 여러 대라면 어느 서버에서도 같은 세션을 찾을 수 있어야 한다. 공유 세션 저장소를 두거나, 요청을 같은 서버로 보내는 전략이 필요하다. 저장소 장애와 만료 정책도 인증 흐름의 일부가 된다.

**세션 ID만으로 사용자를 신뢰하지 않는다. 서버 저장소에서 유효한 세션을 찾았을 때 로그인 상태가 이어진다.**

## JWT 기반 Access Token은 클라이언트가 증표를 보낸다

토큰 기반 인증에서 클라이언트는 로그인 뒤 Access Token을 받는다. 보호된 자원을 요청할 때는 보통 `Authorization` 필드의 `Bearer` 인증 스킴으로 토큰을 전달한다.

```http
GET /me HTTP/1.1
Host: api.example.com
Authorization: Bearer access-token
```

Bearer Token은 그 값을 가진 주체가 사용할 수 있는 자격 증명이다. 서버는 TLS로 전송 구간을 보호하고 토큰이 URL에 남지 않게 해야 한다. URL은 브라우저 기록, 서버 로그, 중간 시스템에 기록될 수 있다.

세션 ID는 저장소를 찾는 식별자이고, Access Token은 자원 접근에 사용하는 자격 증명이다. JWT는 그 토큰을 표현할 수 있는 형식 중 하나다.

Access Token의 형식은 하나로 정해져 있지 않다. 서버가 저장소에서 조회하는 불투명 토큰을 쓸 수도 있고, 검증에 필요한 클레임을 담은 JWT를 쓸 수도 있다. JWT는 토큰 형식이지 토큰 기반 인증 전체를 뜻하는 말이 아니다.

서명된 JWT를 JWS Compact Serialization으로 표현하면 보통 세 부분으로 보인다.

```text
base64url(header).base64url(payload).base64url(signature)
```

헤더에는 서명 알고리즘 같은 메타데이터가 들어간다. 페이로드에는 `iss`, `sub`, `aud`, `exp` 같은 클레임을 넣을 수 있다. 서명이나 MAC은 헤더와 페이로드가 발급 뒤 바뀌지 않았는지 검증한다.

Base64url 인코딩은 암호화가 아니다. 서명된 JWT의 페이로드는 토큰을 가진 사람이 디코딩해 읽을 수 있다. 비밀번호나 개인정보처럼 노출되면 안 되는 값은 넣지 않아야 한다. 내용까지 숨기려면 JWE 같은 별도의 암호화 형식이 필요하다.

서버는 서명만 맞는다고 토큰을 받아들이면 안 된다. 허용한 알고리즘인지 확인하고, 발급자와 대상 서비스가 맞는지 검증해야 한다. 만료 시각과 애플리케이션이 요구하는 클레임도 함께 확인한다.

**JWT를 디코딩한 결과는 검증 결과가 아니다. 서명과 알고리즘, 발급자, 대상, 만료 조건을 확인한 뒤에만 클레임을 사용한다.**

## Access Token과 Refresh Token을 나누는 이유

Access Token을 오래 유지하면 로그인 횟수는 줄어든다. 대신 토큰이 탈취됐을 때 공격자가 사용할 수 있는 시간도 길어진다. Access Token의 수명을 짧게 두면 피해 가능 시간을 줄일 수 있지만, 만료될 때마다 사용자에게 로그인을 요구하기는 어렵다.

그래서 Refresh Token을 함께 쓴다. 클라이언트는 수명이 짧은 Access Token으로 자원 서버에 요청한다. Access Token이 만료되면 Refresh Token을 인증 서버에 보내 새 Access Token을 받는다.

```http
POST /token/refresh HTTP/1.1
Host: auth.example.com
Cookie: refreshToken=refresh-credential
```

Refresh Token은 Access Token을 계속 발급받을 수 있으므로 탈취됐을 때 영향이 더 오래간다. 전송과 저장 과정에서 기밀성을 지켜야 하고, 발급한 클라이언트와 권한 범위에 묶어야 한다. 일정 기간 사용하지 않은 Refresh Token을 만료시키거나 로그아웃과 비밀번호 변경 시 폐기하는 정책도 필요하다.

공개 클라이언트에서 Refresh Token을 발급한다면 탈취한 토큰의 재사용을 탐지할 장치가 필요하다. RFC 9700은 송신자 제약 토큰이나 Refresh Token 회전을 제시한다. 회전 방식은 갱신할 때마다 새 Refresh Token을 발급하고 이전 값을 무효화한다. 이미 무효화된 값이 다시 들어오면 토큰 유출 가능성을 감지할 수 있다.

Refresh Token을 도입했다고 서버가 항상 무상태가 되는 것은 아니다. 회전 관계와 폐기 상태를 확인하려면 인증 서버가 정보를 보관해야 한다. Access Token 검증에서 매번 사용자 세션을 조회하지 않는다는 의미와 인증 시스템 전체에 상태가 없다는 말은 다르다.

**Refresh Token은 Access Token 탈취를 막지 않는다. Access Token의 노출 시간을 줄이면서 재로그인 횟수를 낮추는 대신, 별도의 보호와 폐기 정책을 요구한다.**

## 세션과 토큰의 인증 흐름 비교

두 흐름을 나란히 보면 클라이언트가 보내는 값과 서버가 조회하는 대상이 갈린다. 세션 서버는 세션 ID로 저장소를 찾고, 자원 서버는 Access Token의 유효성을 확인한다.

왼쪽에서는 `Cookie: sessionId=...`를 보낸 뒤 **서버 저장소 조회**로 이어진다. 오른쪽에서는 `Authorization: Bearer ...`를 보낸 뒤 **토큰 검증**으로 이어진다. 이 두 화살표가 그림의 핵심이다.

오른쪽은 자체 검증형 JWT Access Token을 사용하고 Refresh Token을 회전하는 예시다. 왼쪽의 저장소 조회와 오른쪽의 클레임 검증을 비교한다.

<figure class="study-diagram study-diagram-compact">
  <img
    src="/images/study/network/http/session-token-auth-flow.svg"
    alt="세션 기반 인증은 세션 ID로 서버 저장소를 조회하고 토큰 기반 인증은 Authorization 헤더의 Access Token을 검증한 뒤 Refresh Token으로 갱신하는 흐름 비교"
    width="480"
    height="908"
    loading="lazy"
  />
  <figcaption>세션 방식은 서버 저장소의 상태를 찾고, 토큰 방식은 Access Token을 검증한다. Refresh Token 회전과 폐기를 사용하면 인증 서버에도 상태가 생긴다.</figcaption>
</figure>

이 그림을 토큰 방식 전체의 공통 동작으로 일반화하지 않는다. 불투명 토큰은 서버 조회가 필요할 수 있고, Refresh Token 발급과 회전 여부도 설계에 따라 다르다.

선택 기준을 표로 묶어 보면 다음과 같다.

| 비교 기준 | 세션 기반 인증 | 토큰 기반 인증 |
| --- | --- | --- |
| 서버가 확인하는 값 | 세션 ID로 찾은 서버 측 상태 | Access Token의 유효성·클레임 또는 불투명 토큰 조회 결과 |
| 클라이언트가 보관하는 값 | 보통 쿠키의 세션 ID | Access Token, 필요하면 Refresh Token |
| 요청 전달 | 쿠키 조건이 맞으면 브라우저가 자동 전송 | 보통 애플리케이션이 `Authorization: Bearer`로 추가. 쿠키에 넣으면 자동 전송 |
| 서버 확장 | 공유 세션 저장소나 요청 고정 전략 필요 | 자체 검증형 토큰은 자원 서버의 세션 조회를 줄일 수 있음 |
| 로그아웃과 강제 폐기 | 세션 저장소에서 즉시 제거 가능 | 자체 검증형 Access Token은 만료 전 폐기에 별도 상태나 정책 필요 |
| 탈취 영향 | 세션을 무효화할 때까지 세션 ID를 재사용할 수 있음 | Bearer Token 만료나 폐기 전까지 재사용할 수 있음 |
| 주요 운영 상태 | 세션 데이터, 만료, 저장소 가용성 | 서명 키, 클레임 규칙, 만료, Refresh Token 회전·폐기 |

쿠키와 토큰도 서로 반대되는 개념은 아니다. 쿠키는 브라우저가 값을 저장하고 HTTP 요청에 보내는 방법이다.

세션 ID를 쿠키에 넣을 수도 있고 Refresh Token을 쿠키에 넣을 수도 있다. 쿠키가 자동으로 전송되는 구조라면 `Secure`, `HttpOnly`, `SameSite`와 CSRF 방어를 함께 검토해야 한다.

쿠키의 자동 전송이 왜 위조 요청과 연결되는지, CORS 오류와 CSRF 방어를 왜 같은 것으로 볼 수 없는지는 [브라우저 보안 경계 글](/study/network/browser-security-boundaries/)에서 이어서 살핀다.

### 로컬 모의 서버로 세션·토큰 검증 흐름 확인하기

개념 비교만으로는 세션 즉시 폐기와 Refresh Token 회전 차단이 실제 HTTP 응답에서 어떻게 갈리는지 눈에 잘 띄지 않는다. 외부 패키지 없이 Node.js 표준 모듈(`node:http`, `node:crypto`)만으로 로컬 loopback(`127.0.0.1`) 모의 서버를 띄우면 두 흐름의 정상 응답과 기대 거절(`401`)을 같은 환경에서 대조할 수 있다.

아래 코드는 합성 계정(`demo` / `demo-password`)을 메모리 `Map`으로 검증하는 독립 학습용 예제다. 세션 경로(`/session/*`)는 서버 저장소 조회와 삭제 직후의 거절을, 토큰 경로(`/token/*`)는 HS256 서명·클레임 검증과 Refresh Token 회전 및 재사용 감지를 확인한다.

```js
// auth-lab-server.mjs (Node.js 22+ 표준 모듈 전용)
import http from 'node:http';
import crypto from 'node:crypto';

const HOST = '127.0.0.1';
const PORT = Number(process.env.PORT ?? 4019);
const rawTtl = Number(process.env.ACCESS_TTL_SEC ?? 30);
const ACCESS_TTL_SEC = Number.isFinite(rawTtl) && rawTtl > 0 ? Math.floor(rawTtl) : 30;
const MAX_BODY_BYTES = 16 * 1024;
const ISSUER = 'auth-lab-issuer';
const AUDIENCE = 'auth-lab-api';
const SIGNING_SECRET = crypto.randomBytes(32);

// 학습용 합성 계정
const DEMO_USER = {
  id: 'user-demo-1',
  username: 'demo',
  password: 'demo-password',
  role: 'member',
};

const sessions = new Map();
const refreshRecords = new Map();

function sendJson(res, status, body, headers = {}) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    ...headers,
  });
  res.end(`${JSON.stringify(body)}\n`);
}

async function readJson(req) {
  const chunks = [];
  let totalBytes = 0;
  for await (const chunk of req) {
    totalBytes += chunk.length;
    if (totalBytes > MAX_BODY_BYTES) {
      return { error: 'payload_too_large' };
    }
    chunks.push(chunk);
  }
  if (chunks.length === 0) return { data: {} };
  try {
    const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return { error: 'invalid_json' };
    }
    return { data: parsed };
  } catch {
    return { error: 'invalid_json' };
  }
}

function parseCookies(cookieHeader = '') {
  const cookies = {};
  for (const pair of cookieHeader.split(';')) {
    const idx = pair.indexOf('=');
    if (idx === -1) continue;
    const key = pair.slice(0, idx).trim();
    const value = pair.slice(idx + 1).trim();
    if (key) cookies[key] = value;
  }
  return cookies;
}

function hasValidCredentials(body) {
  return (
    typeof body === 'object' &&
    body !== null &&
    typeof body.username === 'string' &&
    typeof body.password === 'string' &&
    body.username === DEMO_USER.username &&
    body.password === DEMO_USER.password
  );
}

function signAccessToken(user) {
  const now = Math.floor(Date.now() / 1000);
  const header = Buffer.from(
    JSON.stringify({ alg: 'HS256', typ: 'JWT' }),
  ).toString('base64url');
  const payload = Buffer.from(
    JSON.stringify({
      iss: ISSUER,
      aud: AUDIENCE,
      sub: user.id,
      role: user.role,
      iat: now,
      exp: now + ACCESS_TTL_SEC,
    }),
  ).toString('base64url');
  const signingInput = `${header}.${payload}`;
  const sig = crypto
    .createHmac('sha256', SIGNING_SECRET)
    .update(signingInput)
    .digest('base64url');
  return `${signingInput}.${sig}`;
}

function verifyAccessToken(token) {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [encodedHeader, encodedPayload, encodedSig] = parts;

  let header;
  let payload;
  try {
    header = JSON.parse(Buffer.from(encodedHeader, 'base64url').toString('utf8'));
    payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8'));
  } catch {
    return null;
  }

  if (!header || header.alg !== 'HS256' || !payload) return null;

  const expectedSig = crypto
    .createHmac('sha256', SIGNING_SECRET)
    .update(`${encodedHeader}.${encodedPayload}`)
    .digest('base64url');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  const actualBuf = Buffer.from(encodedSig, 'utf8');
  if (
    actualBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(actualBuf, expectedBuf)
  ) {
    return null;
  }

  const now = Math.floor(Date.now() / 1000);
  if (
    payload.iss !== ISSUER ||
    payload.aud !== AUDIENCE ||
    typeof payload.sub !== 'string' ||
    typeof payload.exp !== 'number' ||
    payload.exp <= now
  ) {
    return null;
  }
  return payload;
}

function issueTokenPair(user, familyId) {
  const accessToken = signAccessToken(user);
  const refreshToken = crypto.randomBytes(32).toString('base64url');
  refreshRecords.set(refreshToken, {
    familyId,
    userId: user.id,
    username: user.username,
    role: user.role,
    used: false,
    revoked: false,
  });
  return {
    tokenType: 'Bearer',
    accessToken,
    refreshToken,
    expiresIn: ACCESS_TTL_SEC,
  };
}

function revokeFamily(familyId) {
  for (const record of refreshRecords.values()) {
    if (record.familyId === familyId) record.revoked = true;
  }
}

const server = http.createServer(async (req, res) => {
  const { pathname } = new URL(req.url ?? '/', `http://${HOST}`);

  if (req.method === 'POST' && pathname === '/session/login') {
    const parsed = await readJson(req);
    if (parsed.error === 'payload_too_large') {
      return sendJson(res, 413, { error: 'payload_too_large' });
    }
    if (parsed.error) return sendJson(res, 400, { error: 'invalid_json' });
    if (!hasValidCredentials(parsed.data)) {
      return sendJson(res, 401, { error: 'invalid_credentials' });
    }
    const sid = crypto.randomBytes(24).toString('base64url');
    sessions.set(sid, {
      userId: DEMO_USER.id,
      username: DEMO_USER.username,
      role: DEMO_USER.role,
    });
    res.writeHead(204, {
      'Set-Cookie': `sid=${sid}; Path=/; HttpOnly; SameSite=Lax`,
    });
    return res.end();
  }

  if (req.method === 'GET' && pathname === '/session/me') {
    const { sid } = parseCookies(req.headers.cookie);
    const session = sid ? sessions.get(sid) : undefined;
    if (!session) return sendJson(res, 401, { error: 'invalid_session' });
    return sendJson(res, 200, { auth: 'session', user: session });
  }

  if (req.method === 'POST' && pathname === '/session/logout') {
    const { sid } = parseCookies(req.headers.cookie);
    if (sid) sessions.delete(sid);
    res.writeHead(204, {
      'Set-Cookie': 'sid=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0',
    });
    return res.end();
  }

  if (req.method === 'POST' && pathname === '/token/login') {
    const parsed = await readJson(req);
    if (parsed.error === 'payload_too_large') {
      return sendJson(res, 413, { error: 'payload_too_large' });
    }
    if (parsed.error) return sendJson(res, 400, { error: 'invalid_json' });
    if (!hasValidCredentials(parsed.data)) {
      return sendJson(res, 401, { error: 'invalid_credentials' });
    }
    const familyId = crypto.randomBytes(16).toString('hex');
    return sendJson(res, 200, issueTokenPair(DEMO_USER, familyId));
  }

  if (req.method === 'GET' && pathname === '/token/me') {
    const match = (req.headers.authorization ?? '').match(/^Bearer\s+(\S+)$/i);
    const claims = match ? verifyAccessToken(match[1]) : null;
    if (!claims) {
      return sendJson(
        res,
        401,
        { error: 'invalid_token' },
        { 'WWW-Authenticate': 'Bearer error="invalid_token"' },
      );
    }
    return sendJson(res, 200, {
      auth: 'bearer',
      sub: claims.sub,
      role: claims.role,
      exp: claims.exp,
    });
  }

  if (req.method === 'POST' && pathname === '/token/refresh') {
    const parsed = await readJson(req);
    if (parsed.error === 'payload_too_large') {
      return sendJson(res, 413, { error: 'payload_too_large' });
    }
    if (parsed.error) return sendJson(res, 400, { error: 'invalid_json' });
    const tokenValue =
      typeof parsed.data.refreshToken === 'string'
        ? parsed.data.refreshToken.trim()
        : '';
    const record = tokenValue ? refreshRecords.get(tokenValue) : undefined;
    if (!record) return sendJson(res, 401, { error: 'invalid_refresh_token' });
    if (record.used) {
      revokeFamily(record.familyId);
      return sendJson(res, 401, { error: 'refresh_token_reuse_detected' });
    }
    if (record.revoked) {
      return sendJson(res, 401, { error: 'refresh_token_revoked' });
    }
    record.used = true;
    const nextPair = issueTokenPair(
      { id: record.userId, username: record.username, role: record.role },
      record.familyId,
    );
    return sendJson(res, 200, nextPair);
  }

  return sendJson(res, 404, { error: 'not_found' });
});

server.listen(PORT, HOST, () => {
  const { port } = server.address();
  console.log(`auth-lab listening on http://${HOST}:${port}`);
});
```

코드를 `auth-lab-server.mjs`로 저장한 뒤 한 터미널에서 서버를 실행한다. 다른 터미널에서 세션 흐름과 토큰 흐름을 차례로 호출해 정상 응답과 기대 거절을 확인한다.

```sh
# 터미널 1: 로컬 loopback 모의 서버 실행
node auth-lab-server.mjs
```

먼저 세션 인증 흐름을 확인한다. 로그아웃 요청에 `-c`를 주지 않고 `-b`만 쓰면, 서버에서 세션을 지운 뒤에도 클라이언트 쪽에 남아 있던 이전 `sid` 쿠키를 다시 보내는 상황을 재현할 수 있다.

```sh
# 1) 세션 로그인: 불투명 sid 쿠키 발급 (기대 상태: 204)
curl -i -s -c /tmp/auth-lab.cookies -X POST http://127.0.0.1:4019/session/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"demo","password":"demo-password"}'

# 2) 세션 쿠키로 보호 자원 조회 (기대 상태: 200)
curl -i -s -b /tmp/auth-lab.cookies http://127.0.0.1:4019/session/me

# 3) 로그아웃으로 서버 sessions Map에서 항목 삭제 (기대 상태: 204)
curl -i -s -b /tmp/auth-lab.cookies -X POST http://127.0.0.1:4019/session/logout

# 4) 삭제 전 쿠키 재전송: 서버 상태가 없어 즉시 거절 (기대 상태: 401)
curl -i -s -b /tmp/auth-lab.cookies http://127.0.0.1:4019/session/me
```

이어서 토큰 인증과 Refresh Token 회전 흐름을 확인한다. Access Token 조회와 변조 토큰 거절을 점검한 뒤, Refresh Token을 한 번 교체하고 이미 사용된 이전 값을 다시 보내 계열 전체가 폐기되는지 본다.

```sh
# 1) 토큰 로그인: Access Token(AT1)과 Refresh Token(RT1) 발급 (기대 상태: 200)
LOGIN_JSON=$(curl -s -X POST http://127.0.0.1:4019/token/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"demo","password":"demo-password"}')
AT1=$(printf '%s' "$LOGIN_JSON" | node -e "const d = JSON.parse(require('fs').readFileSync(0,'utf8')); console.log(d.accessToken);")
RT1=$(printf '%s' "$LOGIN_JSON" | node -e "const d = JSON.parse(require('fs').readFileSync(0,'utf8')); console.log(d.refreshToken);")

# 2) Bearer Access Token으로 조회 (기대 상태: 200)
curl -i -s -H "Authorization: Bearer $AT1" http://127.0.0.1:4019/token/me

# 3) 페이로드 role만 바꾼 변조 토큰 전송: 서명 불일치로 거절 (기대 상태: 401)
BAD_AT=$(node -e "
  const [h, p, s] = process.argv[1].split('.');
  const claims = JSON.parse(Buffer.from(p, 'base64url').toString('utf8'));
  claims.role = 'admin';
  const nextPayload = Buffer.from(JSON.stringify(claims)).toString('base64url');
  console.log([h, nextPayload, s].join('.'));
" "$AT1")
curl -i -s -H "Authorization: Bearer $BAD_AT" http://127.0.0.1:4019/token/me

# 4) Refresh Token 회전: RT1을 사용 처리하고 새 AT2·RT2 발급 (기대 상태: 200)
REFRESH_JSON=$(curl -s -X POST http://127.0.0.1:4019/token/refresh \
  -H 'Content-Type: application/json' \
  -d "{\"refreshToken\":\"$RT1\"}")
AT2=$(printf '%s' "$REFRESH_JSON" | node -e "const d = JSON.parse(require('fs').readFileSync(0,'utf8')); console.log(d.accessToken);")
RT2=$(printf '%s' "$REFRESH_JSON" | node -e "const d = JSON.parse(require('fs').readFileSync(0,'utf8')); console.log(d.refreshToken);")

# 5) 교체된 새 Access Token(AT2) 조회 확인 (기대 상태: 200)
curl -i -s -H "Authorization: Bearer $AT2" http://127.0.0.1:4019/token/me

# 6) 이미 사용된 이전 Refresh Token(RT1) 재제출: 재사용 감지 및 계열 폐기 (기대 상태: 401)
curl -i -s -X POST http://127.0.0.1:4019/token/refresh \
  -H 'Content-Type: application/json' \
  -d "{\"refreshToken\":\"$RT1\"}"

# 7) 계열 폐기 뒤 새 Refresh Token(RT2)도 함께 거절되는지 확인 (기대 상태: 401)
curl -i -s -X POST http://127.0.0.1:4019/token/refresh \
  -H 'Content-Type: application/json' \
  -d "{\"refreshToken\":\"$RT2\"}"
```

만료 거절도 짧은 수명으로 바로 확인할 수 있다. 서버를 `ACCESS_TTL_SEC=1 node auth-lab-server.mjs`로 다시 띄운 뒤 `/token/login`으로 받은 Access Token을 2초 뒤에 `/token/me`로 보내면, `exp` 검증 실패로 `401 Unauthorized`가 돌아온다.

**브라우저 쿠키와 CLI 요청의 검증 범위는 다르다.** `curl` 같은 CLI 도구는 서버가 `Set-Cookie` 헤더와 속성을 의도대로 내리는지, `Cookie` 헤더에 실린 세션 ID를 서버 저장소가 조회하고 로그아웃 뒤 즉시 `401`로 거절하는지 검증한다. 반면 도메인·경로·`SameSite` 조건에 따른 자동 쿠키 첨부, `HttpOnly`가 `document.cookie` 자바스크립트 접근을 막는지 여부, HTTPS에서의 `Secure` 강제는 실제 브라우저 환경에서만 검증할 수 있다.

이 모의 서버는 로컬 테스트 환경에서 정상 흐름과 기대 거절만 대조하기 위한 구조다. 합성 계정을 코드 상수로 두었고 상태를 단일 프로세스 메모리 `Map`에 보관한다. 그래서 서버를 재시작하면 세션과 Refresh 기록이 사라지고, 여러 서버 인스턴스 사이에서도 상태가 공유되지 않는다.

HTTP loopback(`127.0.0.1`)에서 동작하므로 `Set-Cookie`의 `Secure` 속성도 생략했다. 실제 운영 서비스에서는 직접 작성한 간이 서명·비교 코드 대신 검증된 인증 라이브러리와 안전한 비밀번호 해시 저장을 써야 한다. 여기에 HTTPS 전용 전송(`Secure`), 키 관리·회전, Redis나 데이터베이스 같은 공유 저장소를 함께 구성한다.

**로컬 모의 서버에서도 세션은 삭제 직후 차단되고, 토큰은 서명·만료 검증과 별개로 Refresh 회전 상태를 서버에 둘 때 이전 토큰 재사용을 막을 수 있다.**

## 장점과 한계

세션 기반 인증은 서버가 상태를 직접 관리하므로 로그아웃과 강제 만료를 바로 반영하기 쉽다. 세션에 담긴 권한이 바뀌어도 다음 조회부터 적용할 수 있다. 반면 서버가 늘어나면 세션 저장소를 공유해야 하고, 저장소의 지연이나 장애가 인증 요청에 영향을 준다.

자체 검증형 Access Token은 자원 서버가 중앙 세션 저장소를 매번 조회하지 않아도 된다. 여러 서비스가 같은 발급자의 키와 검증 규칙을 공유할 때도 활용할 수 있다. 대신 키 배포와 회전, 발급자와 대상 검증, 만료 전 폐기 정책을 일관되게 운영해야 한다.

JWT는 상태를 토큰으로 옮기는 데 편리하지만 크기와 노출 범위를 고려해야 한다. 클레임이 많아지면 요청마다 전송할 데이터도 늘어난다. 서명된 페이로드는 읽을 수 있으므로 민감한 값을 숨기는 저장소로 사용할 수도 없다.

한 방식이 언제나 더 안전하거나 확장하기 쉬운 것은 아니다. 즉시 폐기해야 하는지, 서비스와 클라이언트가 어떻게 구성되는지, 어떤 공격을 막아야 하는지를 함께 봐야 한다. 두 방식을 섞는다면 저장 위치와 검증 주체를 분명히 정해야 한다.

## 기술면접 질문

### 세션 기반 인증과 토큰 기반 인증의 가장 큰 차이는 무엇인가?

세션 기반 인증은 서버가 로그인 상태를 저장하고 클라이언트가 세션 ID를 보내는 방식입니다. 토큰 기반 인증은 클라이언트가 Access Token을 보내고 서버가 토큰의 유효성과 권한을 확인합니다. 다만 자체 검증형 토큰도 폐기 목록이나 Refresh Token 회전을 운영하면 서버 상태가 필요할 수 있습니다.

### 서명된 JWT는 암호화된 값인가?

서명된 JWT의 헤더와 페이로드는 보통 Base64url로 인코딩되므로 토큰을 가진 사람이 읽을 수 있습니다. 서명은 기밀성을 제공하지 않으며, 내용의 무결성과 신뢰한 키를 가진 주체가 만들었는지 확인하는 데 사용합니다. 내용을 숨겨야 한다면 민감한 클레임을 넣지 않거나 JWE 같은 암호화 형식을 별도로 사용해야 합니다.

### Access Token과 Refresh Token의 수명을 왜 다르게 두는가?

Access Token의 수명을 짧게 두면 탈취됐을 때 사용할 수 있는 시간을 줄일 수 있습니다. Refresh Token은 새 Access Token을 발급해 잦은 재로그인을 피하게 하지만, 탈취되면 장기간 악용될 수 있어 더 엄격하게 보호해야 합니다. 만료와 폐기, 클라이언트 바인딩, 회전이나 재사용 탐지 정책을 함께 설계해야 합니다.

## 복습 체크리스트

- [ ] HTTP 요청 사이에서 로그인 상태를 이어 줄 식별 수단이 필요한 이유를 설명할 수 있다.
- [ ] 세션 ID와 서버 측 세션 데이터의 역할을 구분할 수 있다.
- [ ] 쿠키가 세션 그 자체가 아니라 값을 전달하는 방법임을 설명할 수 있다.
- [ ] Access Token과 JWT를 같은 개념으로 단정하면 안 되는 이유를 설명할 수 있다.
- [ ] 서명된 JWT의 페이로드가 암호화되지 않았음을 설명할 수 있다.
- [ ] JWT에서 알고리즘, 발급자, 대상, 만료 조건을 검증해야 함을 설명할 수 있다.
- [ ] Access Token과 Refresh Token의 수명을 나누는 이유를 설명할 수 있다.
- [ ] Refresh Token 회전과 폐기 때문에 서버 상태가 필요할 수 있음을 설명할 수 있다.
- [ ] 세션과 토큰을 로그아웃, 확장, 탈취 대응 기준으로 비교할 수 있다.
- [ ] 쿠키로 전달하는 자격 증명에 CSRF 방어를 검토해야 하는 이유를 설명할 수 있다.
- [ ] 세션 로그아웃 즉시 폐기, JWT 변조·만료 거절, Refresh Token 회전 및 재사용 시 계열 폐기가 어떻게 동작하고 CLI와 브라우저 검증 범위가 무엇이 다른지 설명할 수 있다.

## 참고 자료

- [로그인 #1. 세션기반인증방식 : 개념 ★★★](https://www.inflearn.com/courses/lecture?courseId=328823&unitId=116072)
- [로그인 #2. 세션기반인증방식 : 실습 ★★★](https://www.inflearn.com/courses/lecture?courseId=328823&unitId=116076)
- [로그인 #3. 토큰기반인증방식(access토큰, refresh토큰) 개념 ★★★](https://www.inflearn.com/courses/lecture?courseId=328823&unitId=141252)
- [로그인 #4. 토큰기반인증방식(access토큰, refresh토큰) 실습 ★★★](https://www.inflearn.com/courses/lecture?courseId=328823&unitId=141253)
- [RFC 7519: JSON Web Token (JWT)](https://www.rfc-editor.org/rfc/rfc7519)
- [RFC 7515: JSON Web Signature (JWS)](https://www.rfc-editor.org/rfc/rfc7515)
- [RFC 8725: JSON Web Token Best Current Practices](https://www.rfc-editor.org/rfc/rfc8725)
- [RFC 6750: The OAuth 2.0 Authorization Framework: Bearer Token Usage](https://www.rfc-editor.org/rfc/rfc6750)
- [RFC 9700: Best Current Practice for OAuth 2.0 Security](https://www.rfc-editor.org/rfc/rfc9700)
- [RFC 6265: HTTP State Management Mechanism](https://www.rfc-editor.org/rfc/rfc6265.html)
- [IETF Internet-Draft: Cookies: HTTP State Management Mechanism (draft-ietf-httpbis-rfc6265bis-22, Final Approval Pending)](https://datatracker.ietf.org/doc/html/draft-ietf-httpbis-rfc6265bis-22)
- [Express session middleware](https://expressjs.com/en/resources/middleware/session.html)
- [Node.js Documentation: HTTP](https://nodejs.org/api/http.html)
- [Node.js Documentation: Crypto](https://nodejs.org/api/crypto.html)

이전: [8.1 브라우저 저장소와 캐시 — 로컬스토리지·세션스토리지·쿠키](/study/network/browser-storage-and-cookies/) · [연재 목록](/study/network/) · 다음: [10.1 HTTPS 암호화와 인증서 — 기밀성·키 합의·서버 인증](/study/network/https-cryptography-and-certificates/)
