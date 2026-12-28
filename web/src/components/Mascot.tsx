/**
 * 캐릭터 자리 (임시). 기획서 4장 "상황별 화면":
 * 사진 고르는 중 / 완성 / 오류 세 가지 표정을 쓴다.
 * 디자인팀(김원균) 캐릭터가 나오면 이 컴포넌트의 SVG만 바꾸면 된다.
 */
export type MascotMood = "idle" | "picking" | "done" | "error";

export default function Mascot({ mood = "idle", size = 96 }: { mood?: MascotMood; size?: number }) {
  const body = { idle: "#F4C77B", picking: "#F4C77B", done: "#9AD3A8", error: "#F2A3A3" }[mood];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      role="img"
      aria-label={`캐릭터 (${mood})`}
      className={mood === "picking" ? "animate-bounce" : undefined}
    >
      <ellipse cx="50" cy="56" rx="38" ry="34" fill={body} />
      {mood === "error" ? (
        <g stroke="#3A2E22" strokeWidth="4" strokeLinecap="round">
          <path d="M30 44 l10 10 M40 44 l-10 10" />
          <path d="M60 44 l10 10 M70 44 l-10 10" />
        </g>
      ) : mood === "picking" ? (
        <g fill="#3A2E22">
          <circle cx="40" cy="50" r="5" />
          <circle cx="68" cy="46" r="5" />
        </g>
      ) : (
        <g fill="#3A2E22">
          <circle cx="36" cy="50" r="5" />
          <circle cx="64" cy="50" r="5" />
        </g>
      )}
      {mood === "done" && <path d="M38 64 q12 12 24 0" stroke="#3A2E22" strokeWidth="4" fill="none" strokeLinecap="round" />}
      {mood === "error" && <path d="M38 70 q12 -10 24 0" stroke="#3A2E22" strokeWidth="4" fill="none" strokeLinecap="round" />}
      {(mood === "idle" || mood === "picking") && <circle cx="50" cy="66" r="4" fill="#3A2E22" />}
      <text x="50" y="98" textAnchor="middle" fontSize="8" fill="#a8a29e">캐릭터 자리</text>
    </svg>
  );
}
