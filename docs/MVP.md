# ViblePOV 웹 MVP

사진을 넣고 POV를 고르면 카드가 완성되는 흐름을 **한 화면(스튜디오)** 으로 보여주는 목업이다.
AI·업로드·저장은 아직 목업이다.

- 배포: https://ch22ze-6.github.io/ViblePOV/
- 로컬: `cd web && npm install && npm run dev` → http://localhost:3000

## 화면 구성

| 영역 | 내용 |
|---|---|
| 왼쪽 | 올린 사진. AI가 고른 사진은 순서 번호, 흐리거나 비슷해서 뺀 사진은 흐리게 표시 |
| 가운데 | 카드 (1080×1350). 일상·맛집·여행·패션 전환, "네 가지 비교"로 같은 사진의 네 결과를 나란히 |
| 오른쪽 | AI가 고른 이유, POV별 정보 입력(맛집 가게 이름·가격 등), 카드에서 글·사진을 누르면 편집 |
| 상단 | 되돌리기, 이미지 저장 (PNG 1080×1350) |

## 색

2027 트렌드 컬러 기반 (`web/src/app/globals.css`, 화면용 근사치)

- Aqua Splash `#7FCFCB` (Pantone 2027 Color of the Year, 14-4812) — 메인
- Energy Orange `#F26A2E` (WGSN·Coloro S/S 27) — 포인트
- Ink `#10282C` — 글자·버튼

## 디자인팀이 바꿀 곳

- 카드 템플릿: `web/src/lib/card/templates.ts` (좌표·크기는 카드 대비 비율 0~1)
- 샘플 사진: `web/public/samples/*.svg` (임시 일러스트, 실제 사진으로 교체 권장)
- POV 이름·설명·입력 칸: `web/src/lib/pov.ts`

## 목업인 부분

| 부분 | 지금 | 나중에 | 담당 |
|---|---|---|---|
| 사진 업로드 | 브라우저 안에서만 | `POST /api/projects/{id}/photos` → Supabase Storage | 김래원 |
| 분석·선정·문구 | `lib/mock/ai.ts` (샘플에 미리 넣은 분석값) | Spring Boot → VLM API | 박소연 |
| 서버 검사 | `validate()`: 없는 사진 제거, 입력 안 한 가격 삭제, 글자 수 줄이기 | 같은 규칙을 서버에서 | 박소연 |
| 카드 그리기 | React Konva (`components/card/CardCanvas.tsx`) | 그대로, 앱은 Skia 검토 | 장예나 |
| 저장·로그인 | 없음 | `PUT /api/cards/{id}`, Supabase Auth | 장예나·이윤재 |

실제 API로 바꿀 때는 `lib/mock/ai.ts`의 `generate()`만 교체하면 된다.
카드 데이터 형식 초안은 `web/src/lib/card/types.ts` (1단계 첫 주에 확정).
