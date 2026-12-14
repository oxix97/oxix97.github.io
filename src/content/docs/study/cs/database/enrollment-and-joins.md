---
title: "1.5 INNER JOIN과 OUTER JOIN의 차이"
description: 신청 내역이 없는 회원을 보존하고 현재 수강 수를 집계합니다.
slug: study/database/enrollment-and-joins
contentType: study
publishedAt: 2026-12-14
tags: [Database, MySQL]
series: CS 지식의 정석 - 데이터베이스
topic: Database
difficulty: beginner
sidebar:
  order: 5
---

회원은 세 명인데 수강 현황에서는 두 명만 보인다. 신청 내역이 없는 회원까지 보여 주려면 어떤 조인을 써야 할까?

## 핵심 요약

LEFT JOIN에서 오른쪽 행을 연결할 조건은 ON에 둔다. 조건에 맞는 신청 수는 오른쪽 열을 COUNT해서 구한다.

실습은 [CRUD 편](/study/database/mysql-crud/)의 스키마와 데이터에서 이어간다.

## 신청이 없는 회원은 왜 사라질까

회원과 신청을 `INNER JOIN`하면 조건이 맞는 행끼리 짝을 짓는다. 강의 제목까지 보려면 신청의 강의 번호로 강의 테이블을 한 번 더 연결한다.

```sql
SELECT m.name, c.title, e.status
FROM members AS m
JOIN enrollments AS e ON e.member_id = m.member_id
JOIN courses AS c ON c.course_id = e.course_id
ORDER BY m.member_id, c.course_id;
```

지우의 SQL과 네트워크, 민수의 취소된 SQL이 나온다. 회원도 세 명이고 결과도 세 행이다. 하지만 지우가 두 번 나오고 수아는 한 번도 나오지 않는다. **조인 결과 한 행은 여기서 회원 한 명이 아니라 신청 한 건에 해당한다.**

현재 수강 중인 강의만 세되 세 회원 모두를 남겨 보자. 왼쪽 테이블의 행을 보존하는 `LEFT JOIN`을 쓰고, 신청을 연결할 조건에 상태를 넣는다.

```sql
SELECT m.member_id, m.name,
       COUNT(*) AS joined_rows,
       COUNT(e.course_id) AS active_courses
FROM members AS m
LEFT JOIN enrollments AS e
  ON e.member_id = m.member_id AND e.status = 'active'
GROUP BY m.member_id, m.name
ORDER BY m.member_id;
```

두 집계가 달라지는 곳은 민수와 수아다.

| 회원 번호 | 이름 | COUNT(*) | COUNT(e.course_id) |
| --- | --- | --- | --- |
| 1 | 지우 | 2 | 2 |
| 2 | 민수 | 1 | 0 |
| 3 | 수아 | 1 | 0 |

민수는 취소한 기록만 있고 수아는 신청한 적이 없다. 두 사람 모두 조건에 맞는 신청이 없어 오른쪽 열이 `NULL`인 채로 한 행씩 남는다. `COUNT(*)`는 이 행도 세고, `COUNT(e.course_id)`는 값이 없는 열을 세지 않는다.

상태 조건을 `ON`에서 빼서 `WHERE e.status = 'active'`로 옮기면 어떻게 될까? 민수는 취소 상태라서 빠진다. 수아의 상태는 `NULL`이라 비교 결과가 참이 되지 않아 빠진다. `WHERE`에 `OR e.status IS NULL`을 덧붙여도 수아만 돌아온다. 민수에게는 이미 취소 행이 연결됐기 때문이다.

## 오른쪽이나 양쪽을 보존하는 조인

`RIGHT JOIN`은 오른쪽을 보존한다. `members LEFT JOIN enrollments`의 순서를 뒤집어 `enrollments RIGHT JOIN members`로 쓰고 같은 조건을 주면 회원이 그대로 남는다.

양쪽에서 짝이 없는 행까지 필요하면 완전 외부 조인(`FULL OUTER JOIN`)을 쓴다. MySQL 8.4는 이 구문을 지원하지 않는다. 왼쪽 외부 조인 결과에 오른쪽에서만 남은 행을 `UNION ALL`로 붙이면 된다. 이 예제에서는 외래키 때문에 회원이 없는 신청이 생길 수 없어 두 번째 조회 결과가 비어 있다.

```sql
SELECT m.name, e.course_id
FROM members m LEFT JOIN enrollments e ON m.member_id = e.member_id
UNION ALL
SELECT m.name, e.course_id
FROM members m RIGHT JOIN enrollments e ON m.member_id = e.member_id
WHERE m.member_id IS NULL;
```

## 장점과 한계

집계 결과에도 한계가 있다. 민수와 수아 모두 0이라는 숫자만으로는 누가 수강을 취소했는지 알 수 없다. 취소한 회원에게만 안내를 보내려면 상태가 `cancelled`인 신청을 따로 조회해야 한다.

## 기술면접 질문

### LEFT JOIN에서 조건을 ON과 WHERE 중 어디에 두나요?

왼쪽 행을 남기면서 연결할 오른쪽 행만 제한하려면 ON에 둡니다. WHERE는 조인 결과에서 조건이 참인 행만 남깁니다. 신청 상태를 WHERE에서 비교하면 신청 내역이 없는 회원도 제외됩니다.

### 수강 수가 0인 회원에게 COUNT(*)가 1을 반환하는 이유는 무엇인가요?

왼쪽 외부 조인이 회원 행을 한 건 남기기 때문입니다. COUNT(*)는 그 행도 셉니다. 신청이 있을 때만 값이 들어오는 오른쪽 강의 번호를 COUNT에 전달하면 0을 얻습니다.

### MySQL에서 양쪽의 미일치 행을 어떻게 조회하나요?

왼쪽 외부 조인으로 일치 행과 왼쪽 미일치 행을 가져옵니다. 오른쪽 외부 조인에서는 오른쪽 미일치 행만 골라 UNION ALL로 붙입니다.

## 복습 체크리스트

- [ ] 상태 조건을 WHERE로 옮겼을 때 어떤 회원이 빠지는지 예측한다.
- [ ] 회원별 COUNT(*)와 COUNT(e.course_id)를 비교한다.

## 참고 자료

- MySQL 8.4의 [외래키 제약](https://dev.mysql.com/doc/refman/8.4/en/create-table-foreign-keys.html), [조인 구문](https://dev.mysql.com/doc/refman/8.4/en/join.html), [집계 함수](https://dev.mysql.com/doc/refman/8.4/en/aggregate-functions.html)
- 인프런 [데이터베이스의 기본 #6. 조인(내부조인, 외부조인)](https://www.inflearn.com/courses/lecture?courseId=328823&unitId=116098)

[이전 글 · 1.4](/study/database/mysql-crud/) · [연재 목록](/study/database/) · [다음 글 · 1.6](/study/database/cross-join-and-natural-join/)
