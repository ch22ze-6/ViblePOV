# ViblePOV 웹 MVP

사진을 넣고 POV를 고르면 카드가 완성되는 흐름을 보여주는 **PC 웹 + 모바일 앱 목업**이다.
AI·업로드·저장은 아직 목업이다.

- 배포: https://ch22ze-6.github.io/ViblePOV/
- 로컬: `cd web && npm install && npm run dev` → http://localhost:3000

## 화면 구성

기획서 2장 기기별 역할에 따라 화면을 나눈다. 두 화면은 같은 상태(`components/app/useFlow.ts`)를 쓴다.

- **PC 웹** (폭 1024px 이상, `DesktopApp.tsx`): 세밀한 편집, POV 결과 비교. 오른쪽 위 "모바일 화면"으로 폰 프레임 보기(발표용)
- **모바일 웹·앱** (그보다 좁을 때, `MobileApp.tsx`): 촬영, 빠른 제작, 갤러리 저장

| 화면 | 내용 |
|---|---|
| 홈 | 사진 찍기 / 갤러리에서 / 샘플 사진, **분위기별 묶음**(갤러리 허용 시), 시선 소개 |
| 사진 고르기 | 첫 업로드 전 동의(비공개 저장·외부 AI 전송·24시간 뒤 삭제), 고른 순서 번호. PC는 끌어다 놓기, "전체 / 분위기별" 보기 |
| POV 고르기 | 네 가지 시선. 맛집·여행·패션은 정보 입력(건너뛰기 가능). PC는 네 시선 카드를 미리 만들어 보여 줌 |
| AI 진행 | 살펴보기 → 흐림·중복 제외 → 고르기 → 글쓰기 단계 표시 |
| 편집 | 카드, POV 전환, 도구(AI 이유·글·사진·배경·정보·**음악**), 되돌리기/다시 하기, 비교, 저장 |
| 올렸을 때 보기 | 같은 카드를 **게시물(4:5)·스토리(9:16)**로 미리보기, 게시물 글 초안 복사(PC) |
| 비교 | 모바일은 두 POV, PC는 네 POV 나란히 |
| 저장 완료 | PNG 1080×1350, 함께 올릴 곡 제안 |

### 추가 기능 (목업)

- **음악 추천** (기획서 "추가", 5단계): 카드 분위기 키워드 + 곡 3개와 이유. `lib/mock/music.ts`
- **분위기별 묶음**: 갤러리 사진을 기기 안에서 분위기·날짜·장소로 묶고, 고른 묶음만 업로드. `lib/mock/moods.ts`
- **게시물·스토리 미리보기 + 캡션 초안**: `components/app/Preview.tsx`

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
| 음악 추천 | POV별로 정해 둔 곡 | VLM 분위기 키워드 → 음악 API | 박소연 |
| 분위기별 묶음 | 샘플 사진을 미리 정한 묶음으로 | 앱에서 expo-media-library + 기기 안 이미지 임베딩·EXIF로 묶기 | 미정 |

실제 API로 바꿀 때는 `lib/mock/ai.ts`의 `generate()`만 교체하면 된다.
카드 데이터 형식 초안은 `web/src/lib/card/types.ts` (1단계 첫 주에 확정).
