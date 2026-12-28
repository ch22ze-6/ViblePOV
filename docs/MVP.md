# ViblePOV 웹 MVP 프로토타입

기획서의 사용자 흐름(3장)을 실제로 눌러 볼 수 있게 만든 **목업 프로토타입**이다.
AI·서버·로그인은 아직 없고, 화면 흐름과 카드 데이터 형식을 먼저 맞춰 보기 위한 것이다.

## 실행

```bash
cd web
npm install
npm run dev
```

| 주소 | 내용 |
|---|---|
| `/` | 첫 화면 |
| `/create` | 카드 만들기 (1. 사진 올리기 → 7. 편집·저장) |
| `/flow` | **유저 플로우 · 화면 목록** (디자인팀용). 화면별 상태, API, 담당 |
| `/create?demo=<단계>&pov=<POV>` | 샘플 사진 8장으로 그 화면 바로 열기 |

`demo` 값: `upload` `pov` `info` `select` `card` `compare` `edit`
`pov` 값: `daily` `food` `travel` `fashion`

예) `/create?demo=compare&pov=daily` → 일상 vs 맛집 비교 화면

## 디자인팀 보는 법

1. `/flow`에서 전체 흐름과 화면 목록을 본다.
2. 화면마다 **샘플로 열기**를 눌러 실제 흐름에서 확인한다.
3. 지금 스타일·캐릭터·템플릿은 모두 **임시**다. 바꿀 곳:
   - 카드 템플릿: `web/src/lib/card/templates.ts` (좌표는 비율 0~1)
   - 캐릭터: `web/src/components/Mascot.tsx` (고르는 중 / 완성 / 오류)
   - POV 이름·설명: `web/src/lib/pov.ts`

## 무엇이 목업인가

| 부분 | 지금 (목업) | 나중에 (실제) | 담당 |
|---|---|---|---|
| 사진 업로드 | 브라우저 안에서만, 15% 확률로 실패 흉내 | `POST /api/projects/{id}/photos` → Supabase Storage | 김래원 |
| 사진 분석·선정·문구 | `lib/mock/ai.ts` (샘플 사진에 미리 넣은 분석값) | Spring Boot → VLM API | 박소연 |
| 생성 상태 | 대기 → 진행 중 → 완료/실패를 타이머로 흉내 | `POST .../generate` + `GET .../cards` 상태 확인 | 박소연·장예나 |
| 서버 검사 | `validate()`: 없는 사진 제거, 입력 안 한 가격 삭제, 글자 수 줄이기 | 같은 규칙을 서버에서 | 박소연 |
| 카드 그리기 | React Konva (`components/card/CardCanvas.tsx`) | 그대로 사용, 앱은 Skia 검토 | 장예나 |
| 저장 | localStorage | `PUT /api/cards/{id}` | 장예나 |
| 로그인·작업 목록 | 없음 | Supabase Auth + Spring Security | 이윤재 |

**실제 API로 바꿀 때는 `lib/mock/ai.ts`의 `generate()` 하나만 교체**하면 화면은 그대로 동작하도록 나눠 두었다.

## 카드 데이터 형식 (1단계 첫 주에 확정할 것)

`web/src/lib/card/types.ts` 가 기획서 6장 예시를 코드로 옮긴 초안이다.
기획서 예시에서 다음을 추가했다. 회의에서 확정해야 한다.

- `canvas.background` (카드 배경색)
- `shape` 요소 (정보 박스 같은 단색 사각형)
- 글 요소의 `fontSize`(카드 너비 대비 비율), `align`, `weight`, `maxChars`
- 사진 요소의 `badge`(여행 POV 순서 표시), `radius`

화면의 **카드 완성 → 카드 데이터 JSON (개발용)** 을 펼치면 실제로 만들어진 JSON을 볼 수 있다.

## 기획서 대비 확인 포인트

- 1단계 통과 기준 "사진 8장으로 일상 카드와 맛집 카드가 서로 다르게 나온다" → `/create?demo=compare&pov=daily`
- 샘플 8장 중 흔들린 라떼 사진은 중복·흐림으로 빠진다 (처리 순서 3)
- 맛집 정보를 비우면 가격 칸 없이 만들어진다 (제작 원칙: AI가 정보를 지어내지 않음)
- AI 실패 → 다시 시도 / 기본 카드 (4단계 화면의 "(개발용) AI 실패 상황 보기")
