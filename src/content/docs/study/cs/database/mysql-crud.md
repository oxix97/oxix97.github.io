---
title: "1.4 SQL로 직접 다뤄보는 CRUD"
description: 스키마를 만들고 신청 등록부터 삭제와 롤백까지 실행합니다.
slug: study/database/mysql-crud
contentType: study
publishedAt: 2026-12-14
tags: [Database, MySQL]
series: CS 지식의 정석 - 데이터베이스
topic: Database
difficulty: beginner
sidebar:
  order: 4
---

회원과 강의의 관계를 설계했다면 실제로 신청을 등록해 보자. 민수의 신청을 취소하고 삭제까지 해 보면 두 작업이 남기는 기록의 차이를 확인할 수 있다.

## 핵심 요약

신청 한 건을 변경할 때는 회원 번호와 강의 번호를 함께 조건으로 쓴다.

## 신청 한 건으로 CRUD 실습하기

로컬 MySQL이 없다면 Docker에서 실습용 서버를 띄울 수 있다. 서버 초기화가 끝난 뒤 두 번째 명령을 실행한다. 비밀번호는 이 실습 컨테이너에서만 사용한다.

```bash
docker run --name enrollment-mysql -d -e MYSQL_ROOT_PASSWORD=lab-only mysql:8.4
docker exec -it enrollment-mysql mysql -uroot -p --default-character-set=utf8mb4
```

빈 MySQL 실습 환경에서 아래 블록을 순서대로 실행한다. 먼저 데이터베이스를 만들고 `USE`로 작업 대상을 고른다.

```sql
CREATE DATABASE enrollment_lab CHARACTER SET utf8mb4;
USE enrollment_lab;

CREATE TABLE members (
    member_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(40) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE
) ENGINE=InnoDB;

CREATE TABLE courses (
    course_id INT UNSIGNED PRIMARY KEY,
    title VARCHAR(100) NOT NULL
) ENGINE=InnoDB;

CREATE TABLE enrollments (
    member_id INT UNSIGNED NOT NULL,
    course_id INT UNSIGNED NOT NULL,
    applied_on DATE NOT NULL,
    status ENUM('active', 'cancelled') NOT NULL,
    PRIMARY KEY (member_id, course_id),
    FOREIGN KEY (member_id) REFERENCES members(member_id),
    FOREIGN KEY (course_id) REFERENCES courses(course_id)
) ENGINE=InnoDB;
```

MySQL Workbench에서 Database 메뉴의 Reverse Engineer로 이 스키마를 불러오면 외래키를 따라 신청 테이블 양쪽으로 연결선이 생긴다. 선 하나를 따라가며 어떤 열끼리 연결되는지 위의 `REFERENCES`와 대조해 볼 수 있다.

이제 회원 세 명을 등록한다. 지우는 두 강의에, 민수는 SQL에 신청한다. 수아는 아직 신청한 강의가 없다.

```sql
INSERT INTO members (name, email) VALUES
    ('지우', 'jiu@example.com'),
    ('민수', 'minsu@example.com'),
    ('수아', 'sua@example.com');

INSERT INTO courses VALUES (10, 'SQL'), (20, '네트워크');

INSERT INTO enrollments VALUES
    (1, 10, '2026-12-01', 'active'),
    (1, 20, '2026-12-02', 'active'),
    (2, 10, '2026-12-03', 'active');

SELECT MIN(applied_on), MAX(applied_on), COUNT(*) FROM enrollments;
```

첫 신청일은 12월 1일, 마지막 신청일은 3일이고 총 세 건이다. 민수가 SQL 신청을 취소했다고 하자. 회원 번호만 조건에 넣으면 민수가 다른 강의를 신청한 경우 그 신청까지 취소된다.

```sql
SELECT * FROM enrollments WHERE member_id = 2 AND course_id = 10;

UPDATE enrollments SET status = 'cancelled'
WHERE member_id = 2 AND course_id = 10;

START TRANSACTION;
DELETE FROM enrollments WHERE member_id = 2 AND course_id = 10;
SELECT COUNT(*) FROM enrollments;
ROLLBACK;
```

행을 추가하고 읽고 수정하고 삭제하는 네 작업을 CRUD라고 한다. 각각 `INSERT`, `SELECT`, `UPDATE`, `DELETE`에 해당한다. **취소와 삭제는 서로 다른 기록을 남긴다.** 취소하면 신청일이 남고 삭제하면 행 자체가 사라진다.

위 실습은 MySQL의 기본 자동 커밋 설정을 가정한다. 삭제 직후에는 두 건이 보인다. `ROLLBACK`으로 트랜잭션 안의 삭제만 되돌리면 민수의 취소 건까지 다시 세 건이다. 테이블 정의까지 지우는 `DROP TABLE`은 이 방식으로 되돌릴 수 없다.

알림 수단을 `SET`에 저장했다면 `FIND_IN_SET`으로 값이 들어 있는지 찾을 수 있다. 다음 예제의 결과는 `1`이다. 선택하지 않은 값을 찾으면 `0`이다.

```sql
SELECT FIND_IN_SET('mail', 'mail,sms') AS mail_position;
```

## 장점과 한계

트랜잭션 안에서 삭제를 시험하고 롤백할 수 있다. DROP TABLE처럼 암시적으로 커밋하는 DDL에는 같은 복구 방법을 쓸 수 없다.

## 기술면접 질문

### CRUD는 어떤 SQL에 대응하나요?

행 생성, 조회, 수정, 삭제는 각각 INSERT, SELECT, UPDATE, DELETE에 대응합니다.

### 신청 한 건만 취소하려면 어떤 조건이 필요한가요?

이 스키마의 신청은 회원 번호와 강의 번호로 식별합니다. WHERE에 두 값을 모두 지정합니다.

### DELETE와 DROP TABLE은 어떻게 다른가요?

DELETE는 행을 지웁니다. InnoDB에서 커밋하기 전이면 롤백할 수 있습니다. DROP TABLE은 테이블 정의까지 제거하며 일반 테이블에서는 암시적 커밋을 일으킵니다.

## 복습 체크리스트

- [ ] 취소 전후에 신청 행이 몇 개인지 확인한다.
- [ ] 트랜잭션에서 삭제한 뒤 롤백으로 행을 복구한다.

## 참고 자료

- [MySQL 공식 Docker 이미지](https://hub.docker.com/_/mysql)
- [MySQL의 암시적 커밋](https://dev.mysql.com/doc/refman/8.4/en/implicit-commit.html)
- MySQL 8.4의 [외래키 제약](https://dev.mysql.com/doc/refman/8.4/en/create-table-foreign-keys.html), [조인 구문](https://dev.mysql.com/doc/refman/8.4/en/join.html), [집계 함수](https://dev.mysql.com/doc/refman/8.4/en/aggregate-functions.html)
- 인프런 [데이터베이스의 기본 #4. CRUD 실습](https://www.inflearn.com/courses/lecture?courseId=328823&unitId=116102)

[이전 글 · 1.3](/study/database/relationships-keys-and-erd/) · [연재 목록](/study/database/) · [다음 글 · 1.5](/study/database/enrollment-and-joins/)
