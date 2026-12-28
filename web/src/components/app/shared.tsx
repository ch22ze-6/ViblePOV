"use client";

import { useCallback, useState } from "react";
import type { PovId } from "@/lib/card/types";
import type { PovInputs } from "@/lib/mock/ai";
import { recommendMusic } from "@/lib/mock/music";
import { povById } from "@/lib/pov";

export type Screen =
  | "home"
  | "pick"
  | "pov"
  | "making"
  | "editor"
  | "compare"
  | "preview"
  | "saved";
export type Sheet =
  | null
  | "consent"
  | "info"
  | "reasons"
  | "text"
  | "photo"
  | "color"
  | "povinfo"
  | "music"
  | "gallery";

export const SWATCHES = [
  "#1C1B19",
  "#FFFFFF",
  "#0E3B40",
  "#F26A2E",
  "#7FCFCB",
  "#E889B0",
];
export const BG_SWATCHES = [
  "#F5F3EF",
  "#FFFFFF",
  "#E3F4F2",
  "#FDEBE3",
  "#0E3B40",
  "#0E0E0E",
];

export const MAKING_STEPS = [
  "사진을 올리는 중",
  "장면과 분위기를 살펴보는 중",
  "비슷한 사진은 한 장만 남기는 중",
  "시선에 맞는 사진을 고르는 중",
  "글을 쓰고 카드를 만드는 중",
];

export function useWidth() {
  const [w, setW] = useState(0);
  const ref = useCallback((node: HTMLElement | null) => {
    if (!node) return;
    setW(node.clientWidth);
    const ro = new ResizeObserver(() => setW(node.clientWidth));
    ro.observe(node);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

export function InfoFields({
  pov,
  values,
  onChange,
}: {
  pov: PovId;
  values: PovInputs;
  onChange: (k: string, v: string) => void;
}) {
  return (
    <>
      <div className="grid gap-3">
        {povById(pov).inputs.map((f) => (
          <label key={f.key} htmlFor={`f-${f.key}`} className="grid gap-1.5">
            <span className="text-[13px] font-medium text-mute">{f.label}</span>
            <input
              id={`f-${f.key}`}
              value={values[f.key] ?? ""}
              placeholder={f.placeholder}
              onChange={(e) => onChange(f.key, e.target.value)}
              className="h-12 rounded-2xl bg-surface2 px-4 text-[16px] text-snow outline-none placeholder:text-mute/60 focus:ring-2 focus:ring-aqua"
            />
          </label>
        ))}
      </div>
      <p className="mt-3 text-[13px] leading-relaxed text-mute">
        AI는 이 정보를 지어내지 않아요. 비워두면 카드에서 빠져요.
      </p>
    </>
  );
}

export function PrimaryButton({
  children,
  onClick,
  disabled,
  className = "",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`h-14 w-full rounded-2xl bg-aqua text-[16px] font-bold text-night transition disabled:bg-surface2 disabled:text-mute ${className}`}
    >
      {children}
    </button>
  );
}

export function GhostButton({
  children,
  onClick,
}: {
  children: React.ReactNode;
  onClick?: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="h-14 w-full rounded-2xl bg-surface2 text-[16px] font-semibold text-snow"
    >
      {children}
    </button>
  );
}

export const Dot = () => (
  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-aqua" />
);

export function Logo() {
  return (
    <div className="flex items-center gap-2">
      <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden>
        <circle cx="11" cy="14" r="9" fill="#7FCFCB" />
        <circle cx="17" cy="14" r="9" fill="#F26A2E" opacity="0.9" />
        <path d="M14 7.2a9 9 0 0 1 0 13.6a9 9 0 0 1 0-13.6z" fill="#E3F4F2" />
      </svg>
      <span className="text-[19px] font-extrabold tracking-[-0.02em]">
        ViblePOV
      </span>
    </div>
  );
}

/* 아이콘 */
export const S = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};
export const IconBack = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" {...S} aria-hidden>
    <path d="M15 5l-7 7 7 7" />
  </svg>
);
export const IconUndo = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" {...S} aria-hidden>
    <path d="M9 14 4 9l5-5" />
    <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
  </svg>
);
export const IconRedo = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" {...S} aria-hidden>
    <path d="m15 14 5-5-5-5" />
    <path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13" />
  </svg>
);
export const IconCompare = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" {...S} aria-hidden>
    <rect x="3" y="4" width="8" height="16" rx="2" />
    <rect x="13" y="4" width="8" height="16" rx="2" strokeDasharray="3 3" />
  </svg>
);
export const IconCamera = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" {...S} aria-hidden>
    <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
    <circle cx="12" cy="13" r="3.5" />
  </svg>
);
export const IconGallery = ({ small }: { small?: boolean }) => (
  <svg
    width={small ? 22 : 28}
    height={small ? 22 : 28}
    viewBox="0 0 24 24"
    {...S}
    aria-hidden
  >
    <rect x="3" y="4" width="18" height="16" rx="3" />
    <circle cx="9" cy="10" r="2" />
    <path d="m21 16-5-5-9 9" />
  </svg>
);
export const IconArrow = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" {...S} aria-hidden>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);
export const IconPlus = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" {...S} aria-hidden>
    <path d="M12 5v14M5 12h14" />
  </svg>
);
export const IconUser = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" {...S} aria-hidden>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
  </svg>
);
export const IconText = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" {...S} aria-hidden>
    <path d="M5 6V4h14v2M12 4v16M9 20h6" />
  </svg>
);
export const IconPalette = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" {...S} aria-hidden>
    <path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 2-2s-1-2 0-3 2-.5 3-.5A4 4 0 0 0 21 11c0-4.4-4-8-9-8z" />
    <circle cx="7.5" cy="11" r="1" />
    <circle cx="11" cy="7" r="1" />
    <circle cx="16" cy="8.5" r="1" />
  </svg>
);
export const IconInfo = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" {...S} aria-hidden>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v5M12 8h.01" />
  </svg>
);
export const IconSpark = () => (
  <svg
    width="26"
    height="26"
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden
  >
    <path d="M12 2.5c.6 4.6 2.9 6.9 7.5 7.5-4.6.6-6.9 2.9-7.5 7.5-.6-4.6-2.9-6.9-7.5-7.5 4.6-.6 6.9-2.9 7.5-7.5z" />
    <path d="M19 15c.3 2 1.3 3 3 3.3-1.7.3-2.7 1.3-3 3.2-.3-1.9-1.3-2.9-3-3.2 1.7-.3 2.7-1.3 3-3.3z" />
  </svg>
);
export const IconClose = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" {...S} aria-hidden>
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
);
export const IconCheck = () => (
  <svg
    width="22"
    height="22"
    viewBox="0 0 24 24"
    {...S}
    strokeWidth={2.6}
    aria-hidden
  >
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </svg>
);
export const IconMusic = ({ size = 22 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" {...S} aria-hidden>
    <path d="M9 18V5.5l11-2V16" />
    <circle cx="6.5" cy="18" r="2.5" />
    <circle cx="17.5" cy="16" r="2.5" />
  </svg>
);

/** 음악 추천 목록. 모바일 시트와 PC 패널이 같이 쓴다. */
export function MusicList({ pov }: { pov: PovId }) {
  const { mood, tracks } = recommendMusic(pov);
  return (
    <div>
      <p className="text-[13px] text-mute">AI가 읽은 카드 분위기</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {mood.map((m) => (
          <span
            key={m}
            className="rounded-full bg-aqua/15 px-3 py-1 text-[13px] font-medium text-aqua"
          >
            #{m}
          </span>
        ))}
      </div>
      <ol className="mt-4 space-y-2">
        {tracks.map((t, i) => (
          <li
            key={t.title}
            className="flex items-center gap-3 rounded-2xl bg-surface2/70 p-3"
          >
            <span
              className="grid size-12 shrink-0 place-items-center rounded-xl text-night"
              style={{ background: ["#7FCFCB", "#F26A2E", "#E3F4F2"][i % 3] }}
            >
              <IconMusic />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-semibold">
                {t.title}{" "}
                <span className="font-normal text-mute">· {t.artist}</span>
              </p>
              <p className="mt-0.5 text-[13px] leading-snug text-snow/70">
                {t.why}
              </p>
            </div>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-[12px] leading-relaxed text-mute">
        인스타그램에 올릴 때 음악 검색에서 곡 이름을 찾아 붙이면 돼요.
      </p>
    </div>
  );
}
export const IconEye = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" {...S} aria-hidden>
    <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);
