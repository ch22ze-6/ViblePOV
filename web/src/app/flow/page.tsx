import Link from "next/link";
import Mascot from "@/components/Mascot";

export const metadata = { title: "유저 플로우 · ViblePOV" };

/**
 * 디자인·개발 공유용 유저 플로우 페이지.
 * 기획서 3장(사용자 흐름), 4장(완료 조건·상황별 화면), 7장(API), 9장(담당), 10장(부스)을 화면 단위로 정리했다.
 */

interface Screen {
  no: string;
  name: string;
  doing: string;
  show: string[];
  states: string[];
  api?: string;
  dev: string;
  design: string;
  phase: string;
  demo?: string;
  branch?: string;
}

const SCREENS: Screen[] = [
  {
    no: "1",
    name: "사진 올리기",
    doing: "사진 여러 장을 올리거나 앱에서 찍는다",
    show: ["사진 저장·외부 AI 전송·보관 시간 동의", "여러 장 선택 / 끌어다 놓기", "장별 진행 상태", "실패한 사진만 다시 올리기"],
    states: ["빈 화면", "올리는 중", "일부 실패", "완료"],
    api: "POST /api/projects · POST /api/projects/{id}/photos",
    dev: "김래원",
    design: "유성아",
    phase: "1단계",
    demo: "upload",
  },
  {
    no: "2",
    name: "POV 고르기",
    doing: "일상·맛집·여행·패션 중 시선을 고른다",
    show: ["POV 이름", "한 줄 설명", "예시 카드", "이미 만든 POV 표시"],
    states: ["선택 전", "선택됨"],
    dev: "박소연",
    design: "유성아 · 김원균(POV별 캐릭터)",
    phase: "1단계 2개 → 2단계 4개",
    demo: "pov",
  },
  {
    no: "3",
    name: "정보 입력",
    doing: "가게 이름·메뉴·가격 등을 입력한다 (건너뛰기 가능)",
    show: ["POV별 입력 칸", "AI가 정보를 지어내지 않는다는 안내", "건너뛰기"],
    states: ["비어 있음", "입력됨"],
    dev: "박소연",
    design: "유성아",
    phase: "1단계 (제안)",
    demo: "info",
    branch: "일상 POV는 입력이 없어 이 화면을 건너뜀",
  },
  {
    no: "4",
    name: "AI가 고른 사진",
    doing: "AI가 고른 사진과 이유를 확인하고, 필요하면 바꾼다",
    show: ["고른 사진 + 이유 한 문장", "사진 바꾸기", "흐림·중복으로 뺀 사진"],
    states: ["고르는 중 (캐릭터: 고르는 중)", "실패 (캐릭터: 오류) → 다시 시도 / 기본 카드", "완료"],
    api: "POST /api/projects/{id}/generate → GET /api/projects/{id}/cards (상태 확인)",
    dev: "박소연",
    design: "유성아 · 김원균(표정)",
    phase: "1단계",
    demo: "select",
  },
  {
    no: "5",
    name: "카드 완성",
    doing: "완성된 카드를 본다",
    show: ["카드 (1080×1350)", "비교 / 편집 / 이미지 저장 버튼", "캐릭터: 완성"],
    states: ["완성"],
    api: "GET /api/projects/{id}/cards",
    dev: "장예나",
    design: "김원균(템플릿) · 유성아",
    phase: "1단계",
    demo: "card",
  },
  {
    no: "6",
    name: "POV 비교",
    doing: "POV를 바꿔 다른 결과와 나란히 비교한다",
    show: ["두 카드 나란히", "POV 바꾸기 탭", "이 카드로 계속"],
    states: ["한쪽 만드는 중", "둘 다 완료"],
    api: "POST /api/projects/{id}/generate (없는 POV만)",
    dev: "장예나",
    design: "유성아",
    phase: "2단계 (제안)",
    demo: "compare",
  },
  {
    no: "7",
    name: "편집·저장",
    doing: "사진·글·색·배치를 고치고 저장·내보내기",
    show: ["요소 선택·끌기", "글·글자색·크기", "사진 교체", "배경색", "저장 / 이미지 저장"],
    states: ["편집 중", "저장됨"],
    api: "PUT /api/cards/{id}",
    dev: "장예나",
    design: "유성아",
    phase: "2단계",
    demo: "edit",
  },
  {
    no: "8",
    name: "로그인 · 내 작업 목록",
    doing: "로그인해서 PC 웹에서 이어서 편집한다",
    show: ["소셜 로그인", "내 카드 목록", "다시 열기"],
    states: ["로그인 전", "목록 비어 있음", "목록"],
    api: "GET /api/projects",
    dev: "이윤재",
    design: "유성아",
    phase: "2단계 (MVP 미구현)",
  },
];

const BOOTH = [
  { who: "앱", what: "POV를 고르고 8장을 찍는다" },
  { who: "AI", what: "4장을 골라 네컷 카드로 완성" },
  { who: "PC 웹", what: "완성 카드가 큰 화면에 바로 나타남" },
  { who: "PC 웹", what: "POV를 바꿔 다른 카드 보기 (미리 만들어 둠)" },
  { who: "QR", what: "마음에 드는 카드를 QR로 저장" },
];

const DESIGN_TODO = [
  {
    title: "카드 템플릿 규칙",
    items: [
      "기본 크기 1080×1350 (4:5)",
      "사진 칸·글 칸의 위치와 크기는 카드 대비 비율(0~1)로 정의 → 웹·앱이 같은 배치",
      "글 칸마다 최대 글자 수 정하기 (AI가 넘기면 서버가 줄임)",
      "맛집 가격 등 입력이 없을 때 빠지는 칸의 배치도 함께",
      "1단계: 일상·맛집 템플릿 2개 → 2단계: 4개 / 부스용 네컷 템플릿 POV별 1개",
    ],
  },
  {
    title: "캐릭터",
    items: ["기본 캐릭터 1종", "POV별 모습 4종", "상황별 표정 3종: 고르는 중 · 완성 · 오류", "지금은 화면에 ‘캐릭터 자리’로 표시되어 있음"],
  },
  {
    title: "공통 UI",
    items: [
      "색·글꼴·버튼 (지금은 임시 스타일)",
      "카드 글꼴은 웹·앱 같은 파일 사용 (임시: Pretendard)",
      "상황별 화면: 지금 상태 + 다음에 할 일을 함께 적기",
      "모바일 웹 우선으로 확인 (PC는 편집·비교 중심)",
    ],
  },
];

export default function FlowPage() {
  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-12">
      <Link href="/" className="text-sm text-stone-500 underline">
        ← 처음으로
      </Link>
      <h1 className="mt-4 text-3xl font-bold">ViblePOV 유저 플로우</h1>
      <p className="mt-2 text-stone-500">
        사진을 넣고 POV를 고르기만 하면 완성된 카드를 받는다. 고치는 일은 그다음에 필요할 때만 한다.
        <br />
        각 화면의 <b>샘플로 열기</b>를 누르면 샘플 사진 8장으로 그 화면이 바로 열려요.
      </p>

      {/* 흐름 다이어그램 */}
      <section className="mt-10">
        <h2 className="text-xl font-bold">전체 흐름</h2>
        <ol className="mt-4 flex flex-wrap items-stretch gap-2">
          {SCREENS.map((s, i) => (
            <li key={s.no} className="flex items-center gap-2">
              <div
                className={`rounded-xl border px-4 py-3 ${
                  s.phase.includes("MVP 미구현") ? "border-dashed border-stone-300 text-stone-400" : "border-stone-300 bg-white"
                }`}
              >
                <p className="text-xs text-stone-400">{s.no}</p>
                <p className="font-semibold">{s.name}</p>
                {s.branch && <p className="mt-1 max-w-[10rem] text-[11px] text-amber-700">↳ {s.branch}</p>}
              </div>
              {i < SCREENS.length - 1 && <span className="text-stone-300">→</span>}
            </li>
          ))}
        </ol>
        <div className="mt-4 flex flex-wrap gap-6 text-sm text-stone-500">
          <span className="flex items-center gap-2">
            <Mascot mood="picking" size={36} /> 고르는 중
          </span>
          <span className="flex items-center gap-2">
            <Mascot mood="done" size={36} /> 완성
          </span>
          <span className="flex items-center gap-2">
            <Mascot mood="error" size={36} /> 오류 → 다시 시도 또는 기본 카드
          </span>
        </div>
      </section>

      {/* 화면 목록 */}
      <section className="mt-12">
        <h2 className="text-xl font-bold">화면 목록</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {SCREENS.map((s) => (
            <article key={s.no} className="rounded-2xl border border-stone-200 p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-stone-400">
                    {s.no} · {s.phase}
                  </p>
                  <h3 className="text-lg font-bold">{s.name}</h3>
                  <p className="text-sm text-stone-600">{s.doing}</p>
                </div>
                {s.demo && (
                  <Link
                    href={`/create?demo=${s.demo}&pov=${s.demo === "info" ? "food" : "daily"}`}
                    className="shrink-0 rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    샘플로 열기
                  </Link>
                )}
              </div>
              <dl className="mt-4 grid grid-cols-[5rem_1fr] gap-x-3 gap-y-2 text-sm">
                <dt className="text-stone-400">보여줄 것</dt>
                <dd>{s.show.join(" · ")}</dd>
                <dt className="text-stone-400">상태</dt>
                <dd className="flex flex-wrap gap-1">
                  {s.states.map((st) => (
                    <span key={st} className="rounded bg-stone-100 px-2 py-0.5 text-xs">
                      {st}
                    </span>
                  ))}
                </dd>
                {s.api && (
                  <>
                    <dt className="text-stone-400">API</dt>
                    <dd className="font-mono text-xs">{s.api}</dd>
                  </>
                )}
                <dt className="text-stone-400">담당</dt>
                <dd>
                  개발 {s.dev} · 디자인 {s.design}
                </dd>
              </dl>
            </article>
          ))}
        </div>
      </section>

      {/* 부스 */}
      <section className="mt-12">
        <h2 className="text-xl font-bold">부스 시연: 바이브 네컷 (4단계)</h2>
        <p className="mt-1 text-sm text-stone-500">로그인 없이 체험 · 다음 관람객이 시작하면 앞사람 사진은 바로 사라짐 · QR 주소는 추측 불가·시간 제한</p>
        <ol className="mt-4 grid gap-2 sm:grid-cols-5">
          {BOOTH.map((b, i) => (
            <li key={i} className="rounded-xl bg-stone-50 p-4">
              <p className="text-xs font-semibold text-amber-700">
                {i + 1}. {b.who}
              </p>
              <p className="mt-1 text-sm">{b.what}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* 기기별 역할 */}
      <section className="mt-12">
        <h2 className="text-xl font-bold">기기별 역할</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {[
            ["📱 앱 (Android·iOS)", "촬영, 빠른 제작, 갤러리 저장"],
            ["📱 모바일 웹", "설치 없이 카드 제작"],
            ["💻 PC 웹", "세밀한 편집, POV 결과 비교"],
          ].map(([d, r]) => (
            <div key={d} className="rounded-xl border border-stone-200 p-4">
              <p className="font-semibold">{d}</p>
              <p className="text-sm text-stone-500">{r}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 디자인팀 */}
      <section className="mt-12">
        <h2 className="text-xl font-bold">디자인팀이 채워줄 것</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {DESIGN_TODO.map((g) => (
            <div key={g.title} className="rounded-2xl border border-stone-200 p-5">
              <h3 className="font-bold">{g.title}</h3>
              <ul className="mt-2 list-disc space-y-1 pl-4 text-sm text-stone-600">
                {g.items.map((it) => (
                  <li key={it}>{it}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
