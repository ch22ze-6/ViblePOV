"use client";

import Card from "@/components/card/Card";
import type { CardData, PovId, TextElement } from "@/lib/card/types";
import type { PovInputs } from "@/lib/mock/ai";
import { recommendMusic } from "@/lib/mock/music";
import { IconMusic } from "./shared";

/**
 * 올렸을 때 모습 미리보기. 같은 카드 하나를 피드(4:5)와 스토리(9:16)로 보여 준다.
 * 특정 SNS 로고·상표는 쓰지 않고 일반적인 피드/스토리 화면 모양만 흉내 낸다.
 */

export type PreviewMode = "feed" | "story";

const TAGS: Record<PovId, string[]> = {
  daily: ["일상", "오늘의기록", "카페"],
  food: ["맛집", "디저트", "맛집추천"],
  travel: ["여행", "여행기록", "여행스타그램"],
  fashion: ["데일리룩", "오오티디", "코디"],
};

/** 게시물 본문(캡션) 초안: 카드 글 + 입력 정보 + 해시태그 */
export function captionOf(card: CardData, pov: PovId, inputs: PovInputs) {
  const texts = card.elements.filter(
    (e): e is TextElement => e.type === "text",
  );
  const title = texts.find((t) => t.role === "title")?.text ?? "";
  const body =
    texts.find((t) => t.role === "body")?.text.replace(/\n/g, " ") ?? "";
  const info = Object.values(inputs).filter(Boolean).join(" · ");
  const extra = (inputs.store || inputs.place || inputs.brand || "").replace(
    /\s/g,
    "",
  );
  const tags = [...TAGS[pov], extra].filter(Boolean).map((t) => `#${t}`);
  return { title, body, info, tags };
}

const firstPhoto = (card: CardData) => {
  const el = card.elements.find((e) => e.type === "photo");
  return el?.type === "photo" ? el.photoId : undefined;
};

export function PostPreview({
  mode,
  card,
  pov,
  inputs,
  photoUrls,
  width,
}: {
  mode: PreviewMode;
  card: CardData;
  pov: PovId;
  inputs: PovInputs;
  photoUrls: Record<string, string>;
  width: number;
}) {
  const song = recommendMusic(pov).tracks[0];
  return mode === "feed" ? (
    <Feed
      card={card}
      pov={pov}
      inputs={inputs}
      photoUrls={photoUrls}
      width={width}
      song={song}
    />
  ) : (
    <Story card={card} photoUrls={photoUrls} width={width} song={song} />
  );
}

type Song = ReturnType<typeof recommendMusic>["tracks"][number];

function Feed({
  card,
  pov,
  inputs,
  photoUrls,
  width,
  song,
}: {
  card: CardData;
  pov: PovId;
  inputs: PovInputs;
  photoUrls: Record<string, string>;
  width: number;
  song: Song;
}) {
  const c = captionOf(card, pov, inputs);
  return (
    <div
      className="overflow-hidden rounded-[20px] bg-white text-[#111]"
      style={{ width }}
    >
      <div className="flex items-center gap-2.5 px-3 py-2.5">
        <span className="size-8 rounded-full bg-[conic-gradient(#7FCFCB,#F26A2E,#7FCFCB)] p-[2px]">
          <span className="block size-full rounded-full border-2 border-white bg-[#E3F4F2]" />
        </span>
        <div className="min-w-0 leading-tight">
          <p className="text-[13px] font-semibold">my.account</p>
          <p className="flex items-center gap-1 truncate text-[11px] text-[#666]">
            <IconMusic size={10} /> {song.title} · {song.artist}
          </p>
        </div>
        <span className="ml-auto text-[18px] leading-none text-[#666]">
          ···
        </span>
      </div>
      <Card card={card} photoUrls={photoUrls} width={width} />
      <div className="flex items-center gap-4 px-3 pt-2.5 text-[#111]">
        <Heart />
        <Bubble />
        <Plane />
        <span className="ml-auto">
          <Bookmark />
        </span>
      </div>
      <div className="px-3 pb-3.5 pt-2 text-[13px] leading-relaxed">
        <p className="font-semibold">좋아요 128개</p>
        <p className="mt-0.5">
          <span className="font-semibold">my.account</span> {c.title}
          {c.body && ` ${c.body}`}
        </p>
        {c.info && <p className="text-[#444]">📍 {c.info}</p>}
        <p className="text-[#2B6CB0]">{c.tags.join(" ")}</p>
        <p className="mt-1 text-[11px] text-[#999]">방금</p>
      </div>
    </div>
  );
}

function Story({
  card,
  photoUrls,
  width,
  song,
}: {
  card: CardData;
  photoUrls: Record<string, string>;
  width: number;
  song: Song;
}) {
  const bg = firstPhoto(card);
  const cw = Math.round(width * 0.84);
  return (
    <div
      className="relative overflow-hidden rounded-[20px] bg-black"
      style={{ width, height: Math.round((width * 16) / 9) }}
    >
      {bg && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={photoUrls[bg]}
          alt=""
          className="absolute inset-0 h-full w-full scale-125 object-cover opacity-70 blur-2xl"
        />
      )}
      <div className="absolute inset-0 bg-black/25" />

      <div className="absolute inset-x-2.5 top-2.5 flex gap-1">
        <span className="h-[2px] flex-1 rounded bg-white" />
        <span className="h-[2px] flex-1 rounded bg-white/40" />
      </div>
      <div className="absolute inset-x-3 top-5 flex items-center gap-2 text-white">
        <span className="size-7 rounded-full border border-white/70 bg-[#E3F4F2]" />
        <span className="text-[12px] font-semibold">my.account</span>
        <span className="text-[11px] text-white/70">방금</span>
      </div>

      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-[54%] overflow-hidden rounded-[4px] shadow-[0_20px_50px_-10px_rgba(0,0,0,0.7)]">
        <Card card={card} photoUrls={photoUrls} width={cw} />
      </div>

      {/* 음악 스티커 */}
      <div
        className="absolute flex max-w-[70%] items-center gap-2 rounded-xl bg-white/95 py-1.5 pl-1.5 pr-3 text-[#111] shadow-lg"
        style={{
          left: "50%",
          bottom: "12%",
          transform: "translateX(-50%) rotate(-3deg)",
        }}
      >
        <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-[#7FCFCB]">
          <IconMusic size={14} />
        </span>
        <span className="min-w-0 leading-tight">
          <span className="block truncate text-[12px] font-bold">
            {song.title}
          </span>
          <span className="block truncate text-[10px] text-[#666]">
            {song.artist}
          </span>
        </span>
      </div>

      <div className="absolute inset-x-3 bottom-3 flex items-center gap-3 text-white">
        <span className="flex h-9 flex-1 items-center rounded-full border border-white/70 px-4 text-[12px]">
          메시지 보내기
        </span>
        <Heart />
        <Plane />
      </div>
    </div>
  );
}

const svg = {
  width: 22,
  height: 22,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.9,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;
const Heart = () => (
  <svg {...svg} aria-hidden>
    <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
  </svg>
);
const Bubble = () => (
  <svg {...svg} aria-hidden>
    <path d="M20 12a8 8 0 1 1-3.2-6.4A8 8 0 0 1 20 12zM20 20l-2.6-2.6" />
  </svg>
);
const Plane = () => (
  <svg {...svg} aria-hidden>
    <path d="M21 3 10 14M21 3l-7 18-4-7-7-4 18-7z" />
  </svg>
);
const Bookmark = () => (
  <svg {...svg} aria-hidden>
    <path d="M6 3h12v18l-6-4-6 4z" />
  </svg>
);

/** 피드/스토리 전환 탭 */
export function ModeTabs({
  mode,
  onMode,
}: {
  mode: PreviewMode;
  onMode: (m: PreviewMode) => void;
}) {
  return (
    <div className="flex gap-1 rounded-full bg-surface p-1">
      {(
        [
          ["feed", "게시물"],
          ["story", "스토리"],
        ] as const
      ).map(([m, label]) => (
        <button
          key={m}
          onClick={() => onMode(m)}
          className={`h-9 rounded-full px-5 text-[14px] font-semibold ${mode === m ? "bg-snow text-night" : "text-snow/70"}`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
