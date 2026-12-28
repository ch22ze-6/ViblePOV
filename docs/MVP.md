# ViblePOV 웹 MVP

사진을 넣고 POV를 고르면 카드가 완성되는 흐름을 보여주는 **모바일 앱 목업**이다.
AI·업로드·저장은 아직 목업이다.

- 배포: https://ch22ze-6.github.io/ViblePOV/
- 로컬: `cd web && npm install && npm run dev` → http://localhost:3000

## 화면 구성

모바일 앱 형태의 목업이다. PC에서는 폰 프레임 안에, 휴대폰에서는 전체 화면으로 보인다.
기획서 3장 사용자 흐름을 따른다.

| 화면 | 내용 |
|---|---|
| 홈 | 사진 찍기 / 갤러리에서 / 샘플 사진으로 해보기, 시선 소개, 최근 만든 카드 |
| 사진 고르기 | 첫 업로드 전 동의 시트(비공개 저장·외부 AI 전송·24시간 뒤 삭제), 고른 순서 번호 |
| POV 고르기 | 네 가지 시선. 맛집·여행·패션은 정보 입력 시트(건너뛰기 가능) |
| AI 진행 | 살펴보기 → 흐림·중복 제외 → 고르기 → 글쓰기 단계 표시 |
| 편집 | 카드, POV 스트립(다른 POV는 미리 만들어 둠), 툴바(글·사진·AI 이유·배경·정보), 되돌리기/다시 하기, 비교, 저장 |
| 비교 | 같은 사진의 두 POV 카드 나란히 |
| 저장 완료 | PNG 1080×1350 저장, PC에서 이어서 편집 안내 |

## 색

2027 트렌드 컬러 기반 (`web/src/app/globals.css`, 화면용 근사치)

- Aqua Splash `#7FCFCB` (Pantone 2027 Color of the Year, 14-4812) — 주색 (버튼, 선택 상태)
- Energy Orange `#F26A2E` (WGSN·Coloro S/S 27) — 포인트
- Night `#0B1517` — 바탕 (Aqua Splash를 깊게 내린 색)

## 디자인팀이 바꿀 곳

- 카드 템플릿: `web/src/lib/card/templates.ts` (좌표·크기는 카드 대비 비율 0~1)
- 샘플 사진: `web/public/samples/*.jpg` (분석값은 `web/src/lib/mock/samples.ts`)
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
