# [졸업프로젝트] 백엔드 API 명세서 v0.2


> 본 문서는 프론트엔드 ↔ 백엔드 API와 백엔드 ↔ AI 서버 내부 API를 정의한다.
> 현재 구현 방향은 Spring Boot, MySQL, Redis, 세션 인증, 비동기 추천 계산, SSE 실시간 상태 반영을 기준으로 한다.

---

# 1. 시스템 구성

```text
Frontend (React)
    │
    │ REST / SSE
    ▼
Backend (Spring Boot)
    │
    ├── MySQL
    ├── Redis
    ├── Kakao Login / Place / Route API
    │
    └── AI Server (FastAPI)
            │
            └── LLM API
```

- 프론트엔드는 AI 서버를 직접 호출하지 않는다.
- 카카오 길찾기 및 장소 검색 API는 백엔드가 호출한다.
- AI 서버는 외부에 공개하지 않고 내부 네트워크에서 백엔드만 호출한다.
- AI 서버의 오프라인 학습 기능인 거점 클러스터링과 선호 학습은 서비스 요청 중 실행하지 않는다.
- 추천 요청 시 백엔드는 AI 서버를 기본적으로 2회 호출한다.
  1. 후보 거점 추리기
  2. 점수 계산 및 Top 3 선정

---

# 2. 공통 규칙

## 2.1 Base URL

프론트엔드 ↔ 백엔드

```text
/api/v1
```

백엔드 ↔ AI 서버

```text
/ai/v1
```

---

## 2.2 Content-Type

일반 REST 요청 및 응답

```http
Content-Type: application/json
```

SSE

```http
Accept: text/event-stream
```

---

## 2.3 인증 방식

회원 인증은 서버 세션 방식을 사용한다.

```text
Spring Security
+
Spring Session
+
Redis
```

로그인 성공 시 서버는 세션을 생성하고 브라우저에 쿠키를 발급한다.

예시:

```http
Set-Cookie: SESSION=<session-id>; HttpOnly; Secure; SameSite=Lax
```

카카오 Access Token 자체를 프론트엔드에 전달하지 않는다.

비회원 참여자는 서버가 발급한 식별 정보를 브라우저와 연결하여 관리한다. 구체적인 저장 방식은 구현 시 확정하되, 추측하기 어려운 무작위 식별자를 사용한다.

---

## 2.4 날짜/시간

ISO 8601 형식을 사용한다.

```text
2026-11-06T19:00:00+09:00
```

약속 시간은 도착 시각 기준이다.

---

## 2.5 좌표

WGS84 위도/경도를 사용한다.

```json
{
  "lat": 37.5404,
  "lng": 127.0692
}
```

---

## 2.6 공통 성공 응답

리소스 단건 조회는 해당 객체를 바로 반환한다.

```json
{
  "meeting_id": 101,
  "status": "WAITING"
}
```

---

## 2.7 공통 오류 응답

```json
{
  "error_code": "INVALID_REQUEST",
  "message": "잘못된 요청입니다."
}
```

### HTTP Status

| Status | 의미 |
|---|---|
| 200 | 정상 처리 |
| 201 | 리소스 생성 |
| 202 | 비동기 작업 접수 |
| 204 | 정상 처리, 응답 Body 없음 |
| 400 | 잘못된 요청 |
| 401 | 인증 필요 |
| 403 | 권한 없음 |
| 404 | 리소스 없음 |
| 409 | 현재 상태와 요청 충돌 |
| 422 | 입력값 검증 실패 |
| 429 | 요청 횟수 제한 |
| 500 | 서버 오류 |
| 502 | 외부 API 또는 AI 서버 오류 |
| 504 | 외부 API 또는 AI 서버 Timeout |

### 주요 error_code 예시

| error_code | 설명 |
|---|---|
| INVALID_REQUEST | 잘못된 요청 |
| INVALID_EMAIL_FORMAT | 이메일 형식 오류 |
| EMAIL_ALREADY_EXISTS | 이메일 중복 |
| INVALID_CREDENTIALS | 로그인 정보 불일치 |
| ACCOUNT_LOCKED | 로그인 실패 누적으로 계정 잠금 |
| UNAUTHORIZED | 인증 필요 |
| FORBIDDEN | 접근 권한 없음 |
| MEETING_NOT_FOUND | 약속방 없음 |
| MEETING_FULL | 약속방 정원 초과 |
| MEETING_ALREADY_CONFIRMED | 이미 확정된 약속 |
| MEETING_EXPIRED | 만료된 약속 |
| INVALID_MEETING_STATE | 현재 약속방 상태에서 수행할 수 없는 요청 |
| DUPLICATE_NICKNAME | 동일 약속방 내 닉네임 중복 |
| NOT_ENOUGH_PARTICIPANTS | 계산 가능한 참여자가 2명 미만 |
| CALCULATION_ALREADY_RUNNING | 추천 계산 진행 중 |
| CALCULATION_FAILED | 추천 계산 실패 |
| NO_AVAILABLE_CANDIDATE | 평가 가능한 후보가 없음 |
| AI_SERVER_ERROR | AI 서버 오류 |
| AI_SERVER_TIMEOUT | AI 서버 응답 시간 초과 |
| ROUTE_API_ERROR | 길찾기 API 오류 |
| PLACE_API_ERROR | 장소 검색 API 오류 |

---

# 3. Enum 정의

## 3.1 MeetingStatus

```text
WAITING
CALCULATING
RESULT
CONFIRMED
PAST
EXPIRED
```

의미:

| 값 | 설명 |
|---|---|
| WAITING | 참여 및 출발지 입력 대기 |
| CALCULATING | 추천 계산 중 |
| RESULT | 추천 결과 확인 가능 |
| CONFIRMED | 최종 장소 확정 |
| PAST | 약속 시각 경과 |
| EXPIRED | 약속 시각 + 30일 경과 |

계산 실패 시 `WAITING`으로 복귀한다.

확정 취소 시 `RESULT`로 복귀한다.

---

## 3.2 CalculationStatus

```text
PENDING
RUNNING
COMPLETED
FAILED
```

---

## 3.3 CalculationStage

백엔드 내부 단계:

```text
CHECKING_ORIGINS
SELECTING_CANDIDATES
CALCULATING_ROUTES
RANKING
COMPLETED
FAILED
```

프론트 표시 3단계와의 매핑:

| 화면 표시 | 내부 단계 |
|---|---|
| 출발지 N곳 확인 | CHECKING_ORIGINS |
| 후보 장소까지 경로 계산 | SELECTING_CANDIDATES, CALCULATING_ROUTES |
| 공평한 순서로 순위 매기기 | RANKING |

---

## 3.4 Purpose

```text
MEAL
CAFE
DRINK
STUDY
ACTIVITY
ANY
```

UI 표시 예시:

| 값 | 표시 |
|---|---|
| MEAL | 식사 |
| CAFE | 카페 |
| DRINK | 술자리 |
| STUDY | 스터디 |
| ACTIVITY | 놀거리 |
| ANY | 상관없음 |

`ANY`는 다른 목적과 동시에 선택할 수 없다.

---

# 4. 인증 API

## 4.1 이메일 중복 확인

```http
GET /api/v1/auth/email-availability?email=user@example.com
```

### Response

```json
{
  "email": "user@example.com",
  "available": true
}
```

---

## 4.2 회원가입

```http
POST /api/v1/auth/signup
```

### Request

```json
{
  "nickname": "효진",
  "email": "user@example.com",
  "password": "password123",
  "password_confirm": "password123",
  "agreements": {
    "terms": true,
    "privacy": true,
    "location": false
  }
}
```

### Validation

- 닉네임: 2~10자
- 비밀번호: 최소 8자, 영문 + 숫자 포함
- 이메일 중복 불가
- 필수 약관 동의 필요

### Response

```http
201 Created
```

```json
{
  "user_id": 12,
  "nickname": "효진",
  "email": "user@example.com",
  "onboarding_required": true
}
```

---

## 4.3 이메일 로그인

```http
POST /api/v1/auth/login
```

### Request

```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

### Response

```json
{
  "user_id": 12,
  "nickname": "효진",
  "login_type": "EMAIL",
  "onboarding_required": false
}
```

- 로그인 실패 5회 이상 시 10분 잠금 처리한다.
- 로그인 실패 메시지는 이메일 존재 여부가 노출되지 않도록 통일한다.

---

## 4.4 카카오 로그인 시작

```http
GET /oauth2/authorization/kakao
```

Spring Security OAuth2 Client를 통해 카카오 인증 페이지로 Redirect한다.

---

## 4.5 카카오 로그인 Callback

```http
GET /login/oauth2/code/kakao
```

처리 흐름:

```text
Kakao Authorization Code
        ↓
Backend
        ↓
Kakao Token 발급
        ↓
사용자 정보 조회
        ↓
기존 회원 확인
        ↓
최초 로그인 시 회원 생성 및 약관 처리
        ↓
Redis Session 생성
        ↓
Frontend Redirect
```

> Callback URI는 Spring Security 설정에 따라 최종 확정한다.

---

## 4.6 현재 로그인 사용자 조회

```http
GET /api/v1/auth/me
```

### Response - 로그인 상태

```json
{
  "authenticated": true,
  "user": {
    "user_id": 12,
    "nickname": "효진",
    "email": "user@example.com",
    "login_type": "KAKAO"
  }
}
```

### Response - 비로그인 상태

```json
{
  "authenticated": false,
  "user": null
}
```

---

## 4.7 로그아웃

```http
POST /api/v1/auth/logout
```

### Response

```http
204 No Content
```

---

## 4.8 비밀번호 재설정 요청

```http
POST /api/v1/auth/password-reset/request
```

### Request

```json
{
  "email": "user@example.com"
}
```

### Response

```json
{
  "message": "입력한 이메일이 가입되어 있다면 비밀번호 재설정 메일을 전송합니다."
}
```

가입 여부가 외부에 노출되지 않도록 동일한 응답을 사용한다.

---

## 4.9 비밀번호 재설정

```http
POST /api/v1/auth/password-reset/confirm
```

### Request

```json
{
  "token": "reset-token",
  "new_password": "newPassword123",
  "new_password_confirm": "newPassword123"
}
```

### Response

```http
204 No Content
```

---

# 5. 회원 API

## 5.1 내 정보 조회

```http
GET /api/v1/users/me
```

### Response

```json
{
  "user_id": 12,
  "nickname": "효진",
  "email": "user@example.com",
  "login_type": "EMAIL"
}
```

---

## 5.2 내 정보 수정

```http
PATCH /api/v1/users/me
```

### Request

```json
{
  "nickname": "새닉네임"
}
```

### Response

```json
{
  "user_id": 12,
  "nickname": "새닉네임"
}
```

---

## 5.3 비밀번호 변경

이메일 로그인 회원만 사용할 수 있다.

```http
PATCH /api/v1/users/me/password
```

### Request

```json
{
  "current_password": "password123",
  "new_password": "newPassword123",
  "new_password_confirm": "newPassword123"
}
```

### Response

```http
204 No Content
```

---

## 5.4 회원 탈퇴

```http
DELETE /api/v1/users/me
```

### Response

```http
204 No Content
```

정책:

- 방장으로 있는 진행 중 약속방은 함께 삭제한다.
- 참여자로 들어간 약속방에서는 탈퇴한 사용자로 표시한다.
- 기본 출발지는 즉시 파기한다.

---

# 6. 기본 출발지 API

회원만 사용한다.

## 6.1 기본 출발지 목록 조회

```http
GET /api/v1/users/me/origins
```

### Response

```json
{
  "origins": [
    {
      "origin_id": 1,
      "label": "HOME",
      "place_name": "건대입구역",
      "address": "서울특별시 광진구 ...",
      "lat": 37.5404,
      "lng": 127.0692,
      "is_default": true
    }
  ]
}
```

---

## 6.2 기본 출발지 등록

```http
POST /api/v1/users/me/origins
```

### Request

```json
{
  "label": "HOME",
  "place_name": "건대입구역",
  "address": "서울특별시 광진구 ...",
  "lat": 37.5404,
  "lng": 127.0692,
  "is_default": true
}
```

### Response

```http
201 Created
```

```json
{
  "origin_id": 1
}
```

라벨:

```text
HOME
WORK
SCHOOL
```

---

## 6.3 기본 출발지 수정

```http
PUT /api/v1/users/me/origins/{originId}
```

---

## 6.4 기본 출발지 삭제

```http
DELETE /api/v1/users/me/origins/{originId}
```

### Response

```http
204 No Content
```

---

# 7. 장소 검색 API

카카오 장소 검색 API를 백엔드에서 Proxy하는 방식의 초안이다.

## 7.1 장소 자동완성 검색

```http
GET /api/v1/places/search?query=건대입구
```

### Response

```json
{
  "places": [
    {
      "place_id": "kakao_123456",
      "place_name": "건대입구역",
      "category_name": "지하철역",
      "road_address": "서울특별시 광진구 ...",
      "address": "서울특별시 광진구 ...",
      "lat": 37.5404,
      "lng": 127.0692
    }
  ]
}
```

> 프론트가 Kakao SDK를 직접 사용해 장소 검색까지 처리하기로 결정할 경우 이 API는 제거할 수 있다.

---

# 8. 약속방 API

## 8.1 약속방 생성

회원만 가능하다.

```http
POST /api/v1/meetings
```

### Request

```json
{
  "name": "금요일 저녁 약속",
  "capacity": 4,
  "meeting_at": "2026-11-06T19:00:00+09:00",
  "purposes": [
    "MEAL",
    "DRINK"
  ]
}
```

### Validation

- 참여 인원 2~10명
- 약속 이름 최대 20자
- 이름이 비어 있으면 `M월 D일 약속` 형식으로 자동 생성
- 약속 시각은 현재 시각 이후
- `ANY`는 다른 목적과 함께 선택 불가

### Response

```http
201 Created
```

```json
{
  "meeting_id": 101,
  "name": "금요일 저녁 약속",
  "status": "WAITING",
  "invite_code": "7KD2Q",
  "invite_url": "/r/7KD2Q"
}
```

방장은 생성 직후 참여자에도 포함된다.

---

## 8.2 약속방 상세 조회

해당 약속방 참여자만 가능하다. 확정/지난 약속의 공개 결과 링크는 별도 API를 사용한다.

```http
GET /api/v1/meetings/{meetingId}
```

### Response

```json
{
  "meeting_id": 101,
  "name": "금요일 저녁 약속",
  "meeting_at": "2026-11-06T19:00:00+09:00",
  "purposes": [
    "MEAL",
    "DRINK"
  ],
  "capacity": 4,
  "status": "WAITING",
  "host_participant_id": 201,
  "participant_count": 2,
  "origin_completed_count": 1,
  "needs_recalculation": false,
  "participants": [
    {
      "participant_id": 201,
      "label": "A",
      "nickname": "효진",
      "is_host": true,
      "origin_status": "COMPLETED"
    },
    {
      "participant_id": 202,
      "label": "B",
      "nickname": "친구1",
      "is_host": false,
      "origin_status": "PENDING"
    }
  ]
}
```

---

## 8.3 약속 정보 수정

방장만 가능하다.

```http
PATCH /api/v1/meetings/{meetingId}
```

### Request

필요한 필드만 전달한다.

```json
{
  "name": "건대 저녁 약속",
  "capacity": 5,
  "meeting_at": "2026-11-06T20:00:00+09:00",
  "purposes": [
    "MEAL"
  ]
}
```

### 정책

- 현재 참여 인원보다 capacity를 작게 변경할 수 없다.
- RESULT 상태에서 일시/목적을 변경하면 `needs_recalculation=true`.
- CONFIRMED 상태에서는 이름만 수정 가능하다.

---

## 8.4 약속방 삭제

방장만 가능하다.

```http
DELETE /api/v1/meetings/{meetingId}
```

### Response

```http
204 No Content
```

삭제 시 참여자 출발지와 비회원 닉네임을 즉시 파기한다.

---

# 9. 초대 API

## 9.1 초대 정보 조회

로그인 없이 접근 가능하다.

```http
GET /api/v1/invitations/{inviteCode}
```

### Response

```json
{
  "meeting_id": 101,
  "meeting_name": "금요일 저녁 약속",
  "host_nickname": "효진",
  "meeting_at": "2026-11-06T19:00:00+09:00",
  "purposes": [
    "MEAL"
  ],
  "participant_count": 2,
  "capacity": 4,
  "status": "WAITING",
  "already_joined": false,
  "can_join": true
}
```

---

## 9.2 비회원 참여

```http
POST /api/v1/invitations/{inviteCode}/participants/guest
```

### Request

```json
{
  "nickname": "친구1"
}
```

### Response

```http
201 Created
```

```json
{
  "meeting_id": 101,
  "participant_id": 202,
  "nickname": "친구1"
}
```

규칙:

- 닉네임 2~10자
- 같은 방 안에서 닉네임 중복 불가
- 정원 초과 시 참여 불가
- 확정/지난 약속/만료 약속에는 신규 참여 불가

---

## 9.3 로그인 회원 참여

```http
POST /api/v1/invitations/{inviteCode}/participants/user
```

### Response

```http
201 Created
```

```json
{
  "meeting_id": 101,
  "participant_id": 203,
  "nickname": "회원닉네임",
  "default_origin_applied": true
}
```

회원 기본 출발지가 존재하면 자동 적용할 수 있다.

---

# 10. 참여자 API

## 10.1 참여 현황 조회

```http
GET /api/v1/meetings/{meetingId}/participants
```

### Response

```json
{
  "capacity": 4,
  "participant_count": 2,
  "origin_completed_count": 1,
  "participants": [
    {
      "participant_id": 201,
      "label": "A",
      "nickname": "효진",
      "is_host": true,
      "origin_status": "COMPLETED"
    },
    {
      "participant_id": 202,
      "label": "B",
      "nickname": "친구1",
      "is_host": false,
      "origin_status": "PENDING"
    }
  ]
}
```

---

## 10.2 참여자 내보내기

방장만 가능하다.

```http
DELETE /api/v1/meetings/{meetingId}/participants/{participantId}
```

### Response

```http
204 No Content
```

정책:

- 방장 본인은 내보낼 수 없다.
- CONFIRMED 상태에서는 사용할 수 없다.
- 내보낸 참여자의 출발지를 즉시 삭제한다.

---

# 11. 참여자 출발지 API

## 11.1 내 출발지 조회

```http
GET /api/v1/meetings/{meetingId}/participants/me/origin
```

### Response

```json
{
  "place_name": "건국대학교",
  "address": "서울특별시 광진구 능동로 120",
  "lat": 37.5423,
  "lng": 127.0759
}
```

---

## 11.2 내 출발지 등록/수정

```http
PUT /api/v1/meetings/{meetingId}/participants/me/origin
```

### Request

```json
{
  "place_name": "건국대학교",
  "address": "서울특별시 광진구 능동로 120",
  "lat": 37.5423,
  "lng": 127.0759
}
```

### Response

```json
{
  "participant_id": 201,
  "origin_status": "COMPLETED",
  "needs_recalculation": true
}
```

수정 가능 상태:

```text
WAITING
RESULT
```

수정 불가 상태:

```text
CALCULATING
CONFIRMED
PAST
EXPIRED
```

RESULT 상태에서 변경되면 재계산이 필요하다는 플래그를 반환한다.

---

# 12. SSE 실시간 이벤트 API

약속방에 들어온 클라이언트는 하나의 SSE 연결을 유지한다.

## 12.1 Event Stream 연결

```http
GET /api/v1/meetings/{meetingId}/events
Accept: text/event-stream
```

접근 조건:

- 해당 약속방 참여자여야 한다.
- 회원/비회원 모두 가능하다.
- 서버는 연결 시 참여자 권한을 검증한다.

---

## 12.2 Event 종류

| event | 설명 |
|---|---|
| PARTICIPANT_JOINED | 새로운 참여자 입장 |
| PARTICIPANT_REMOVED | 참여자 내보내기 |
| ORIGIN_UPDATED | 출발지 입력/수정 |
| MEETING_UPDATED | 약속 정보 수정 |
| CALCULATION_STARTED | 계산 시작 |
| CALCULATION_PROGRESS | 계산 단계 변경 |
| CALCULATION_COMPLETED | 계산 완료 |
| CALCULATION_FAILED | 계산 실패 |
| MEETING_CONFIRMED | 최종 장소 확정 |
| CONFIRMATION_CANCELLED | 확정 취소 |
| MEETING_DELETED | 약속방 삭제 |

---

## 12.3 계산 진행 Event 예시

```text
event: CALCULATION_PROGRESS
data: {
  "meeting_id": 101,
  "calculation_id": "calc_101_003",
  "stage": "CALCULATING_ROUTES"
}
```

---

## 12.4 계산 완료 Event 예시

```text
event: CALCULATION_COMPLETED
data: {
  "meeting_id": 101,
  "calculation_id": "calc_101_003"
}
```

SSE에는 추천 결과 전체를 넣지 않는다.

프론트엔드는 완료 이벤트 수신 후 다음 API로 최신 결과를 조회한다.

```http
GET /api/v1/meetings/{meetingId}/recommendations
```

---

# 13. 추천 계산 API

추천 계산은 외부 API 호출과 AI 호출이 포함되므로 비동기로 처리한다.

## 13.1 추천 계산 시작

방장만 가능하다.

```http
POST /api/v1/meetings/{meetingId}/calculations
```

### Request

미입력 참여자를 제외하고 계산할지 프론트에서 확인한 후 전달한다.

```json
{
  "exclude_incomplete_participants": true
}
```

### Validation

- 방장 여부
- 현재 MeetingStatus가 WAITING 또는 RESULT인지
- 출발지 입력 완료 참여자가 2명 이상인지
- 이미 계산 진행 중인지
- 확정된 약속인지

### Response

```http
202 Accepted
```

```json
{
  "calculation_id": "calc_101_003",
  "meeting_id": 101,
  "status": "RUNNING",
  "stage": "CHECKING_ORIGINS"
}
```

---

## 13.2 추천 계산 처리 순서

```text
1. 방장 권한 확인
2. 약속방 상태 확인
3. 계산 대상 참여자 확정
4. calculation_id 생성
5. MeetingStatus = CALCULATING
6. AI 후보 거점 추리기 호출
7. 후보 거점 × 참여자 길찾기 병렬 호출
8. AI 점수 계산 요청
9. Top 3 결과 저장
10. MeetingStatus = RESULT
11. SSE CALCULATION_COMPLETED 전송
```

`calculation_id`는 동일 약속방의 재계산을 구분하기 위해 사용한다.

이전 계산보다 새로운 계산이 시작된 경우, 늦게 도착한 이전 계산 결과가 최신 결과를 덮어쓰지 않도록 `calculation_id`를 검증한다.

---

## 13.3 계산 상태 조회

SSE 장애 시 fallback polling 용도로 사용할 수 있다.

```http
GET /api/v1/meetings/{meetingId}/calculations/{calculationId}
```

### Response

```json
{
  "calculation_id": "calc_101_003",
  "meeting_id": 101,
  "status": "RUNNING",
  "stage": "CALCULATING_ROUTES",
  "message": "후보 장소까지의 경로를 계산하고 있습니다."
}
```

### 실패 예시

```json
{
  "calculation_id": "calc_101_003",
  "meeting_id": 101,
  "status": "FAILED",
  "stage": "FAILED",
  "error_code": "NO_AVAILABLE_CANDIDATE",
  "message": "계산 가능한 후보 장소가 없습니다."
}
```

계산 실패 시 MeetingStatus는 WAITING으로 복귀한다.

---

# 14. 추천 결과 API

## 14.1 추천 결과 조회

해당 약속방 참여자는 모두 조회 가능하다.

```http
GET /api/v1/meetings/{meetingId}/recommendations
```

### Response

```json
{
  "meeting_id": 101,
  "calculation_id": "calc_101_003",
  "status": "RESULT",
  "algorithm_version": "v1.0",
  "weights_version": "w-v1.1",
  "recommendations": [
    {
      "rank": 1,
      "candidate_id": "hub_kondae",
      "place_name": "건대입구역",
      "hub_type": "대학가형",
      "lat": 37.5404,
      "lng": 127.0692,
      "label_type": "fairest",
      "label": "이동 부담이 가장 공평한 곳",
      "metrics": {
        "avg_total_time_min": 35.5,
        "max_gap_min": 5.0,
        "avg_transfer_count": 0.5
      },
      "participant_times": [
        {
          "participant_id": 201,
          "label": "A",
          "total_time_min": 38.0,
          "perceived_time_min": 57.0
        },
        {
          "participant_id": 202,
          "label": "B",
          "total_time_min": 33.0,
          "perceived_time_min": 39.0
        }
      ],
      "reason": "두 참여자의 이동 부담이 비교적 고르게 분포한 후보입니다.",
      "reason_source": "template"
    }
  ]
}
```

주의:

- 화면 표시용 Top 3 결과와 지표만 저장한다.
- 카카오 길찾기 원본 전체 응답 및 구간 상세는 저장하지 않는다.
- `scores`와 같은 내부 AI 점수는 프론트에 노출하지 않아도 된다.

---

# 15. 경로 상세 API

경로 상세는 저장된 카카오 원본 응답을 재사용하지 않고 사용자가 탭을 열 때 다시 조회한다.

## 15.1 후보별 참여자 경로 상세 조회

```http
GET /api/v1/meetings/{meetingId}/recommendations/{candidateId}/routes
```

### Response

```json
{
  "candidate_id": "hub_kondae",
  "place_name": "건대입구역",
  "routes": [
    {
      "participant_id": 201,
      "label": "A",
      "total_time_min": 38,
      "walking_time_min": 8,
      "transfer_count": 1,
      "fare": 1550,
      "recommended_departure_at": "2026-11-06T18:22:00+09:00",
      "segments": [
        {
          "type": "WALK",
          "duration_min": 5
        },
        {
          "type": "SUBWAY",
          "line": "2호선",
          "from": "강남역",
          "to": "건대입구역",
          "duration_min": 25
        },
        {
          "type": "WALK",
          "duration_min": 8
        }
      ]
    }
  ]
}
```

> 실제 카카오 길찾기 응답의 필드명과 구조를 확인한 뒤 DTO를 최종 확정한다.

---

# 16. 주변 장소 API

추천 후보 역 기준 주변 장소를 실시간 조회한다.

## 16.1 주변 장소 조회

```http
GET /api/v1/meetings/{meetingId}/recommendations/{candidateId}/nearby
```

### Query Parameter

| 파라미터 | 설명 |
|---|---|
| category | RESTAURANT / CAFE / ACTIVITY |
| sort | DISTANCE 등 |
| page | 페이지 |
| size | 페이지 크기 |

예시:

```http
GET /api/v1/meetings/101/recommendations/hub_kondae/nearby?category=RESTAURANT&sort=DISTANCE
```

### Response

```json
{
  "candidate_id": "hub_kondae",
  "category": "RESTAURANT",
  "total_count": 20,
  "places": [
    {
      "place_id": "kakao_123456",
      "name": "OO식당",
      "category_name": "한식",
      "distance_m": 220,
      "walking_time_min": 3,
      "reason": "모임 목적 '식사'와 잘 맞아요.",
      "place_url": "https://..."
    }
  ]
}
```

장소 카드 추천 사유는 AI 서버가 아니라 규칙 기반으로 생성한다.

---

# 17. 장소 확정 API

## 17.1 최종 장소 확정

방장만 가능하다.

```http
POST /api/v1/meetings/{meetingId}/confirmation
```

### Request

```json
{
  "candidate_id": "hub_kondae"
}
```

### Validation

- MeetingStatus가 RESULT인지
- candidate_id가 현재 최신 calculation의 Top 3 중 하나인지
- 방장인지

### Response

```json
{
  "meeting_id": 101,
  "status": "CONFIRMED",
  "confirmed_candidate": {
    "candidate_id": "hub_kondae",
    "place_name": "건대입구역",
    "rank": 1
  }
}
```

확정 시:

1. 약속 상태를 CONFIRMED로 변경
2. 최종 확정 장소 저장
3. 재학습용 확정 기록 저장
4. `MEETING_CONFIRMED` SSE 전송

---

## 17.2 확정 취소

방장만 가능하며 약속 시각 전까지만 가능하다.

```http
DELETE /api/v1/meetings/{meetingId}/confirmation
```

### Response

```json
{
  "meeting_id": 101,
  "status": "RESULT"
}
```

확정 취소 시:

- 기존 확정 기록은 무효 처리
- MeetingStatus를 RESULT로 변경
- `CONFIRMATION_CANCELLED` SSE 전송

---

# 18. 공개 결과 공유 API

결과 링크는 로그인 없이 접근할 수 있고 약속 일시 + 30일까지 유지한다.

## 18.1 공개 결과 조회

```http
GET /api/v1/public/results/{shareCode}
```

### Response

```json
{
  "meeting_name": "금요일 저녁 약속",
  "meeting_at": "2026-11-06T19:00:00+09:00",
  "status": "CONFIRMED",
  "confirmed_candidate": {
    "place_name": "건대입구역"
  },
  "recommendations": [
    {
      "rank": 1,
      "place_name": "건대입구역",
      "label": "이동 부담이 가장 공평한 곳",
      "avg_total_time_min": 35.5
    }
  ]
}
```

---

# 19. 내 약속 API

회원만 가능하다.

## 19.1 내 약속 목록

```http
GET /api/v1/users/me/meetings?type=UPCOMING
```

`type`

```text
UPCOMING
PAST
```

### Response

```json
{
  "meetings": [
    {
      "meeting_id": 101,
      "name": "금요일 저녁 약속",
      "meeting_at": "2026-11-06T19:00:00+09:00",
      "participant_count": 4,
      "status": "CONFIRMED",
      "confirmed_place_name": "건대입구역"
    }
  ]
}
```

만료된 약속은 약속 이름, 일시, 확정 장소만 남긴다.

---

# 20. 백엔드 ↔ AI 서버 내부 API

AI 파트의 기존 JSON 규격을 기준으로 한다.

`calculation_id`는 백엔드 재계산 동시성 제어를 위해 추가하는 것을 권장한다.

---

## 20.1 후보 거점 추리기

```http
POST /ai/v1/candidates
```

### Request

```json
{
  "meeting_id": "101",
  "calculation_id": "calc_101_003",
  "users": [
    {
      "user_id": "201",
      "lat": 37.4979,
      "lng": 127.0276
    },
    {
      "user_id": "202",
      "lat": 37.5665,
      "lng": 126.9780
    }
  ],
  "max_candidates": 8
}
```

### Response

```json
{
  "meeting_id": "101",
  "calculation_id": "calc_101_003",
  "candidates": [
    {
      "candidate_id": "hub_kondae",
      "place_name": "건대입구역",
      "hub_type": "대학가형",
      "lat": 37.5404,
      "lng": 127.0692
    },
    {
      "candidate_id": "hub_jamsil",
      "place_name": "잠실역",
      "hub_type": "번화가형",
      "lat": 37.5133,
      "lng": 127.1001
    }
  ]
}
```

### 설명

- K-means를 요청마다 다시 수행하지 않는다.
- 오프라인 클러스터링 결과인 `hubs.json`을 사용한다.
- 참여자 좌표와 후보 거점 간 거리 기준으로 길찾기를 수행할 후보를 추린다.
- 기본 후보 수는 8개이며 설정값으로 관리한다.

---

# 21. 카카오 길찾기 → AI 전달 데이터

백엔드는 후보 거점마다 모든 계산 대상 참여자의 경로를 조회한다.

호출 수:

```text
참여자 수 × 후보 수
```

예시:

```text
4명 × 8곳 = 32회
10명 × 8곳 = 80회
```

길찾기 호출은 병렬로 처리한다.

AI 전달 필드:

```text
distance
total_time
moving_time
waiting_time
walking_time
transfer_count
status
```

`status`:

```text
ok
no_route
walk_only
error
```

백엔드 → AI 단위:

- 시간: 초
- 거리: m

---

# 22. AI 추천 계산

```http
POST /ai/v1/recommend
```

### Request

```json
{
  "meeting_id": "101",
  "calculation_id": "calc_101_003",
  "purposes": [
    "식사",
    "술자리"
  ],
  "options": {
    "top_k": 3,
    "include_reason": true
  },
  "candidates": [
    {
      "candidate_id": "hub_kondae",
      "place_name": "건대입구역",
      "user_results": [
        {
          "user_id": "201",
          "status": "ok",
          "distance": 12400,
          "total_time": 2280,
          "moving_time": 1500,
          "waiting_time": 300,
          "walking_time": 480,
          "transfer_count": 1
        },
        {
          "user_id": "202",
          "status": "ok",
          "distance": 9800,
          "total_time": 1980,
          "moving_time": 1380,
          "waiting_time": 240,
          "walking_time": 360,
          "transfer_count": 0
        }
      ]
    }
  ]
}
```

### Response

```json
{
  "meeting_id": "101",
  "calculation_id": "calc_101_003",
  "algorithm_version": "v1.0",
  "weights_version": "w-v1.1",
  "top_recommendations": [
    {
      "rank": 1,
      "candidate_id": "hub_kondae",
      "place_name": "건대입구역",
      "hub_type": "대학가형",
      "label_type": "fairest",
      "label": "이동 부담이 가장 공평한 곳",
      "metrics": {
        "avg_total_time_min": 35.5,
        "max_gap_min": 5.0,
        "avg_transfer_count": 0.5
      },
      "user_breakdown": [
        {
          "user_id": "201",
          "total_time_min": 38.0,
          "perceived_time_min": 57.0
        },
        {
          "user_id": "202",
          "total_time_min": 33.0,
          "perceived_time_min": 39.0
        }
      ],
      "scores": {
        "cost": 57.0,
        "fairness_score": 68,
        "purpose_score": 92
      },
      "reason": "두 분 모두 30분대에 도착하고 환승은 최대 1번이에요.",
      "reason_source": "llm"
    }
  ],
  "excluded": [
    {
      "candidate_id": "hub_seongsu",
      "reason": "no_route"
    }
  ]
}
```

규칙:

- `ok`, `walk_only`가 아닌 참여자가 하나라도 포함된 후보는 제외한다.
- 후보가 3개 미만이면 가능한 후보만 반환한다.
- 평가 가능한 후보가 0개이면 빈 배열을 반환하고 백엔드에서 계산 실패 처리한다.
- LLM 실패 또는 4초 초과 시 템플릿 문장을 사용한다.
- 백엔드 AI 호출 전체 Timeout은 6초를 기본값으로 고려한다.

---

# 23. AI Health Check

```http
GET /ai/v1/health
```

### Response

```json
{
  "status": "ok",
  "algorithm_version": "v1.0",
  "weights_version": "w-v1.1"
}
```

---

# 24. AI 기능과 API의 관계

AI 기능은 크게 3개이지만 백엔드가 AI 서버를 3개 모델 API로 각각 호출하는 구조는 아니다.

| AI 기능 | 방식 | 실행 시점 | 백엔드 직접 호출 여부 |
|---|---|---|---|
| 후보 거점 클러스터링 | 비지도 학습, K-means | 서비스 전 오프라인 학습 | X |
| 공평성 선호 학습 | 지도 학습, 로짓 선택 모형 | 설문 수집 후 오프라인 학습 | X |
| 추천 사유 생성 | LLM | 추천 요청 시 | X, `/recommend` 내부 수행 |

실제 런타임 AI API:

```text
POST /ai/v1/candidates
POST /ai/v1/recommend
GET  /ai/v1/health
```

오프라인 학습 산출물:

```text
hubs.json
weights.json
```

---

# 25. 재학습용 확정 기록

방장이 최종 장소를 확정하면 백엔드가 MySQL에 기록한다.

별도의 AI API는 이번 학기에는 두지 않는다.

저장 예시:

```json
{
  "meeting_id": "101",
  "purposes": [
    "MEAL",
    "DRINK"
  ],
  "participant_count": 4,
  "recommended": [
    {
      "candidate_id": "hub_kondae",
      "rank": 1,
      "label_type": "fairest",
      "cost": 57.0
    }
  ],
  "chosen_candidate_id": "hub_kondae",
  "chosen_rank": 1,
  "meeting_weekday": "FRIDAY",
  "meeting_hour": 19,
  "algorithm_version": "v1.0",
  "weights_version": "w-v1.1",
  "created_at": "2026-11-01T12:00:00+09:00"
}
```

저장하지 않는 정보:

```text
닉네임
출발지 좌표
연령대
성별
카카오 길찾기 원본 데이터
```

확정 취소 시 기록을 삭제하기보다 `valid=false` 또는 이에 준하는 무효 상태로 변경하는 방식을 권장한다.

---

# 26. 데이터 저장 정책

## 저장 가능

- 회원 정보
- 회원 기본 출발지
- 약속 정보
- 참여자 정보
- 약속방 출발지
- Top 3 추천 결과
- 추천 결과 지표
- algorithm_version
- weights_version
- 최종 확정 정보
- 재학습용 확정 기록

## 저장하지 않음

- 카카오 길찾기 원본 응답
- 경로 구간 상세 원본
- AI 서버가 받은 이동 데이터의 장기 저장

## 자동 파기

약속 일시 + 30일 이후:

- 약속방 출발지
- 비회원 닉네임

약속방 삭제/참여자 내보내기:

- 대상 참여자의 출발지 즉시 파기

---

# 27. 권한 정책 요약

| 기능 | 비로그인 | 비회원 참여자 | 회원 참여자 | 방장 |
|---|---:|---:|---:|---:|
| 홈 | O | O | O | O |
| 회원가입/로그인 | O | O | O | O |
| 초대 정보 조회 | O | O | O | O |
| 비회원 참여 | O | - | - | - |
| 약속방 생성 | X | X | O | O |
| 참여 현황 조회 | X | O | O | O |
| 본인 출발지 수정 | X | O | O | O |
| 추천 결과 조회 | X | O | O | O |
| 경로/주변 조회 | X | O | O | O |
| 약속 정보 수정 | X | X | X | O |
| 참여자 내보내기 | X | X | X | O |
| 추천 계산 시작 | X | X | X | O |
| 장소 확정/취소 | X | X | X | O |
| 약속방 삭제 | X | X | X | O |
| 공개 결과 링크 | O | O | O | O |

---

# 28. 추천 계산 전체 Sequence

```text
Frontend
   │
   │ POST /meetings/{id}/calculations
   ▼
Backend
   │
   ├─ 권한/상태 검증
   ├─ calculation_id 생성
   ├─ MeetingStatus = CALCULATING
   └─ 202 Accepted
   │
   ├──────── POST /ai/v1/candidates ────────> AI Server
   │<──────── 후보 거점 N개 ─────────────────┘
   │
   ├──────── Kakao 길찾기 병렬 호출
   │
   ├──────── POST /ai/v1/recommend ─────────> AI Server
   │                                             │
   │                                             ├─ weights.json
   │                                             ├─ 점수 계산
   │                                             ├─ Top 3 선정
   │                                             └─ LLM 추천 사유
   │<──────── Top 3 결과 ─────────────────────┘
   │
   ├─ 결과 DB 저장
   ├─ MeetingStatus = RESULT
   │
   └──────── SSE CALCULATION_COMPLETED ─────> Frontend
                                                 │
                                                 │ GET /recommendations
                                                 ▼
                                              Backend
```

---

# 29. 구현 우선순위

## 1차

```text
회원가입/로그인
약속방 생성
초대
참여
출발지 등록
참여 현황
```

## 2차

```text
AI 후보 API 연동
카카오 길찾기
AI 추천 API 연동
비동기 추천 계산
추천 결과 저장/조회
```

## 3차

```text
SSE 실시간 반영
경로 상세
주변 장소
장소 확정/확정 취소
공유
```

## 4차

```text
카카오 로그인
Redis 세션
로그인 실패 제한
Rate Limiting
만료/파기 Batch
운영 로그
```

---

# 30. 구현 전 확인이 필요한 항목

다음 항목은 API를 구현하기 전에 실제 외부 서비스 규격 또는 팀 결정을 확인해야 한다.

1. 카카오 대중교통 길찾기 실제 응답 필드명과 단위
2. `moving_time`이 순수 차내 시간인지 여부
3. 카카오 경로 목록의 정렬 기준
4. 도착 시각 기준 길찾기 지원 방식
5. 길찾기 API 쿼터 및 기본 후보 수 8개 유지 여부
6. 프론트가 장소 자동완성을 Kakao SDK로 직접 호출할지 백엔드 Proxy를 사용할지
7. 비회원 참여자 식별자를 세션만으로 관리할지 별도 브라우저 토큰을 병행할지
8. 카카오 OAuth 최초 로그인 약관 동의 화면 처리 방식
9. 공개 결과 링크의 `shareCode` 생성 방식
10. SSE 재연결 시 마지막 이벤트 복구가 필요한지 여부
11. 추천 계산용 비동기 Executor 설정값
12. `calculation_id`를 AI API 규격에 추가할지 AI 파트와 최종 합의

---

# 31. 주요 백엔드 기술

```text
Java 17
Spring Boot
Spring Security
Spring Data JPA
Spring Session
WebClient
SseEmitter
MySQL
Redis
Docker
Docker Compose
Nginx
AWS EC2
Swagger / OpenAPI
```

---

# 32. Swagger Tag 제안

```text
Auth
User
Origin
Place
Meeting
Invitation
Participant
Calculation
Recommendation
Route
Nearby
Confirmation
Public
Event
```

이 분류를 기준으로 Controller와 Swagger 문서를 나누는 것을 권장한다.
