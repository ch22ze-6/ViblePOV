# ViblePOV

사진을 POV별로 골라 카드 콘텐츠로 만드는 서비스 (웹 + 앱)

## 📁 구조

```
ViblePOV/
├── web/      Next.js · React · TypeScript · Tailwind CSS · React Konva
├── app/      React Native · Expo · Expo Router · Expo Camera/ImagePicker/MediaLibrary
├── server/   Spring Boot (Java 21) · Spring Security(JWT) · JPA · PostgreSQL
└── ai/       FastAPI (필요 시 사용)
```

## 🧪 MVP 프로토타입

`web`에서 `npm run dev` 후 http://localhost:3000/flow 에서 유저 플로우와 화면 목록을 볼 수 있다. 자세한 내용은 [docs/MVP.md](docs/MVP.md).

## 🧱 기술 스택

| 영역 | 스택 | 쓰는 곳 |
|---|---|---|
| 웹 프론트엔드 | Next.js, React, TypeScript, Tailwind CSS | PC·모바일 반응형 웹, 콘텐츠 제작 및 카드 편집 |
| 앱 프론트엔드 | React Native, Expo, TypeScript, Expo Router | Android·iOS 앱, 촬영 및 빠른 콘텐츠 제작 |
| 앱 카메라·저장 | Expo Camera, Expo ImagePicker, Expo MediaLibrary | 사진 촬영, 갤러리 선택 및 결과 이미지 저장 |
| 웹 카드 편집 | React Konva (konva, react-konva) | 사진·텍스트 배치 및 편집, 이미지 내보내기 (클라이언트에서 실행) |
| 앱 카드 편집 | React Native Skia (검토 후보) | 네이티브 카드 렌더링, 편집 및 이미지 내보내기 |
| 백엔드 | Spring Boot (Java) | 웹·앱 공통 REST API, 콘텐츠 관리 및 권한 검증 |
| 인증 | Supabase Auth + Spring Security | 사용자 로그인, JWT 검증 및 API 접근 권한 관리 |
| 데이터베이스 | Supabase PostgreSQL | 사용자, 프로젝트, 사진 정보, 콘텐츠 및 디자인 데이터 |
| 파일 저장소 | Supabase Storage | 원본 사진 및 결과 카드 저장, 비공개 버킷·접근 권한 관리 |
| AI | VLM API → 필요 시 FastAPI (Python) 추가 | 사진 분석, POV별 사진 선정, 문구 생성, 유사 사진 분류 |
| 협업 | GitHub, Figma, Notion | 코드, 디자인, 문서 |

## 🔐 인증 흐름

1. 웹/앱에서 Supabase Auth로 로그인 → access token(JWT) 발급
2. Spring Boot API 호출 시 `Authorization: Bearer <token>` 헤더 첨부
3. 서버는 Supabase JWKS(`/auth/v1/.well-known/jwks.json`)로 토큰 서명 검증

## 🚀 시작하기

### 사전 준비
- Node.js 20+ / npm
- JDK 21 (없으면 Gradle이 자동 다운로드)
- 앱 테스트: 휴대폰에 **Expo Go** 설치 (카메라 등 네이티브 기능은 dev build 필요할 수 있음)
- Supabase 프로젝트 키는 팀 노션에서 확인 → 각 폴더의 `.env.example`을 복사해서 채우기

### web
```bash
cd web
cp .env.example .env.local
npm install
npm run dev          # http://localhost:3000
```

### app
```bash
cd app
cp .env.example .env
npm install
npx expo start       # QR 코드를 Expo Go로 스캔
```

### server
```bash
cd server
cp .env.example .env
./gradlew bootRun    # http://localhost:8080/api/health
```

### ai (선택)
`ai/README.md` 참고

## 🤝 협업 규칙

### 브랜치
- `main` : 배포/발표용 (직접 push 금지, PR로만 머지)
- `dev` : 개발 통합 브랜치
- `feat/<영역>-<기능>` 예) `feat/web-card-editor`, `feat/app-camera`
- `fix/<영역>-<내용>`

### 커밋 메시지
```
feat: 카드 편집 텍스트 추가 기능
fix: 갤러리 권한 요청 오류 수정
chore: 패키지 업데이트
docs: README 수정
refactor: / style: / test:
```

### PR
- `dev` 브랜치로 PR → 1명 이상 리뷰 후 머지
- `.env` 등 키가 들어간 파일은 절대 커밋하지 않기
