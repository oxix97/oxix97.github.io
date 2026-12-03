---
title: CS 지식의 정석 - 네트워크
description: 네트워크 기초부터 HTTP·웹 보안·대규모 트래픽 대응까지 11개 주제 26편으로 복습합니다.
slug: study/network
contentType: page
sidebar:
  order: 1
---

Inflearn `CS 지식의 정석` 네트워크 섹션을 11개 주제 26편으로 묶어 정리했다. 네트워크 기초와 계층 구조에서 시작해 IP·라우팅, 장치·LAN, HTTP·브라우저, 인증·웹 보안, 대규모 트래픽 대응으로 이어진다.
각 글을 읽은 뒤에는 핵심 질문에 자료 없이 답하고, 막힌 부분의 흐름과 적용 조건을 다시 확인한다.

## 읽는 순서

### 1. 네트워크 기초

- [1.1 네트워크와 성능 지표 — 트래픽·처리량·대역폭·RTT](./network-performance-metrics/)
- [1.2 네트워크 토폴로지와 병목](./topology-and-bottlenecks/)
- [1.3 네트워크 분류 — 유니캐스트부터 WAN까지](./network-classification/)

### 2. TCP/IP 및 OSI 계층

- [2.1 TCP/IP 4계층과 캡슐화 — PDU와 OSI 7계층](./tcp-ip-layers-and-encapsulation/)
- [2.2 TCP와 UDP — 신뢰성·체크섬·CRC](./tcp-udp-checksums-crc/)
- [2.3 MTU·MSS·PMTUD와 네이글 알고리즘](./mtu-mss-pmtud-nagle/)
- [2.4 TCP 연결 생명주기 — 3-way에서 TIME_WAIT까지](./tcp-connection-lifecycle/)

### 3. IP 주소 체계 및 라우팅

- [3.1 라우팅과 라우팅 테이블 — 최장 프리픽스 일치](./routing-and-routing-table/)
- [3.2 IP·MAC 주소와 ARP·RARP](./ip-mac-arp-rarp/)
- [3.3 IPv4와 IPv6 주소 표현 — 이진수부터 헤더 차이까지](./ipv4-ipv6-addressing/)
- [3.4 클래스풀·CIDR·서브네팅과 NAT](./classful-cidr-subnetting-nat/)

### 4. 네트워크 장치

- [4.1 계층별 네트워크 장치와 이더넷 — 스위치·라우터·로드밸런서](./network-devices-and-ethernet/)

### 5. 유선 및 무선 네트워크

- [5.1 유선 LAN과 Wi-Fi — 케이블·CSMA/CD·CSMA/CA·주파수](./wired-lan-and-wifi/)

### 6. HTTP 및 REST API

- [6.1 HTTP 메시지와 HTTP/1.x — 헤더·지속 연결·HOL](./http-messages-and-http-1/)
- [6.2 HTTP/2와 HTTP/3 — 멀티플렉싱과 HOL의 변화](./http-2-and-http-3/)
- [6.3 HTTP 메서드·상태 코드와 멱등성](./http-methods-status-and-idempotency/)
- [6.4 REST API — 리소스·표현·아키텍처 제약](./rest-api/)

### 7. DNS 및 브라우저 동작

- [7.1 브라우저 렌더링 — HTML에서 화면까지](./browser-rendering/)
- [7.2 주소 입력부터 화면까지 — DNS 조회·연결·렌더링](./url-to-screen/)

### 8. 브라우저 저장소 및 캐싱

- [8.1 브라우저 저장소와 캐시 — 로컬스토리지·세션스토리지·쿠키](./browser-storage-and-cookies/)

### 9. 인증 및 인가

- [9.1 세션 인증과 토큰 인증 — Access·Refresh Token 비교](./session-vs-token-authentication/)

### 10. 네트워크 및 웹 보안

- [10.1 HTTPS 암호화와 인증서 — 기밀성·키 합의·서버 인증](./https-cryptography-and-certificates/)
- [10.2 TLS 1.3 핸드셰이크 — 키 파생과 0-RTT](./https-tls-1-3-handshake/)
- [10.3 브라우저 보안 경계 — CORS·XSS·CSRF](./browser-security-boundaries/)

### 11. 대규모 트래픽 대응

- [11.1 서버 과부하 진단과 완화 — 모니터링·캐시·블랙스완 대비](./traffic-overload-and-bottlenecks/)
- [11.2 서킷 브레이커와 장애 격리 — 연쇄 장애와 Resilience4j](./circuit-breaker-and-failure-isolation/)

7.2 글에서 앞선 전송·라우팅·HTTP와 브라우저 렌더링을 하나의 요청 경로로 묶어 점검하고, 이후 저장소·인증·웹 보안과 대규모 트래픽 대응으로 확장한다.

[CS 학습 영역으로 돌아가기](/study/cs/)
