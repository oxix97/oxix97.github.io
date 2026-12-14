---
title: "1.6 CROSS JOIN과 NATURAL JOIN의 동작 원리"
description: 가능한 모든 조합과 이름이 같은 열을 기준으로 한 조인을 비교합니다.
slug: study/database/cross-join-and-natural-join
contentType: study
publishedAt: 2026-12-14
tags: [Database, MySQL]
series: CS 지식의 정석 - 데이터베이스
topic: Database
difficulty: beginner
sidebar:
  order: 6
---

신청하지 않은 강의도 화면에 보여 주려면 회원마다 강의 목록 전체가 필요하다. 회원과 강의의 가능한 조합부터 만들어 보자.

## 핵심 요약

CROSS JOIN은 가능한 모든 행을 짝짓는다. NATURAL JOIN은 두 테이블에서 이름이 같은 열을 모두 비교한다.

실습은 [CRUD 편](/study/database/mysql-crud/)의 스키마와 데이터에서 이어간다.

## 모든 회원과 강의의 조합 만들기

미신청 강의까지 표시하려면 먼저 모든 조합이 필요하다. `CROSS JOIN`으로 회원 세 명과 강의 두 개를 조합하면 여섯 행이 나온다. 여기에 신청을 연결하면 민수의 취소와 수아의 미신청도 구별할 수 있다.

```sql
SELECT m.name, c.title, e.status
FROM members m CROSS JOIN courses c
LEFT JOIN enrollments e
  ON e.member_id = m.member_id AND e.course_id = c.course_id
ORDER BY m.member_id, c.course_id;
```

## 이름이 같은 열로 연결하기

`NATURAL JOIN`은 양쪽에 **이름이 같은 열을 모두** 비교한다. 지금은 회원과 신청에 공통으로 있는 열이 `member_id`뿐이다. 나중에 회원 테이블에도 계정 상태를 뜻하는 `status`를 추가하면 같은 SQL이 신청 상태까지 비교한다. 회원 번호만 비교할 의도라면 `JOIN ... USING (member_id)`처럼 열을 적어 두는 편이 명확하다.

| 조인 | 이 예제에서 남는 행 |
| --- | --- |
| INNER | 조건에 맞는 신청 |
| LEFT OUTER | 모든 회원과 연결된 신청 |
| RIGHT OUTER | 오른쪽에 놓은 테이블의 모든 행 |
| FULL OUTER | 일치한 행과 양쪽의 미일치 행 |
| CROSS | 회원과 강의의 모든 조합 |
| NATURAL | 이름이 같은 모든 열의 값이 일치하는 행 |

## 장점과 한계

교차 조인은 누락된 조합을 찾기 좋다. 회원이 만 명이고 강의가 천 개면 필터 적용 전 조합은 천만 개다. 자연 조인은 구문이 짧지만 공통 열이 추가되면 같은 SQL이 다른 조건으로 실행된다.

## 기술면접 질문

### CROSS JOIN의 결과 행 수는 어떻게 계산하나요?

추가 조건이 없다면 두 테이블의 행 수를 곱합니다. 회원 세 명과 강의 두 개면 여섯 행입니다.

### NATURAL JOIN에서 새 공통 열이 생기면 어떻게 되나요?

새 열도 비교 조건에 포함됩니다. 회원 번호가 같아도 추가된 상태 값이 다르면 연결되지 않을 수 있습니다.

### USING과 ON은 언제 쓰나요?

같은 이름의 열을 동등 비교할 때는 USING에 열 이름을 적을 수 있습니다. 이름이 다르거나 비교식을 직접 지정하려면 ON을 사용합니다.

## 복습 체크리스트

- [ ] 조합 여섯 행에서 취소와 미신청 건수를 센다.
- [ ] 회원에 status 열을 추가했을 때 자연 조인의 조건을 설명한다.

## 참고 자료

- MySQL 8.4의 [외래키 제약](https://dev.mysql.com/doc/refman/8.4/en/create-table-foreign-keys.html), [조인 구문](https://dev.mysql.com/doc/refman/8.4/en/join.html), [집계 함수](https://dev.mysql.com/doc/refman/8.4/en/aggregate-functions.html)
- 인프런 [데이터베이스의 기본 #7. 교차조인과 자연조인](https://www.inflearn.com/courses/lecture?courseId=328823&unitId=116103)

[이전 글 · 1.5](/study/database/enrollment-and-joins/) · [연재 목록](/study/database/)
