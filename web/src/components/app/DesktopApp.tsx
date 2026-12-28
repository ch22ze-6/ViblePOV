"use client";

import { useMemo, useState } from "react";
import Card from "@/components/card/Card";
import type { CardData, Photo, PovId } from "@/lib/card/types";
import { buildCard, select, type PovInputs } from "@/lib/mock/ai";
import { groupByMood } from "@/lib/mock/moods";
import { recommendMusic } from "@/lib/mock/music";
import { SAMPLE_PHOTOS } from "@/lib/mock/samples";
import { POVS, povById } from "@/lib/pov";
import {
  BG_SWATCHES,
  Dot,
  GhostButton,
  IconBack,
  IconCheck,
  IconClose,
  IconCompare,
  IconGallery,
  IconEye,
  IconInfo,
  IconMusic,
  MusicList,
  IconPalette,
  IconPlus,
  IconRedo,
  IconSpark,
  IconText,
  IconUndo,
  InfoFields,
  Logo,
  MAKING_STEPS,
  PrimaryButton,
  SWATCHES,
  useWidth,
  type Sheet,
} from "./shared";
import { captionOf, PostPreview } from "./Preview";
import type { Flow } from "./useFlow";

/**
 * PC 웹 화면 (기획서 2장: PC는 세밀한 편집, POV 결과 비교).
 * 상태는 모바일과 같은 useFlow 를 쓴다.
 */

const preview = (photos: Photo[], pov: PovId, inputs: PovInputs): CardData =>
  buildCard(select(photos, pov), photos, inputs).card;
const urlsOf = (list: Photo[]) =>
  Object.fromEntries(list.map((p) => [p.id, p.url]));

export function DesktopApp({ f, onMobile }: { f: Flow; onMobile: () => void }) {
  const {
    screen,
    setScreen,
    sheet,
    setSheet,
    setConsented,
    setPicked,
    card,
    fileRef,
    past,
    future,
    undo,
    redo,
    save,
  } = f;
  const [dragging, setDragging] = useState(false);

  return (
    <div
      className="flex h-dvh flex-col bg-night text-snow"
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(e) => e.currentTarget === e.target && setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        f.addFiles(e.dataTransfer.files);
      }}
    >
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => (f.addFiles(e.target.files), (e.target.value = ""))}
      />

      {/* 상단 바 */}
      <header className="flex h-16 shrink-0 items-center gap-6 border-b border-white/[0.06] px-8">
        <button onClick={() => setScreen("home")} aria-label="처음으로">
          <Logo />
        </button>
        {screen !== "home" && <Steps screen={screen} />}
        <div className="ml-auto flex items-center gap-2">
          {screen === "editor" && (
            <>
              <IconButton
                label="되돌리기"
                onClick={undo}
                disabled={!past.length}
              >
                <IconUndo />
              </IconButton>
              <IconButton
                label="다시 하기"
                onClick={redo}
                disabled={!future.length}
              >
                <IconRedo />
              </IconButton>
              <button
                onClick={() => (f.setSelectedId(null), setScreen("preview"))}
                className="ml-2 flex h-10 items-center gap-2 rounded-full bg-surface px-4 text-[14px] font-semibold"
              >
                <IconEye /> 올렸을 때 보기
              </button>
              <button
                onClick={() => setScreen("compare")}
                className="ml-2 flex h-10 items-center gap-2 rounded-full bg-surface px-4 text-[14px] font-semibold"
              >
                <IconCompare /> 네 가지 비교
              </button>
              <button
                onClick={save}
                disabled={!card}
                className="h-10 rounded-full bg-aqua px-5 text-[14px] font-bold text-night disabled:opacity-40"
              >
                이미지 저장
              </button>
              <span className="mx-2 h-6 w-px bg-white/10" />
            </>
          )}
          <button
            onClick={onMobile}
            className="flex h-10 items-center gap-2 rounded-full px-4 text-[14px] font-medium text-mute hover:bg-surface hover:text-snow"
          >
            <svg
              width="14"
              height="18"
              viewBox="0 0 14 18"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              aria-hidden
            >
              <rect x="1" y="1" width="12" height="16" rx="3" />
              <path d="M5.5 14h3" />
            </svg>
            모바일 화면
          </button>
          <button className="h-10 rounded-full border border-white/15 px-4 text-[14px] font-semibold">
            로그인
          </button>
        </div>
      </header>

      <div className="relative min-h-0 flex-1">
        {screen === "home" && (
          <Home
            onUpload={f.openPicker}
            onSample={() => {
              setPicked(SAMPLE_PHOTOS.map((p) => p.id));
              f.openPicker();
            }}
          />
        )}
        {screen === "pick" && <Pick f={f} />}
        {screen === "pov" && <PovSelect f={f} />}
        {screen === "making" && <Making f={f} />}
        {screen === "editor" && <Editor f={f} />}
        {screen === "compare" && <Compare f={f} />}
        {screen === "preview" && card && <PreviewScreen f={f} />}
        {screen === "saved" && card && <Saved f={f} />}

        {dragging && (
          <div className="pointer-events-none absolute inset-4 z-30 grid place-items-center rounded-[32px] border-2 border-dashed border-aqua bg-night/85">
            <p className="text-[22px] font-bold text-aqua">
              여기에 사진을 놓으세요
            </p>
          </div>
        )}
      </div>

      {/* 동의 (기획서 8장) */}
      {sheet === "consent" && (
        <Modal
          title="사진을 올리기 전에"
          onClose={() => (setSheet(null), setScreen("home"))}
        >
          <ul className="space-y-3 text-[15px] leading-relaxed text-snow/80">
            <li className="flex gap-3">
              <Dot />
              <span>
                카드를 만들기 위해 사진을{" "}
                <b className="text-snow">비공개로 저장</b>해요.
              </span>
            </li>
            <li className="flex gap-3">
              <Dot />
              <span>
                사진을 분석하려고{" "}
                <b className="text-snow">외부 AI 서비스로 전송</b>해요.
              </span>
            </li>
            <li className="flex gap-3">
              <Dot />
              <span>
                사진은 <b className="text-snow">24시간 뒤 자동으로 삭제</b>돼요.
                만든 카드 이미지는 남아요.
              </span>
            </li>
          </ul>
          <div className="mt-7 grid grid-cols-[1fr_2fr] gap-2">
            <GhostButton onClick={() => (setSheet(null), setScreen("home"))}>
              취소
            </GhostButton>
            <PrimaryButton onClick={() => (setConsented(true), setSheet(null))}>
              동의하고 계속
            </PrimaryButton>
          </div>
        </Modal>
      )}
    </div>
  );
}

/* ═════════════ 화면 ═════════════ */

const STEP_LABELS: [Flow["screen"], string][] = [
  ["pick", "사진"],
  ["pov", "시선"],
  ["making", "AI"],
  ["editor", "편집"],
  ["saved", "저장"],
];

function Steps({ screen }: { screen: Flow["screen"] }) {
  const idx = Math.max(
    0,
    STEP_LABELS.findIndex(
      ([s]) =>
        s ===
        (screen === "compare" || screen === "preview" ? "editor" : screen),
    ),
  );
  return (
    <ol className="flex items-center gap-1 text-[13px]">
      {STEP_LABELS.map(([s, label], i) => (
        <li key={s} className="flex items-center gap-1">
          <span
            className={`rounded-full px-3 py-1 ${i === idx ? "bg-aqua/15 font-semibold text-aqua" : i < idx ? "text-snow/70" : "text-mute/60"}`}
          >
            {label}
          </span>
          {i < STEP_LABELS.length - 1 && (
            <span className="text-mute/40">·</span>
          )}
        </li>
      ))}
    </ol>
  );
}

function Home({
  onUpload,
  onSample,
}: {
  onUpload: () => void;
  onSample: () => void;
}) {
  const cards = useMemo(
    () =>
      POVS.map((p) => ({
        pov: p,
        card: preview(
          SAMPLE_PHOTOS,
          p.id,
          p.id === "food"
            ? {
                store: "오후의 창가",
                menu: "수플레 팬케이크",
                price: "13,000원",
              }
            : {},
        ),
      })),
    [],
  );
  const urls = useMemo(() => urlsOf(SAMPLE_PHOTOS), []);
  return (
    <div className="h-full overflow-y-auto">
      <section className="mx-auto grid max-w-[1240px] grid-cols-[minmax(0,5fr)_minmax(0,7fr)] items-center gap-12 px-8 py-14">
        <div>
          <h1 className="text-[52px] font-bold leading-[1.08] tracking-[-0.03em]">
            사진을 넣고
            <br />
            시선만 고르세요
          </h1>
          <p className="mt-5 max-w-md text-[17px] leading-relaxed text-mute">
            AI가 시선에 맞는 사진을 고르고, 글을 쓰고, 카드 디자인까지 완성해요.
            고치는 건 그다음에 필요할 때만.
          </p>
          <button
            onClick={onUpload}
            className="mt-9 flex w-full max-w-md items-center gap-5 rounded-3xl border-2 border-dashed border-aqua/40 bg-surface/60 p-6 text-left transition hover:border-aqua"
          >
            <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-aqua text-night">
              <IconGallery />
            </span>
            <span>
              <span className="block text-[17px] font-bold">사진 올리기</span>
              <span className="block text-[14px] text-mute">
                끌어다 놓거나 눌러서 여러 장을 한 번에
              </span>
            </span>
          </button>
          <button
            onClick={onSample}
            className="mt-3 flex h-14 w-full max-w-md items-center justify-between rounded-2xl bg-surface px-6 text-[15px] font-semibold"
          >
            샘플 사진 8장으로 해보기
            <span className="text-aqua">→</span>
          </button>
        </div>

        <div className="relative">
          <p className="mb-5 text-[15px] text-mute">
            같은 사진 8장, 네 가지 시선
          </p>
          <div className="grid grid-cols-4 gap-4">
            {cards.map(({ pov, card }, i) => (
              <div
                key={pov.id}
                style={{ transform: `translateY(${[24, 0, 36, 12][i]}px)` }}
              >
                <CardBox card={card} urls={urls} />
                <p className="mt-3 text-[15px] font-bold">{pov.name}</p>
                <p className="text-[13px] text-mute">{pov.design}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

function Pick({ f }: { f: Flow }) {
  const { library, picked, setPicked, setPov, fileRef, setScreen } = f;
  const [byMood, setByMood] = useState(false);
  const toggle = (id: string) =>
    setPicked((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  return (
    <div className="grid h-full grid-cols-[minmax(0,1fr)_340px]">
      <div className="overflow-y-auto px-8 py-8">
        <h1 className="text-[28px] font-bold tracking-[-0.02em]">
          사진 고르기
        </h1>
        <p className="mt-1 text-[15px] text-mute">
          8장 정도 고르면 가장 좋아요. 사진을 화면에 끌어다 놓아도 돼요.
        </p>
        <div className="mt-5 flex items-center gap-3">
          <div className="flex gap-1 rounded-full bg-surface p-1">
            {(
              [
                [false, "전체"],
                [true, "분위기별"],
              ] as const
            ).map(([v, label]) => (
              <button
                key={label}
                onClick={() => setByMood(v)}
                className={`h-9 rounded-full px-4 text-[14px] font-semibold ${byMood === v ? "bg-snow text-night" : "text-snow/70"}`}
              >
                {label}
              </button>
            ))}
          </div>
          {byMood && (
            <p className="text-[13px] text-mute">
              분위기·날짜·장소가 비슷한 사진끼리 AI가 묶었어요
            </p>
          )}
        </div>

        {byMood ? (
          <div className="mt-6 space-y-8">
            {groupByMood(library).map((g) => {
              const all = g.photoIds.every((id) => picked.includes(id));
              return (
                <section key={g.id}>
                  <div className="mb-3 flex items-end gap-3">
                    <div>
                      <h2 className="text-[18px] font-bold">{g.title}</h2>
                      <p className="text-[13px] text-mute">
                        {g.when} · 사진 {g.photoIds.length}장 ·{" "}
                        {g.mood.map((m) => `#${m}`).join(" ")}
                      </p>
                    </div>
                    <button
                      onClick={() =>
                        all
                          ? setPicked((prev) =>
                              prev.filter((id) => !g.photoIds.includes(id)),
                            )
                          : (setPicked(g.photoIds), setPov(g.pov))
                      }
                      className={`ml-auto h-9 rounded-full px-4 text-[13px] font-semibold ${all ? "bg-aqua text-night" : "bg-surface text-snow hover:bg-surface2"}`}
                    >
                      {all
                        ? "이 묶음 선택됨"
                        : `이 묶음으로 · ${povById(g.pov).name} 추천`}
                    </button>
                  </div>
                  <div className="grid grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-3">
                    {g.photoIds.map((id) => {
                      const p = library.find((x) => x.id === id)!;
                      return (
                        <Tile
                          key={id}
                          p={p}
                          n={picked.indexOf(id)}
                          onClick={() => toggle(id)}
                        />
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-[repeat(auto-fill,minmax(160px,1fr))] gap-3">
            <button
              onClick={() => fileRef.current?.click()}
              className="grid aspect-square place-items-center rounded-2xl border-2 border-dashed border-white/15 text-mute hover:border-aqua hover:text-aqua"
            >
              <span className="grid justify-items-center gap-2 text-[14px]">
                <IconPlus />
                사진 추가
              </span>
            </button>
            {library.map((p) => (
              <Tile
                key={p.id}
                p={p}
                n={picked.indexOf(p.id)}
                onClick={() => toggle(p.id)}
              />
            ))}
          </div>
        )}
      </div>
      <aside className="flex flex-col border-l border-white/[0.06] p-6">
        <p className="text-[15px] text-mute">고른 사진</p>
        <p className="mt-1 text-[40px] font-bold leading-none">
          {picked.length}
          <span className="ml-1 text-[17px] font-medium text-mute">장</span>
        </p>
        <div className="mt-6 grid grid-cols-4 gap-1.5">
          {picked.map((id) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={id}
              src={library.find((p) => p.id === id)?.url}
              alt=""
              className="aspect-square w-full rounded-lg object-cover"
            />
          ))}
        </div>
        <p className="mt-auto text-[13px] leading-relaxed text-mute">
          사진은 비공개로 보관되고 24시간 뒤 자동으로 지워져요.
        </p>
        <PrimaryButton
          className="mt-4"
          disabled={picked.length < 2}
          onClick={() => setScreen("pov")}
        >
          다음: 시선 고르기
        </PrimaryButton>
      </aside>
    </div>
  );
}

function Tile({ p, n, onClick }: { p: Photo; n: number; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="relative aspect-square overflow-hidden rounded-2xl"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={p.url}
        alt={p.name}
        className={`h-full w-full object-cover transition ${n >= 0 ? "" : "opacity-60 hover:opacity-90"}`}
      />
      {n >= 0 && (
        <span className="absolute inset-0 rounded-2xl ring-[3px] ring-inset ring-aqua" />
      )}
      <span
        className={`absolute right-2.5 top-2.5 grid size-7 place-items-center rounded-full border-2 text-[13px] font-bold ${
          n >= 0
            ? "border-aqua bg-aqua text-night"
            : "border-white/80 bg-black/25"
        }`}
      >
        {n >= 0 ? n + 1 : ""}
      </span>
    </button>
  );
}

function PovSelect({ f }: { f: Flow }) {
  const { photos, pov, setPov, inputs, setInputs, startMaking, setScreen } = f;
  const urls = useMemo(() => urlsOf(photos), [photos]);
  const previews = useMemo(
    () =>
      Object.fromEntries(
        POVS.map((p) => [p.id, preview(photos, p.id, inputs[p.id] ?? {})]),
      ) as Record<PovId, CardData>,
    [photos, inputs],
  );
  const def = povById(pov);
  return (
    <div className="grid h-full grid-cols-[minmax(0,1fr)_360px]">
      <div className="overflow-y-auto px-8 py-8">
        <button
          onClick={() => setScreen("pick")}
          className="flex items-center gap-1 text-[14px] text-mute hover:text-snow"
        >
          <IconBack /> 사진 고르기
        </button>
        <h1 className="mt-3 text-[28px] font-bold tracking-[-0.02em]">
          어떤 시선으로 올릴까요?
        </h1>
        <p className="mt-1 text-[15px] text-mute">
          사진 {photos.length}장으로 미리 만들어 본 결과예요. 마음에 드는 시선을
          고르세요.
        </p>
        <div className="mt-8 grid grid-cols-4 gap-5">
          {POVS.map((p) => {
            const on = p.id === pov;
            return (
              <button
                key={p.id}
                onClick={() => setPov(p.id)}
                className={`rounded-3xl p-3 text-left transition ${on ? "bg-aqua text-night" : "bg-surface hover:bg-surface2"}`}
              >
                <CardBox card={previews[p.id]} urls={urls} />
                <div className="flex items-center justify-between px-1 pb-1 pt-4">
                  <div>
                    <p className="text-[17px] font-bold">{p.name}</p>
                    <p
                      className={`text-[13px] ${on ? "text-night/70" : "text-mute"}`}
                    >
                      {p.tagline}
                    </p>
                  </div>
                  <span
                    className={`grid size-6 shrink-0 place-items-center rounded-full border-2 ${on ? "border-night bg-night" : "border-mute/50"}`}
                  >
                    {on && <span className="size-2 rounded-full bg-aqua" />}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
      <aside className="flex flex-col overflow-y-auto border-l border-white/[0.06] p-6">
        <p className="text-[13px] font-semibold text-aqua">{def.name} 시선</p>
        <h2 className="mt-1 text-[22px] font-bold">{def.tagline}</h2>
        <dl className="mt-5 grid grid-cols-[4.5rem_1fr] gap-y-2 text-[14px]">
          <dt className="text-mute">고를 사진</dt>
          <dd>{def.picks}</dd>
          <dt className="text-mute">글</dt>
          <dd>{def.copy}</dd>
          <dt className="text-mute">디자인</dt>
          <dd>{def.design}</dd>
        </dl>
        {def.inputs.length > 0 && (
          <div className="mt-7 border-t border-white/[0.06] pt-6">
            <InfoFields
              pov={pov}
              values={inputs[pov] ?? {}}
              onChange={(k, v) =>
                setInputs((prev) => ({
                  ...prev,
                  [pov]: { ...(prev[pov] ?? {}), [k]: v },
                }))
              }
            />
          </div>
        )}
        <PrimaryButton className="mt-auto" onClick={startMaking}>
          {def.name} 카드 만들기
        </PrimaryButton>
      </aside>
    </div>
  );
}

function Making({ f }: { f: Flow }) {
  const { photos, pov, making, results } = f;
  const sel = results[pov]?.selection;
  const picks = new Set(sel?.picks.map((p) => p.photoId));
  const excluded = new Set(sel?.excluded.map((p) => p.photoId));
  const step = making.step;
  return (
    <div className="mx-auto grid h-full max-w-[1100px] grid-cols-[360px_minmax(0,1fr)] items-center gap-14 px-8">
      <div>
        <p className="text-[13px] font-semibold text-aqua">
          {povById(pov).name} 시선
        </p>
        <h1 className="mt-2 text-[32px] font-bold leading-tight tracking-[-0.02em]">
          카드를 만들고 있어요
        </h1>
        <ol className="mt-8 space-y-4">
          {MAKING_STEPS.map((label, i) => (
            <li
              key={label}
              className={`flex items-center gap-3 text-[16px] transition ${i < step ? "text-snow/60" : i === step ? "font-semibold text-snow" : "text-mute/50"}`}
            >
              <span
                className={`grid size-6 shrink-0 place-items-center rounded-full text-[12px] ${
                  i < step
                    ? "bg-aqua text-night"
                    : i === step
                      ? "border-2 border-aqua"
                      : "border-2 border-white/15"
                }`}
              >
                {i < step ? <IconCheck /> : null}
              </span>
              {label}
            </li>
          ))}
        </ol>
        <p className="mt-10 text-[13px] text-mute">
          가게 이름이나 가격은 AI가 지어내지 않아요.
        </p>
      </div>
      <div className="relative grid grid-cols-4 gap-3 overflow-hidden rounded-3xl">
        {photos.slice(0, 12).map((p) => {
          const dim = step >= 2 && excluded.has(p.id);
          const pick = step >= 3 && picks.has(p.id);
          return (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={p.id}
              src={p.url}
              alt=""
              className={`aspect-square w-full rounded-2xl object-cover transition duration-500 ${dim ? "opacity-25 grayscale" : ""} ${pick ? "ring-[3px] ring-aqua ring-offset-4 ring-offset-night" : ""} ${step >= 3 && !pick && !dim ? "opacity-40" : ""}`}
            />
          );
        })}
        {step < 3 && (
          <div className="pointer-events-none absolute inset-x-0 h-32 animate-[scan_1.6s_ease-in-out_infinite] bg-gradient-to-b from-transparent via-aqua/30 to-transparent motion-reduce:hidden" />
        )}
      </div>
    </div>
  );
}

const TOOLS: {
  id: Exclude<Sheet, null | "consent" | "info">;
  label: string;
  icon: React.ReactNode;
}[] = [
  { id: "reasons", label: "AI 이유", icon: <IconSpark /> },
  { id: "text", label: "글", icon: <IconText /> },
  { id: "photo", label: "사진", icon: <IconGallery small /> },
  { id: "color", label: "배경", icon: <IconPalette /> },
  { id: "povinfo", label: "정보", icon: <IconInfo /> },
  { id: "music", label: "음악", icon: <IconMusic /> },
];

function Editor({ f }: { f: Flow }) {
  const {
    pov,
    setPov,
    results,
    photos,
    photoUrls,
    card,
    selectedId,
    setSelectedId,
    onSelect,
    commit,
    stageRef,
    sheet,
    setSheet,
    selText,
    selPhoto,
    patchSelected,
    inputs,
    setInput,
  } = f;
  const [ref, w] = useWidth();
  const [hRef, h] = useHeight();
  const cw = Math.floor(Math.min(w - 80, (h - 140) * 0.8, 620));
  const panel = sheet ?? "reasons";

  const openTool = (id: (typeof TOOLS)[number]["id"]) => {
    if (id === "text")
      return onSelect(
        card?.elements.find((e) => e.type === "text")?.id ?? null,
      );
    if (id === "photo")
      return onSelect(
        card?.elements.find((e) => e.type === "photo")?.id ?? null,
      );
    setSelectedId(null);
    setSheet(id);
  };

  return (
    <div className="grid h-full grid-cols-[88px_minmax(0,1fr)_360px]">
      {/* 도구 */}
      <nav className="flex flex-col items-center gap-2 border-r border-white/[0.06] py-6">
        {TOOLS.map((t) => (
          <button
            key={t.id}
            onClick={() => openTool(t.id)}
            className={`grid w-16 justify-items-center gap-1 rounded-2xl py-3 text-[12px] font-medium ${panel === t.id ? "bg-aqua/15 text-aqua" : "text-snow/70 hover:bg-surface"}`}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </nav>

      {/* 캔버스 */}
      <div
        ref={(n) => {
          ref(n);
          return hRef(n);
        }}
        className="flex min-h-0 flex-col items-center justify-center gap-6 bg-[radial-gradient(60%_60%_at_50%_45%,rgba(127,207,203,0.08),transparent)]"
      >
        {cw > 0 && (
          <>
            <div style={{ width: cw, height: cw * 1.25 }} className="relative">
              {card ? (
                <div className="overflow-hidden rounded-[6px] shadow-[0_40px_80px_-30px_rgba(0,0,0,0.8)]">
                  <Card
                    card={card}
                    photoUrls={photoUrls}
                    width={cw}
                    editable
                    selectedId={selectedId}
                    onSelect={onSelect}
                    onChange={(c) => commit(c, "move")}
                    stageRef={stageRef}
                  />
                </div>
              ) : (
                <div className="absolute inset-0 animate-pulse rounded-[6px] bg-surface" />
              )}
            </div>
            <div className="flex gap-1 rounded-full bg-surface p-1">
              {POVS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => (setPov(p.id), setSelectedId(null))}
                  className={`flex h-10 items-center gap-2 rounded-full pl-1 pr-4 text-[14px] font-semibold ${p.id === pov ? "bg-snow text-night" : "text-snow/70 hover:text-snow"}`}
                >
                  {results[p.id]?.selection ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={
                        photoUrls[results[p.id]!.selection!.picks[0].photoId]
                      }
                      alt=""
                      className="size-8 rounded-full object-cover"
                    />
                  ) : (
                    <span className="size-8 animate-pulse rounded-full bg-surface2" />
                  )}
                  {p.name}
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      {/* 패널 */}
      <aside className="overflow-y-auto border-l border-white/[0.06] p-6">
        {panel === "reasons" && results[pov]?.selection && (
          <>
            <PanelTitle>AI가 이렇게 골랐어요</PanelTitle>
            <ol className="space-y-3">
              {results[pov]!.selection!.picks.map((pick, i) => (
                <li
                  key={pick.photoId}
                  className="flex gap-3 rounded-2xl bg-surface p-3"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photoUrls[pick.photoId]}
                    alt=""
                    className="size-16 shrink-0 rounded-xl object-cover"
                  />
                  <div className="min-w-0">
                    <p className="text-[12px] font-semibold text-aqua">
                      {i + 1}번째 사진
                    </p>
                    <p className="text-[14px] leading-snug">{pick.reason}</p>
                  </div>
                </li>
              ))}
            </ol>
            {results[pov]!.selection!.excluded.length > 0 && (
              <p className="mt-4 text-[13px] text-mute">
                흔들리거나 비슷한 사진{" "}
                {results[pov]!.selection!.excluded.length}장은 뺐어요.
              </p>
            )}
            <p className="mt-6 text-[13px] leading-relaxed text-mute">
              카드의 사진이나 글을 누르면 바로 고칠 수 있고, 끌어서 옮길 수
              있어요.
            </p>
          </>
        )}

        {panel === "text" &&
          (selText ? (
            <>
              <PanelTitle onClose={() => onSelect(null)}>글</PanelTitle>
              <textarea
                id="pc-text"
                value={selText.text}
                rows={3}
                onChange={(e) =>
                  patchSelected({ text: e.target.value }, `text-${selText.id}`)
                }
                className="w-full resize-none rounded-2xl bg-surface p-4 text-[16px] leading-relaxed outline-none focus:ring-2 focus:ring-aqua"
              />
              {selText.maxChars && (
                <p
                  className={`mt-1 text-right text-[13px] ${selText.text.length > selText.maxChars ? "text-orange" : "text-mute"}`}
                >
                  {selText.text.length} / {selText.maxChars}
                </p>
              )}
              <Label>글자색</Label>
              <Swatches
                values={SWATCHES}
                current={selText.color}
                onPick={(c) =>
                  patchSelected({ color: c }, `color-${selText.id}`)
                }
              />
              <Label>글자 크기</Label>
              <input
                id="pc-size"
                type="range"
                min={0.018}
                max={0.08}
                step={0.002}
                value={selText.fontSize}
                onChange={(e) =>
                  patchSelected(
                    { fontSize: Number(e.target.value) },
                    `size-${selText.id}`,
                  )
                }
                className="w-full accent-aqua"
              />
            </>
          ) : (
            <Hint>카드에서 글을 눌러 고르세요.</Hint>
          ))}

        {panel === "photo" &&
          (selPhoto ? (
            <>
              <PanelTitle onClose={() => onSelect(null)}>
                사진 바꾸기
              </PanelTitle>
              <div className="grid grid-cols-3 gap-2">
                {photos.map((p) => (
                  <button
                    key={p.id}
                    onClick={() =>
                      patchSelected(
                        { photoId: p.id, reason: "직접 고른 사진이에요" },
                        `photo-${selPhoto.id}`,
                      )
                    }
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={p.url}
                      alt={p.name}
                      className={`aspect-square w-full rounded-xl object-cover ${p.id === selPhoto.photoId ? "ring-2 ring-aqua ring-offset-2 ring-offset-night" : "opacity-75 hover:opacity-100"}`}
                    />
                  </button>
                ))}
              </div>
            </>
          ) : (
            <Hint>카드에서 사진을 눌러 고르세요.</Hint>
          ))}

        {panel === "color" && card && (
          <>
            <PanelTitle>배경색</PanelTitle>
            <Swatches
              values={BG_SWATCHES}
              current={card.canvas.background}
              square
              onPick={(c) =>
                commit(
                  { ...card, canvas: { ...card.canvas, background: c } },
                  "bg",
                )
              }
            />
          </>
        )}

        {panel === "music" && (
          <>
            <PanelTitle>이 카드에 어울리는 곡</PanelTitle>
            <MusicList pov={pov} />
          </>
        )}

        {panel === "povinfo" && (
          <>
            <PanelTitle>{povById(pov).name} 정보</PanelTitle>
            {povById(pov).inputs.length ? (
              <InfoFields
                pov={pov}
                values={inputs[pov] ?? {}}
                onChange={(k, v) => setInput(pov, k, v)}
              />
            ) : (
              <Hint>일상 카드는 따로 넣을 정보가 없어요.</Hint>
            )}
          </>
        )}
      </aside>
    </div>
  );
}

function Compare({ f }: { f: Flow }) {
  const { pov, setPov, results, photoUrls, setScreen } = f;
  const [ref, w] = useWidth();
  const cw = Math.floor(Math.min((w - 64 - 3 * 24) / 4, 300));
  return (
    <div ref={ref} className="h-full overflow-y-auto px-8 py-8">
      <button
        onClick={() => setScreen("editor")}
        className="flex items-center gap-1 text-[14px] text-mute hover:text-snow"
      >
        <IconBack /> 편집으로
      </button>
      <h1 className="mt-3 text-[28px] font-bold tracking-[-0.02em]">
        같은 사진, 네 가지 시선
      </h1>
      <p className="mt-1 text-[15px] text-mute">
        고른 사진, 글, 디자인이 모두 달라요. 카드를 누르면 그 시선으로 이어서
        편집해요.
      </p>
      {cw > 0 && (
        <div className="mt-8 flex justify-center gap-6">
          {POVS.map((p) => (
            <button
              key={p.id}
              onClick={() => (setPov(p.id), setScreen("editor"))}
              className="group text-left"
            >
              <div
                className={`overflow-hidden rounded-[6px] transition group-hover:-translate-y-1 ${p.id === pov ? "ring-2 ring-aqua ring-offset-4 ring-offset-night" : ""}`}
                style={{ width: cw, height: cw * 1.25 }}
              >
                {results[p.id]?.card ? (
                  <Card
                    card={results[p.id]!.card!}
                    photoUrls={photoUrls}
                    width={cw}
                  />
                ) : (
                  <div className="h-full w-full animate-pulse bg-surface" />
                )}
              </div>
              <p
                className={`mt-4 text-[17px] font-bold ${p.id === pov ? "text-aqua" : ""}`}
              >
                {p.name}
              </p>
              <p className="text-[13px] text-mute">
                {p.picks} · {p.design}
              </p>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function PreviewScreen({ f }: { f: Flow }) {
  const { card, pov, inputs, photoUrls, setScreen, save } = f;
  const [copied, setCopied] = useState(false);
  const c = captionOf(card!, pov, inputs[pov] ?? {});
  const text =
    [c.title, c.body, c.info && `📍 ${c.info}`].filter(Boolean).join("\n") +
    "\n\n" +
    c.tags.join(" ");
  const song = recommendMusic(pov).tracks[0];
  return (
    <div className="grid h-full grid-cols-[minmax(0,1fr)_360px]">
      <div className="overflow-y-auto px-8 py-8">
        <button
          onClick={() => setScreen("editor")}
          className="flex items-center gap-1 text-[14px] text-mute hover:text-snow"
        >
          <IconBack /> 편집으로
        </button>
        <h1 className="mt-3 text-[28px] font-bold tracking-[-0.02em]">
          올렸을 때 이렇게 보여요
        </h1>
        <p className="mt-1 text-[15px] text-mute">
          카드 하나로 게시물(4:5)과 스토리(9:16)를 같이 확인하세요.
        </p>
        <div className="mt-8 flex items-start justify-center gap-12">
          <figure>
            <PostPreview
              mode="feed"
              card={card!}
              pov={pov}
              inputs={inputs[pov] ?? {}}
              photoUrls={photoUrls}
              width={340}
            />
            <figcaption className="mt-3 text-center text-[13px] text-mute">
              게시물
            </figcaption>
          </figure>
          <figure>
            <PostPreview
              mode="story"
              card={card!}
              pov={pov}
              inputs={inputs[pov] ?? {}}
              photoUrls={photoUrls}
              width={300}
            />
            <figcaption className="mt-3 text-center text-[13px] text-mute">
              스토리
            </figcaption>
          </figure>
        </div>
      </div>
      <aside className="flex flex-col overflow-y-auto border-l border-white/[0.06] p-6">
        <PanelTitle>게시물 글 초안</PanelTitle>
        <p className="whitespace-pre-wrap rounded-2xl bg-surface p-4 text-[14px] leading-relaxed">
          {text}
        </p>
        <button
          onClick={() => {
            navigator.clipboard?.writeText(text);
            setCopied(true);
          }}
          className="mt-2 h-10 rounded-full bg-surface2 text-[14px] font-semibold"
        >
          {copied ? "복사했어요" : "글 복사"}
        </button>
        <Label>함께 올릴 곡</Label>
        <div className="flex items-center gap-3 rounded-2xl bg-surface p-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-aqua text-night">
            <IconMusic size={18} />
          </span>
          <p className="min-w-0 truncate text-[14px] font-semibold">
            {song.title}{" "}
            <span className="font-normal text-mute">· {song.artist}</span>
          </p>
        </div>
        <PrimaryButton className="mt-auto" onClick={save}>
          이미지 저장
        </PrimaryButton>
      </aside>
    </div>
  );
}

function Saved({ f }: { f: Flow }) {
  const { card, pov, photoUrls, setScreen, setPicked, setResults } = f;
  const song = recommendMusic(pov).tracks[0];
  return (
    <div className="mx-auto grid h-full max-w-[960px] grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-center gap-16 px-8">
      <div
        className="justify-self-end overflow-hidden rounded-[6px] shadow-[0_40px_80px_-30px_rgba(0,0,0,0.9)]"
        style={{ transform: "rotate(-3deg)" }}
      >
        <Card card={card!} photoUrls={photoUrls} width={340} />
      </div>
      <div>
        <span className="grid size-12 place-items-center rounded-full bg-aqua text-night">
          <IconCheck />
        </span>
        <h1 className="mt-5 text-[32px] font-bold tracking-[-0.02em]">
          이미지를 저장했어요
        </h1>
        <p className="mt-2 text-[15px] text-mute">
          1080×1350 PNG · 인스타그램 4:5 원본 크기
        </p>
        <div className="mt-6 flex max-w-sm items-center gap-3 rounded-2xl bg-surface p-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-aqua text-night">
            <IconMusic size={18} />
          </span>
          <div className="min-w-0">
            <p className="text-[12px] text-mute">올릴 때 이 곡 어때요?</p>
            <p className="truncate text-[14px] font-semibold">
              {song.title} · {song.artist}
            </p>
          </div>
        </div>
        <div className="mt-4 grid max-w-sm gap-2">
          <PrimaryButton
            onClick={() => {
              setPicked([]);
              setResults({});
              setScreen("home");
            }}
          >
            새 카드 만들기
          </PrimaryButton>
          <GhostButton onClick={() => setScreen("editor")}>
            다시 고치기
          </GhostButton>
        </div>
        <p className="mt-6 text-[13px] text-mute">
          로그인하면 내 작업 목록에서 다시 열 수 있어요.
        </p>
      </div>
    </div>
  );
}

/* ═════════════ 부품 ═════════════ */

function useHeight() {
  const [h, setH] = useState(0);
  const ref = (node: HTMLElement | null) => {
    if (!node) return;
    setH(node.clientHeight);
    const ro = new ResizeObserver(() => setH(node.clientHeight));
    ro.observe(node);
    return () => ro.disconnect();
  };
  return [ref, h] as const;
}

function CardBox({
  card,
  urls,
}: {
  card: CardData;
  urls: Record<string, string>;
}) {
  const [ref, w] = useWidth();
  return (
    <div
      ref={ref}
      className="aspect-[4/5] w-full overflow-hidden rounded-[4px] shadow-[0_20px_40px_-20px_rgba(0,0,0,0.7)]"
    >
      {w > 0 && <Card card={card} photoUrls={urls} width={w} />}
    </div>
  );
}

function Modal({
  title,
  children,
  onClose,
}: {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-40 grid place-items-center">
      <button
        aria-label="닫기"
        onClick={onClose}
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
      />
      <div className="relative w-[440px] rounded-[28px] bg-surface p-7 shadow-2xl">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-[22px] font-bold">{title}</h2>
          <button
            onClick={onClose}
            aria-label="닫기"
            className="grid size-9 place-items-center rounded-full bg-surface2 text-mute"
          >
            <IconClose />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function IconButton({
  children,
  label,
  onClick,
  disabled,
}: {
  children: React.ReactNode;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className="grid size-10 place-items-center rounded-full text-snow hover:bg-surface disabled:text-snow/25"
    >
      {children}
    </button>
  );
}

function PanelTitle({
  children,
  onClose,
}: {
  children: React.ReactNode;
  onClose?: () => void;
}) {
  return (
    <div className="mb-4 flex items-center justify-between">
      <h2 className="text-[19px] font-bold">{children}</h2>
      {onClose && (
        <button
          onClick={onClose}
          className="h-8 rounded-full px-3 text-[13px] font-medium text-mute hover:bg-surface"
        >
          완료
        </button>
      )}
    </div>
  );
}

const Label = ({ children }: { children: React.ReactNode }) => (
  <p className="mb-2 mt-6 text-[13px] font-medium text-mute">{children}</p>
);
const Hint = ({ children }: { children: React.ReactNode }) => (
  <p className="text-[15px] text-mute">{children}</p>
);

function Swatches({
  values,
  current,
  onPick,
  square,
}: {
  values: string[];
  current: string;
  onPick: (c: string) => void;
  square?: boolean;
}) {
  return (
    <div className="flex flex-wrap gap-3">
      {values.map((c) => (
        <button
          key={c}
          aria-label={c}
          onClick={() => onPick(c)}
          className={`${square ? "size-12 rounded-2xl" : "size-9 rounded-full"} ring-offset-2 ring-offset-night ${current.toUpperCase() === c ? "ring-2 ring-aqua" : ""}`}
          style={{
            background: c,
            boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.15)",
          }}
        />
      ))}
    </div>
  );
}
