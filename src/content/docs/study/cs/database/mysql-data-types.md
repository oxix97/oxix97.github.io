---
title: "1.2 MySQL 데이터 타입은 어떻게 선택할까?"
description: 문자 수와 바이트 수, 날짜 변환, 열거형의 변경 비용을 비교합니다.
slug: study/database/mysql-data-types
contentType: study
publishedAt: 2026-12-14
tags: [Database, MySQL]
series: CS 지식의 정석 - 데이터베이스
topic: Database
difficulty: beginner
sidebar:
  order: 2
---

세 글자 강의 코드와 길이가 제각각인 제목은 모두 문자열이다. 입력 규칙과 저장 공간을 따져 보면 두 열에 맞는 타입이 달라진다.

## 핵심 요약

타입을 정하기 전에 값의 범위, 정밀도, 문자 집합과 변경 가능성을 확인한다.

## MySQL에서 열의 타입 고르기

강의 코드가 항상 영문 세 글자라면 고정 길이인 `CHAR(3)`가 어울린다. 제목은 ‘SQL’처럼 짧을 수도 있고 한 문장만큼 길 수도 있어 가변 길이인 `VARCHAR`를 쓴다.

**문자 수와 저장 바이트 수는 따로 계산한다.** MySQL에서 `VARCHAR(4)`는 최대 네 문자다. 아래 쿼리로 같은 문자열의 두 길이를 확인할 수 있다.

```sql
SELECT CHAR_LENGTH(_utf8mb4'한글'), LENGTH(_utf8mb4'한글');
```

결과는 2와 6이다. `utf8mb4`에서 한 문자는 최대 4바이트를 쓴다. `VARCHAR`는 실제 데이터에 길이 정보 1~2바이트가 더 든다. 열의 최대 바이트 길이가 255 이하면 1바이트, 그보다 크면 2바이트다. 여러 열이 MySQL의 행 크기 한도인 65,535바이트를 나눠 쓰므로 모든 열의 최대 길이를 크게 잡을 수는 없다. InnoDB에는 페이지 크기에 따른 별도 제한도 있다.

다른 열은 어떤 값을 넣고 어떻게 읽을지에 따라 고른다.

| 저장할 값 | MySQL 타입 | 선택 기준 |
| --- | --- | --- |
| 회원 번호 | `INT UNSIGNED` | 음수를 쓰지 않고 같은 4바이트로 0부터 4,294,967,295까지 표현한다 |
| 수강료 | `DECIMAL(8,2)` | 전체 8자리 중 소수부 2자리까지 정확히 저장한다 |
| 신청일 | `DATE` | 시각 없이 날짜만 남긴다 |
| 강의 시작 일시 | `DATETIME` | 입력한 날짜와 시각을 세션 시간대 변환 없이 유지한다 |
| 변경 시점 | `TIMESTAMP` | 세션 시간대에서 UTC로 변환해 저장하고 조회할 때 다시 변환한다. MySQL 8.4에서는 2038년까지의 범위에 유의한다 |
| 신청 상태 | `ENUM('active','cancelled')` | 엄격 모드에서 두 값 중 하나를 받도록 `NOT NULL`과 함께 쓴다 |
| 알림 수단 | `SET('mail','sms')` | 아무것도 고르지 않거나 여러 수단을 함께 고를 수 있다 |

`SET`에 저장한 알림 수단 중 메일을 선택한 행은 `WHERE FIND_IN_SET('mail', channels) > 0`으로 찾는다. 수단을 추가할 때마다 열 정의도 바뀐다. 운영자가 수단을 자주 추가하거나 수단별 동의 시각까지 기록한다면 별도 테이블에 한 행씩 두는 편이 낫다.

긴 강의 소개는 문자 데이터인 `TEXT`, 표지 이미지의 원본 바이트는 이진 데이터인 `BLOB`에 담을 수 있다. 일반 B-tree 인덱스를 이 두 타입에 만들 때는 앞부분을 얼마나 색인할지 지정한다. 예를 들어 `INDEX (description(50))`은 소개의 앞 50문자를 색인한다.

`TEXT`라고 해서 항상 행 밖에 저장되지는 않는다. InnoDB의 `DYNAMIC` 행 형식에서는 페이지 크기와 행 전체 길이에 따라 긴 `VARCHAR`도 별도 페이지에 저장할 수 있다. 표지를 S3 같은 객체 저장소에 두고 DB에는 파일 키만 남기면 DB 백업에서 이미지 본문을 덜어낼 수 있다. 대신 강의를 삭제할 때 파일을 언제 지울지도 정해야 한다.

## 장점과 한계

ENUM과 SET은 가능한 값을 열 정의에서 확인할 수 있다. 선택지가 자주 바뀌면 참조 테이블을 두어 값 추가를 데이터 변경으로 처리할 수 있다.

## 기술면접 질문

### VARCHAR(4)에 한글 네 글자가 들어가나요?

utf8mb4에서 네 글자를 저장할 수 있습니다. 괄호의 숫자는 문자 수이고 저장 바이트는 문자에 따라 달라집니다.

### DATETIME과 TIMESTAMP의 시간대 처리는 어떻게 다른가요?

DATETIME은 입력한 날짜와 시각을 유지합니다. TIMESTAMP는 세션 시간대에서 UTC로 변환해 저장하고 조회할 때 다시 변환합니다.

### ENUM과 SET은 각각 언제 쓰나요?

ENUM은 정의된 값 중 하나를 고를 때 쓰고 SET은 여러 값을 함께 고를 때 씁니다. 선택지가 자주 바뀌면 별도 테이블도 고려합니다.

## 복습 체크리스트

- [ ] 한글의 문자 수와 바이트 수를 SQL로 비교한다.
- [ ] 강의 소개, 수강료, 변경 시점의 타입을 골라 이유를 설명한다.

## 참고 자료

- MySQL 8.4의 [문자열 타입](https://dev.mysql.com/doc/refman/8.4/en/char.html), [타입별 저장 공간](https://dev.mysql.com/doc/refman/8.4/en/storage-requirements.html), [행 크기 제한](https://dev.mysql.com/doc/refman/8.4/en/column-count-limit.html), [InnoDB 행 형식](https://dev.mysql.com/doc/refman/8.4/en/innodb-row-format.html)
- MySQL 8.4의 [날짜와 시간](https://dev.mysql.com/doc/refman/8.4/en/datetime.html), [BLOB과 TEXT](https://dev.mysql.com/doc/refman/8.4/en/blob.html), [ENUM](https://dev.mysql.com/doc/refman/8.4/en/enum.html), [SET](https://dev.mysql.com/doc/refman/8.4/en/set.html)
- 인프런 [데이터베이스의 기본 #2-1. 필드, 레코드, 타입](https://www.inflearn.com/courses/lecture?courseId=328823&unitId=120052)
- 인프런 [데이터베이스의 기본 #2-2. CHAR와 VARCHAR의 차이](https://www.inflearn.com/courses/lecture?courseId=328823&unitId=120053)
- 인프런 [데이터베이스의 기본 #2-3. TEXT와 BLOB](https://www.inflearn.com/courses/lecture?courseId=328823&unitId=120143)
- 인프런 [데이터베이스의 기본 #2-4. ENUM과 SET](https://www.inflearn.com/courses/lecture?courseId=328823&unitId=120141)

[이전 글 · 1.1](/study/database/database-fundamentals/) · [연재 목록](/study/database/) · [다음 글 · 1.3](/study/database/relationships-keys-and-erd/)
