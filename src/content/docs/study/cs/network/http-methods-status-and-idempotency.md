---
title: "6.3 HTTP 메서드·상태 코드와 멱등성"
description: GET·POST·PUT·PATCH와 응답 상태의 의미를 구분하고 주문 API 재시도에서 멱등성이 필요한 이유를 정리합니다.
slug: study/network/http-methods-status-and-idempotency
contentType: study
publishedAt: 2026-09-29
tags: [Network, HTTP, REST, Idempotency]
series: CS 지식의 정석 - 네트워크
topic: Network
difficulty: intermediate
sidebar:
  order: 16
---

주문 API의 응답을 받기 전에 연결이 끊기면 같은 요청을 다시 보내도 될까? 이 질문에 답하려면 HTTP 메서드가 표현하는 의도와 서버가 실제로 보장하는 중복 방지를 나눠 봐야 한다. [HTTP/1 글](/study/network/http-messages-and-http-1/)과 [HTTP/2·3 글](/study/network/http-2-and-http-3/)이 메시지 전달 방식을 다뤘다면, 여기서는 메시지의 의미를 살핀다.

## 핵심 요약

- 메서드는 대상 리소스에 대해 클라이언트가 요청하는 동작을 나타내고, 상태 코드는 처리 결과를 나타낸다.
- GET은 조회, POST는 대상 리소스별 처리, PUT은 대상 리소스 상태의 교체를 요청한다. PATCH는 패치 문서의 규칙에 따라 변경을 적용한다.
- 동일한 멱등 요청을 여러 번 보냈을 때 의도된 서버 상태는 한 번 보낸 결과와 같다. 응답 코드까지 같아야 한다는 뜻은 아니다.
- 주문 생성 같은 POST를 안전하게 재시도하려면 업무 수준의 중복 방지와 결과 조회 방법을 별도로 설계한다.

## 메서드와 상태 코드는 서로 다른 질문에 답한다

`GET /orders/42`는 주문의 현재 표현을 요청한다. `POST /orders`는 주문 목록 리소스가 요청 본문을 처리하도록 요청한다. 서버가 새 주문을 만들었다면 `201 Created`와 새 리소스의 `Location`을 반환할 수 있다. 검증 실패에는 4xx, 처리 중 서버 오류에는 5xx를 쓸 수 있지만, 코드는 실제 결과에 맞게 골라야 한다.

| 상태 코드 묶음 | 뜻 | 주문 API에서 확인할 점 |
| --- | --- | --- |
| 2xx | 요청을 성공적으로 처리했다 | 생성이라면 201, 본문 없는 성공이라면 204 등 결과에 맞는가 |
| 3xx | 다른 위치 또는 조건에 따른 후속 동작이 필요하다 | 클라이언트가 따라갈 위치와 캐시 규칙은 무엇인가 |
| 4xx | 요청을 처리할 수 없거나 허용하지 않는다 | 입력, 인증, 권한, 대상 리소스 중 무엇이 문제인가 |
| 5xx | 서버가 요청 처리에 실패했다 | 재시도 전에 처리 여부를 확인할 방법이 있는가 |

**상태 코드만으로 앞선 요청의 업무 효과가 없었다고 단정하지 않는다.** 클라이언트가 타임아웃을 봤더라도 서버는 주문을 저장한 뒤 응답 전달에 실패했을 수 있다.

## GET·POST·PUT·PATCH의 선택 기준

| 메서드 | 요청의 의도 | 기본 멱등성 판단 |
| --- | --- | --- |
| GET | 대상 리소스의 표현을 가져온다 | 안전하고 멱등하다. 조회가 주문을 생성해서는 안 된다. |
| POST | 대상 리소스가 본문을 자체 규칙으로 처리한다 | 일반적으로 멱등하지 않다. 주문 생성이 대표적이다. |
| PUT | 지정한 대상 리소스의 상태를 표현으로 교체한다 | 같은 표현을 반복 적용하는 의도는 멱등하다. |
| PATCH | 패치 문서의 지시에 따라 일부를 변경한다 | 형식과 연산에 달려 있다. 무조건 멱등하다고 볼 수 없다. |

`PUT /profiles/42`에 동일한 프로필 표현을 반복 보내는 경우와 `PATCH /counters/42`에 `1 증가`를 반복 적용하는 경우를 비교해 보자. 앞의 요청은 같은 상태를 목표로 하지만, 뒤의 요청은 반복 횟수만큼 값이 달라진다. PATCH도 `상태를 active로 설정`처럼 멱등하게 설계할 수 있다.

GET이 URL에만 데이터를 넣고 POST가 본문에만 데이터를 넣는다는 구분은 메서드의 정의가 아니다. URL 길이를 특정 숫자로 고정하는 규칙도 HTTP 메서드 의미에는 없다. 민감한 값은 메서드 이름만 믿지 말고 HTTPS, 로그, URL 노출, 접근 제어를 함께 검토한다.

## 주문 요청을 재시도해야 한다면

```text
클라이언트: POST /orders, Idempotency-Key: 요청별 고유값
서버: 키와 요청 내용 확인 → 주문 생성 → 키와 결과를 원자적으로 기록
응답이 유실됨
클라이언트: 같은 키와 같은 요청으로 재시도
서버: 기록된 결과를 조회해 중복 주문을 만들지 않음
```

이 흐름은 HTTP가 POST에 자동으로 제공하는 보장이 아니라 애플리케이션 설계 예시다. 키의 유효 기간, 같은 키에 다른 본문이 왔을 때의 거절 방식, 동시 요청의 원자성, 최종 DB 제약 조건까지 정해야 한다. 결제처럼 외부 시스템이 끼면 그 시스템의 중복 처리 계약도 확인해야 한다.

표준 문서에서도 HTTP 메서드 규칙과 재시도 키 계약의 지위를 구분한다. `RFC 9110` 9.2.2절은 메서드의 멱등성을 의도된 서버 상태 효과 기준으로 정의하며 `POST`를 기본 비멱등 메서드로 둔다. `Idempotency-Key` 헤더는 `RFC 9110`에 포함되지 않고, IETF HTTPAPI 작업 그룹의 표준화 초안(`draft-ietf-httpapi-idempotency-key-header-09`, 2026-11-21)에서 비멱등 요청 보호 규약으로 정리하고 있다. 아직 정식 RFC가 아닌 Internet-Draft 단계이므로, 서버가 키 누락(`400`), 본문 불일치(`422`), 처리 중 중복(`409`)을 어떻게 거절할지 API 계약으로 명시해야 한다.

REST도 단순히 URL에 명사를 쓰는 규칙으로 끝나지 않는다. [REST API 글](/study/network/rest-api/)에서 정리한 리소스 식별과 제약 조건을 함께 보고, 표준 메서드의 의미와 응답 표현을 일관되게 사용하면 클라이언트와 중간 장치가 요청을 이해하기 쉬워진다. 특정 API가 REST라고 불리는지보다 **재시도와 캐시가 메서드의 의미를 어기지 않는지** 먼저 확인한다.

### 로컬 모의 서버로 멱등 키 흐름 검증하기

외부 패키지 없이 Node.js 22+ 표준 내장 모듈(`node:http`, `node:crypto`)만으로 `127.0.0.1` loopback 모의 주문 서버를 띄워 멱등 키 상태 전이를 확인할 수 있다. 아래 표는 `POST /orders`로 요청이 들어왔을 때 서버가 키 상태와 요청 본문 지문(SHA-256)을 보고 어떤 응답을 돌려주는지 정리한 기준이다.

| 요청 상황 | 서버 판단 | 응답 코드와 결과 |
| --- | --- | --- |
| `Idempotency-Key` 누락 | 필수 키 없음 | `400 Bad Request` |
| 처음 보는 키 | `IN_PROGRESS`로 선점 후 주문 생성, `COMPLETED`와 응답 저장 | `201 Created`, `Location` 반환 |
| 완료 후 같은 키 + 같은 본문 | 지문 일치 및 `COMPLETED` 확인, 주문 추가 없음 | 저장된 `201 Created`와 같은 `orderId` 재반환 |
| 같은 키 + 다른 본문 | 저장된 요청 지문과 불일치 | `422 Unprocessable Content` |
| 처리 중(`IN_PROGRESS`) 같은 키 중복 | 선행 요청이 아직 끝나지 않음 | `409 Conflict` |

초안 `-09`는 `Idempotency-Key` 헤더에 HTTP Structured Fields(RFC 9651) 문자열 문법을 사용한다. 아래 실습 서버는 상태 전이에 집중하도록 비어 있지 않은 헤더 문자열을 그대로 비교한다. 재전송 응답에 붙는 `Idempotency-Replayed: true` 역시 초안의 필수 헤더가 아니라, 저장된 결과를 돌려받았는지 눈으로 확인하기 위해 넣은 표시다.

```js
// idempotency-order-server.mjs
import { createHash, randomUUID } from 'node:crypto';
import { createServer } from 'node:http';

const MAX_BODY_BYTES = 16 * 1024;
const orders = [];
const idempotencyStore = new Map();

function sendJson(res, statusCode, body, extraHeaders = {}) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    ...extraHeaders,
  });
  res.end(JSON.stringify(body));
}

async function readJsonBody(req) {
  const chunks = [];
  let totalBytes = 0;
  for await (const chunk of req) {
    totalBytes += chunk.length;
    if (totalBytes > MAX_BODY_BYTES) {
      const error = new Error('Payload too large');
      error.code = 'BODY_TOO_LARGE';
      throw error;
    }
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  if (!raw) return null;
  return JSON.parse(raw);
}

function createFingerprint(pathname, item, quantity) {
  const canonical = JSON.stringify({ method: 'POST', pathname, item, quantity });
  return createHash('sha256').update(canonical).digest('hex');
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://127.0.0.1');

  if (req.method === 'GET' && url.pathname === '/orders') {
    return sendJson(res, 200, { count: orders.length, orders });
  }

  if (req.method !== 'POST' || url.pathname !== '/orders') {
    return sendJson(res, 404, { error: 'Not Found' });
  }

  const rawKey = req.headers['idempotency-key'];
  const key = typeof rawKey === 'string' ? rawKey.trim() : '';
  if (!key) {
    return sendJson(res, 400, { error: 'Idempotency-Key header is required' });
  }

  let payload;
  try {
    payload = await readJsonBody(req);
  } catch (error) {
    if (error && error.code === 'BODY_TOO_LARGE') {
      return sendJson(res, 413, { error: 'Request body exceeds 16 KiB limit' });
    }
    return sendJson(res, 400, { error: 'Invalid JSON body' });
  }

  if (
    !payload ||
    typeof payload !== 'object' ||
    Array.isArray(payload) ||
    typeof payload.item !== 'string' ||
    !payload.item.trim() ||
    !Number.isInteger(payload.quantity) ||
    payload.quantity <= 0
  ) {
    return sendJson(res, 400, {
      error: 'item and positive integer quantity are required',
    });
  }

  const item = payload.item.trim();
  const { quantity } = payload;
  const fingerprint = createFingerprint(url.pathname, item, quantity);
  const existing = idempotencyStore.get(key);

  if (existing) {
    if (existing.fingerprint !== fingerprint) {
      return sendJson(res, 422, {
        error: 'Idempotency-Key was already used with a different payload',
      });
    }
    if (existing.state === 'IN_PROGRESS') {
      return sendJson(res, 409, {
        error: 'A request with this Idempotency-Key is currently in progress',
      });
    }
    return sendJson(res, existing.statusCode, existing.body, {
      Location: existing.location,
      'Idempotency-Replayed': 'true',
    });
  }

  idempotencyStore.set(key, { state: 'IN_PROGRESS', fingerprint });

  try {
    const delayMs = Math.min(
      Math.max(Number(url.searchParams.get('delayMs') ?? 0) || 0, 0),
      3000,
    );
    if (delayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }

    const order = {
      orderId: `ord_${randomUUID().slice(0, 8)}`,
      item,
      quantity,
    };
    orders.push(order);

    const location = `/orders/${order.orderId}`;
    idempotencyStore.set(key, {
      state: 'COMPLETED',
      fingerprint,
      statusCode: 201,
      location,
      body: order,
    });

    return sendJson(res, 201, order, { Location: location });
  } catch {
    idempotencyStore.delete(key);
    return sendJson(res, 500, { error: 'Failed to create order' });
  }
});

const port = Number(process.env.PORT ?? 3000);
server.listen(port, '127.0.0.1', () => {
  const address = server.address();
  const boundPort = typeof address === 'object' && address ? address.port : port;
  console.log(`Mock order server listening on http://127.0.0.1:${boundPort}`);
});
```

핵심은 키 조회(`idempotencyStore.get`)와 `IN_PROGRESS` 선점(`idempotencyStore.set`) 사이에 비동기 대기를 두지 않는 점이다. 선행 요청이 주문을 만드는 동안 같은 키가 다시 도착하면 `409 Conflict`로 거절한다. 완료 뒤에 같은 키로 다른 수량을 보내면 지문 불일치로 `422 Unprocessable Content`를 돌려준다.

위 파일을 저장해 실행한 뒤, 다른 터미널에서 여섯 단계의 `curl` 요청으로 성공·재전송·거절 흐름을 차례대로 확인한다. 마지막 `GET /orders`에서 재전송과 거절 요청을 제외한 총 2건(`order-req-001`, `order-req-002`)만 남는지 확인한다.

```sh
# 1. 로컬 모의 서버 실행 (다른 터미널에서 유지)
node idempotency-order-server.mjs

# 2. 키 누락 → 400 Bad Request
curl -i -X POST http://127.0.0.1:3000/orders \
  -H 'Content-Type: application/json' \
  -d '{"item":"keyboard","quantity":1}'

# 3. 최초 주문 생성 → 201 Created (Location과 orderId 반환)
curl -i -X POST http://127.0.0.1:3000/orders \
  -H 'Content-Type: application/json' \
  -H 'Idempotency-Key: order-req-001' \
  -d '{"item":"keyboard","quantity":1}'

# 4. 완료 후 같은 키 + 같은 본문 재전송 → 201 Created (Idempotency-Replayed: true, 같은 orderId)
curl -i -X POST http://127.0.0.1:3000/orders \
  -H 'Content-Type: application/json' \
  -H 'Idempotency-Key: order-req-001' \
  -d '{"item":"keyboard","quantity":1}'

# 5. 같은 키 + 다른 본문 재전송 → 422 Unprocessable Content
curl -i -X POST http://127.0.0.1:3000/orders \
  -H 'Content-Type: application/json' \
  -H 'Idempotency-Key: order-req-001' \
  -d '{"item":"keyboard","quantity":2}'

# 6. 처리 중 중복 도착 → 첫 요청은 201 Created, 동시 요청은 409 Conflict
curl -i -X POST 'http://127.0.0.1:3000/orders?delayMs=400' \
  -H 'Content-Type: application/json' \
  -H 'Idempotency-Key: order-req-002' \
  -d '{"item":"mouse","quantity":1}' &
sleep 0.1
curl -i -X POST http://127.0.0.1:3000/orders \
  -H 'Content-Type: application/json' \
  -H 'Idempotency-Key: order-req-002' \
  -d '{"item":"mouse","quantity":1}'
wait

# 7. 저장된 주문 수 확인 → count가 2인지 확인
curl -s http://127.0.0.1:3000/orders
```

이 모의 서버는 단일 프로세스의 메모리 `Map`만 쓰므로 운영 저장소의 경계를 함께 짚어야 한다. 프로세스가 재시작되면 키 기록이 사라지고, 서버 인스턴스가 여러 대일 때는 다른 인스턴스가 선점 상태를 알지 못해 중복 주문이 생길 수 있다. 키를 전역 문자열 하나로만 두면 서로 다른 사용자나 클라이언트가 우연히 같은 키를 보낼 때 충돌할 위험도 남는다.

그래서 실제 서비스에서는 저장 범위와 수명을 업무 설계에 포함해야 한다. 키는 **사용자·클라이언트 식별자, 엔드포인트, `Idempotency-Key`를 묶은 복합 스코프**로 분리한다. 저장소도 단일 프로세스 메모리 대신 Redis의 원자적 선점이나 RDBMS의 유니크 제약을 주문 테이블 트랜잭션과 함께 써야 한다. 저장된 키와 응답을 영원히 쌓아 둘 수는 없으므로, 재시도 허용 시간에 맞춘 보관 만료 시간(TTL)도 함께 정한다.

## 장점과 한계

메서드와 상태 코드를 일관되게 쓰면 클라이언트가 성공, 오류, 재시도를 판단하기 쉽다. 멱등 요청은 응답 유실 뒤 반복할 때 의도된 상태가 흔들리지 않도록 돕는다.

다만 멱등성은 모든 부수 효과가 한 번만 일어난다는 약속이 아니다. 요청 로그나 이력은 반복마다 남을 수 있다. POST의 중복 방지는 HTTP 문법이 아니라 서버의 저장·동시성 설계로 검증해야 한다.

## 기술면접 질문

### PUT과 PATCH는 어떻게 다른가?

PUT은 지정한 리소스의 상태를 요청 표현으로 교체하려는 메서드입니다. PATCH는 패치 문서의 지시에 따라 변경을 적용합니다. PUT의 의도는 멱등하지만 PATCH는 연산에 따라 멱등할 수도, 아닐 수도 있습니다.

### 같은 PUT을 두 번 보내면 응답도 같아야 하는가?

그렇지 않습니다. 멱등성은 동일 요청을 반복했을 때 의도된 서버 상태에 관한 성질입니다. 처음에는 생성되어 201, 다음에는 갱신되어 200이나 204를 반환하는 등 응답은 달라질 수 있습니다.

### 주문 생성 POST의 응답이 유실되면 어떻게 재시도하는가?

먼저 서버가 주문을 이미 처리했을 가능성을 고려해야 합니다. 요청별 중복 방지 키를 사용하고 처리 결과를 조회할 수 있게 합니다. 키와 결과를 원자적으로 기록하고 DB 제약도 두어 같은 업무 요청의 재전송이 중복 주문을 만들지 않게 합니다.

## 복습 체크리스트

- [ ] GET·POST·PUT·PATCH를 대상 리소스에 대한 의도로 설명할 수 있다.
- [ ] 응답 상태 코드와 서버의 실제 업무 처리 여부를 구분할 수 있다.
- [ ] 멱등성이 동일 응답이나 부수 효과 제로를 뜻하지 않음을 설명할 수 있다.
- [ ] 주문 POST의 응답이 유실됐을 때 중복 방지 흐름을 설계할 수 있다.
- [ ] `Idempotency-Key` 재전송에서 동일 본문 재응답(`201`), 본문 불일치(`422`), 처리 중 중복(`409`)의 차이와 메모리 저장소의 한계를 설명할 수 있다.

## 참고 자료

- [HTTP 상태코드 ★★★](https://www.inflearn.com/courses/lecture?courseId=328823&unitId=141380)
- [HTTP 메서드: GET과 POST ★★★](https://www.inflearn.com/courses/lecture?courseId=328823&unitId=141381)
- [HTTP 메서드: PUT과 PATCH ★★★](https://www.inflearn.com/courses/lecture?courseId=328823&unitId=141382)
- [HTTP의 멱등성이 무엇인가요? ★★★](https://www.inflearn.com/courses/lecture?courseId=328823&unitId=222647)
- [HTTP 멱등성과 API 실습 ★★★](https://www.inflearn.com/courses/lecture?courseId=328823&unitId=222648)
- [RFC 9110: HTTP Semantics](https://www.rfc-editor.org/rfc/rfc9110)
- [RFC 5789: PATCH Method for HTTP](https://www.rfc-editor.org/rfc/rfc5789)
- [IETF Internet-Draft: The Idempotency-Key HTTP Header Field (-09, 2026-11-21)](https://datatracker.ietf.org/doc/html/draft-ietf-httpapi-idempotency-key-header-09)

이전: [6.2 HTTP/2와 HTTP/3 — 멀티플렉싱과 HOL의 변화](/study/network/http-2-and-http-3/) · [연재 목록](/study/network/) · 다음: [6.4 REST API — 리소스·표현·아키텍처 제약](/study/network/rest-api/)
