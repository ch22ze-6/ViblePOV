"use client";

import { useState } from "react";
import type Konva from "konva";
import Card from "@/components/card/Card";
import type { CardData, Photo, PovId, PovResult } from "@/lib/card/types";
import { select } from "@/lib/mock/ai";
import { groupByMood, type MoodGroup } from "@/lib/mock/moods";
import { recommendMusic } from "@/lib/mock/music";
import { SAMPLE_PHOTOS } from "@/lib/mock/samples";
import { POVS, povById } from "@/lib/pov";
import {
  BG_SWATCHES,
  Dot,
  GhostButton,
  InfoFields,
  MAKING_STEPS,
  PrimaryButton,
  SWATCHES,
  useWidth,
  IconArrow,
  IconBack,
  IconCamera,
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
  IconUser,
  Logo,
  type Sheet,
} from "./shared";
import { ModeTabs, PostPreview, type PreviewMode } from "./Preview";
import type { Flow } from "./useFlow";

/** 모바일 앱·모바일 웹 화면 */
export function MobileApp({ f }: { f: Flow }) {
  const {
    screen,
    setScreen,
    sheet,
    setSheet,
    setConsented,
    library,
    picked,
    setPicked,
    pov,
    setPov,
    inputs,
    setInputs,
    results,
    setResults,
    making,
    selectedId,
    setSelectedId,
    past,
    future,
    compareWith,
    setCompareWith,
    stageRef,
    fileRef,
    cameraRef,
    photos,
    photoUrls,
    card,
    selText,
    selPhoto,
    openPicker,
    addFiles,
    startMaking,
    commit,
    undo,
    redo,
    patchSelected,
    onSelect,
    setInput,
    save,
  } = f;

  /* ── 화면 ── */

  const fileInputs = (
    <>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => (addFiles(e.target.files), (e.target.value = ""))}
      />
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        onChange={(e) => (addFiles(e.target.files), (e.target.value = ""))}
      />
    </>
  );

  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-night text-snow">
      {fileInputs}

      {screen === "home" && (
        <Home
          onCamera={() => cameraRef.current?.click()}
          onGallery={openPicker}
          onSample={() => {
            setPicked(SAMPLE_PHOTOS.map((p) => p.id));
            openPicker();
          }}
          recent={results}
          photoUrls={photoUrls}
          groups={f.galleryAllowed ? groupByMood(library) : null}
          onAllowGallery={() => setSheet("gallery")}
          onGroup={f.pickGroup}
        />
      )}

      {screen === "pick" && (
        <Picker
          library={library}
          picked={picked}
          onToggle={(id) =>
            setPicked((prev) =>
              prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
            )
          }
          onAdd={() => fileRef.current?.click()}
          onBack={() => setScreen("home")}
          onNext={() => setScreen("pov")}
        />
      )}

      {screen === "pov" && (
        <PovPicker
          pov={pov}
          photos={photos}
          onPick={setPov}
          onBack={() => setScreen("pick")}
          onNext={() =>
            povById(pov).inputs.length ? setSheet("info") : startMaking()
          }
        />
      )}

      {screen === "making" && (
        <Making
          photos={photos}
          pov={pov}
          step={making.step}
          progress={making.progress}
          selection={results[pov]?.selection}
        />
      )}

      {screen === "editor" && (
        <Editor
          pov={pov}
          results={results}
          photoUrls={photoUrls}
          selectedId={selectedId}
          canUndo={past.length > 0}
          canRedo={future.length > 0}
          stageRef={stageRef}
          onBack={() => setScreen("pov")}
          onUndo={undo}
          onRedo={redo}
          onCompare={() => {
            setSheet(null);
            setSelectedId(null);
            setCompareWith(POVS.find((p) => p.id !== pov)!.id);
            setScreen("compare");
          }}
          onSave={save}
          onPreview={() => {
            setSheet(null);
            setSelectedId(null);
            setScreen("preview");
          }}
          onSelect={onSelect}
          onMove={(c) => commit(c, "move")}
          onPov={(p) => {
            setPov(p);
            setSelectedId(null);
            if (sheet !== "reasons") setSheet(null);
          }}
          onTool={(s) => {
            setSelectedId(null);
            setSheet(sheet === s ? null : s);
          }}
          sheet={sheet}
        />
      )}

      {screen === "preview" && card && (
        <MobilePreview
          card={card}
          pov={pov}
          inputs={inputs[pov] ?? {}}
          photoUrls={photoUrls}
          onBack={() => setScreen("editor")}
          onSave={save}
        />
      )}

      {screen === "compare" && (
        <Compare
          pov={pov}
          other={compareWith}
          results={results}
          photoUrls={photoUrls}
          onOther={setCompareWith}
          onBack={() => setScreen("editor")}
          onChoose={(p) => {
            setPov(p);
            setScreen("editor");
          }}
        />
      )}

      {screen === "saved" && card && (
        <Saved
          card={card}
          pov={pov}
          photoUrls={photoUrls}
          onEdit={() => setScreen("editor")}
          onNew={() => {
            setPicked([]);
            setResults({});
            setScreen("home");
          }}
        />
      )}

      {/* ── 바텀시트 ── */}
      {sheet === "consent" && (
        <BottomSheet
          onClose={() => (setSheet(null), setScreen("home"))}
          title="사진을 올리기 전에"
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
          <PrimaryButton
            className="mt-6"
            onClick={() => {
              setConsented(true);
              setSheet(null);
            }}
          >
            동의하고 사진 고르기
          </PrimaryButton>
        </BottomSheet>
      )}

      {sheet === "gallery" && (
        <BottomSheet
          onClose={() => setSheet(null)}
          title="갤러리 사진을 분위기별로 묶을까요?"
        >
          <ul className="space-y-3 text-[15px] leading-relaxed text-snow/80">
            <li className="flex gap-3">
              <Dot />
              <span>
                최근 30일 사진을 <b className="text-snow">이 휴대폰 안에서만</b>{" "}
                살펴보고, 분위기·날짜·장소가 비슷한 사진끼리 묶어요.
              </span>
            </li>
            <li className="flex gap-3">
              <Dot />
              <span>
                갤러리 사진은 서버로 보내지 않아요.{" "}
                <b className="text-snow">고른 묶음만</b> 카드를 만들 때
                올라가요.
              </span>
            </li>
            <li className="flex gap-3">
              <Dot />
              <span>설정에서 언제든 접근을 끌 수 있어요.</span>
            </li>
          </ul>
          <div className="mt-7 grid grid-cols-[1fr_2fr] gap-2">
            <GhostButton onClick={() => setSheet(null)}>나중에</GhostButton>
            <PrimaryButton
              onClick={() => {
                f.setGalleryAllowed(true);
                setSheet(null);
              }}
            >
              허용하기
            </PrimaryButton>
          </div>
        </BottomSheet>
      )}

      {sheet === "info" && (
        <BottomSheet
          onClose={() => setSheet(null)}
          title={`${povById(pov).name} 정보`}
        >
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
          <div className="mt-6 grid grid-cols-[1fr_2fr] gap-2">
            <GhostButton
              onClick={() => {
                setInputs((prev) => ({ ...prev, [pov]: {} }));
                startMaking();
              }}
            >
              건너뛰기
            </GhostButton>
            <PrimaryButton onClick={startMaking}>카드 만들기</PrimaryButton>
          </div>
        </BottomSheet>
      )}

      {screen === "editor" &&
        sheet === "reasons" &&
        results[pov]?.selection && (
          <BottomSheet
            onClose={() => setSheet(null)}
            title="AI가 이렇게 골랐어요"
            compact
          >
            <ol className="-mx-5 flex snap-x gap-2 overflow-x-auto px-5">
              {results[pov]!.selection!.picks.map((pick, i) => (
                <li
                  key={pick.photoId}
                  className="flex w-[260px] shrink-0 snap-start items-center gap-3 rounded-2xl bg-surface2 p-2.5 pr-4"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photoUrls[pick.photoId]}
                    alt=""
                    className="size-14 shrink-0 rounded-xl object-cover"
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
              <p className="mt-3 text-[13px] text-mute">
                흔들리거나 비슷한 사진{" "}
                {results[pov]!.selection!.excluded.length}장은 뺐어요.
              </p>
            )}
          </BottomSheet>
        )}

      {screen === "editor" && sheet === "text" && selText && (
        <BottomSheet onClose={() => onSelect(null)} title="글" compact>
          <textarea
            id="edit-text"
            value={selText.text}
            rows={2}
            onChange={(e) =>
              patchSelected({ text: e.target.value }, `text-${selText.id}`)
            }
            className="w-full resize-none rounded-2xl bg-surface2 p-4 text-[16px] leading-relaxed text-snow outline-none focus:ring-2 focus:ring-aqua"
          />
          {selText.maxChars && (
            <p
              className={`mt-1 text-right text-[13px] ${selText.text.length > selText.maxChars ? "text-orange" : "text-mute"}`}
            >
              {selText.text.length} / {selText.maxChars}
            </p>
          )}
          <div className="mt-3 flex items-center gap-3">
            {SWATCHES.map((c) => (
              <button
                key={c}
                aria-label={`글자색 ${c}`}
                onClick={() =>
                  patchSelected({ color: c }, `color-${selText.id}`)
                }
                className={`size-9 rounded-full ring-offset-2 ring-offset-surface ${selText.color.toUpperCase() === c ? "ring-2 ring-aqua" : ""}`}
                style={{
                  background: c,
                  boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.15)",
                }}
              />
            ))}
          </div>
          <input
            id="edit-size"
            aria-label="글자 크기"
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
            className="mt-5 w-full accent-aqua"
          />
        </BottomSheet>
      )}

      {screen === "editor" && sheet === "photo" && selPhoto && (
        <BottomSheet onClose={() => onSelect(null)} title="사진 바꾸기" compact>
          <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1">
            {photos.map((p) => (
              <button
                key={p.id}
                onClick={() =>
                  patchSelected(
                    { photoId: p.id, reason: "직접 고른 사진이에요" },
                    `photo-${selPhoto.id}`,
                  )
                }
                className="shrink-0"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={p.url}
                  alt={p.name}
                  className={`size-20 rounded-xl object-cover ${p.id === selPhoto.photoId ? "ring-2 ring-aqua ring-offset-2 ring-offset-surface" : "opacity-80"}`}
                />
              </button>
            ))}
          </div>
        </BottomSheet>
      )}

      {screen === "editor" && sheet === "color" && card && (
        <BottomSheet onClose={() => setSheet(null)} title="배경색" compact>
          <div className="flex gap-3">
            {BG_SWATCHES.map((c) => (
              <button
                key={c}
                aria-label={`배경색 ${c}`}
                onClick={() =>
                  commit(
                    { ...card, canvas: { ...card.canvas, background: c } },
                    "bg",
                  )
                }
                className={`size-11 rounded-2xl ring-offset-2 ring-offset-surface ${card.canvas.background.toUpperCase() === c ? "ring-2 ring-aqua" : ""}`}
                style={{
                  background: c,
                  boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.15)",
                }}
              />
            ))}
          </div>
        </BottomSheet>
      )}

      {screen === "editor" && sheet === "music" && (
        <BottomSheet
          onClose={() => setSheet(null)}
          title="이 카드에 어울리는 곡"
          compact
        >
          <MusicList pov={pov} />
        </BottomSheet>
      )}

      {screen === "editor" && sheet === "povinfo" && (
        <BottomSheet
          onClose={() => setSheet(null)}
          title={`${povById(pov).name} 정보`}
          compact
        >
          {povById(pov).inputs.length ? (
            <InfoFields
              pov={pov}
              values={inputs[pov] ?? {}}
              onChange={(k, v) => setInput(pov, k, v)}
            />
          ) : (
            <p className="text-[15px] text-mute">
              일상 카드는 따로 넣을 정보가 없어요.
            </p>
          )}
        </BottomSheet>
      )}
    </div>
  );
}

/* ═════════════ 화면들 ═════════════ */

function Home({
  onCamera,
  onGallery,
  onSample,
  recent,
  photoUrls,
  groups,
  onAllowGallery,
  onGroup,
}: {
  onCamera: () => void;
  onGallery: () => void;
  onSample: () => void;
  recent: Partial<Record<PovId, PovResult>>;
  photoUrls: Record<string, string>;
  groups: MoodGroup[] | null;
  onAllowGallery: () => void;
  onGroup: (g: MoodGroup) => void;
}) {
  const made = POVS.filter((p) => recent[p.id]?.card);
  return (
    <div className="flex h-full flex-col overflow-y-auto px-5 pb-8 [&>*]:shrink-0">
      <div className="flex items-center justify-between pt-3">
        <Logo />
        <button
          aria-label="내 작업"
          className="grid size-11 place-items-center rounded-full bg-surface"
        >
          <IconUser />
        </button>
      </div>

      <h1 className="mt-8 text-[30px] font-bold leading-[1.15] tracking-[-0.02em]">
        사진을 넣고
        <br />
        시선만 고르세요
      </h1>
      <p className="mt-3 text-[15px] leading-relaxed text-mute">
        고르기, 글쓰기, 카드 디자인까지 한 번에 끝나요.
      </p>

      <div className="mt-7 grid grid-cols-2 gap-3">
        <BigAction label="사진 찍기" onClick={onCamera} icon={<IconCamera />} />
        <BigAction
          label="갤러리에서"
          onClick={onGallery}
          icon={<IconGallery />}
        />
      </div>

      <button
        onClick={onSample}
        className="mt-3 flex h-14 items-center justify-between rounded-2xl bg-surface px-5 text-left"
      >
        <span>
          <span className="block text-[15px] font-semibold">
            샘플 사진 8장으로 해보기
          </span>
        </span>
        <IconArrow />
      </button>

      <div className="mt-9 flex items-end justify-between">
        <h2 className="text-[19px] font-bold">분위기별 묶음</h2>
        <span className="text-[13px] text-mute">갤러리에서 자동으로</span>
      </div>
      {groups ? (
        <div className="-mx-5 mt-4 flex shrink-0 items-start gap-3 overflow-x-auto px-5 pb-1">
          {groups.map((g) => (
            <MoodGroupCard
              key={g.id}
              g={g}
              photoUrls={photoUrls}
              onClick={() => onGroup(g)}
            />
          ))}
        </div>
      ) : (
        <button
          onClick={onAllowGallery}
          className="mt-4 flex items-center gap-4 rounded-3xl border border-aqua/30 bg-aqua/[0.08] p-4 text-left"
        >
          <span className="flex shrink-0 -space-x-3">
            {[7, 0, 6].map((i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={i}
                src={SAMPLE_PHOTOS[i].url}
                alt=""
                className="size-11 rounded-xl border-2 border-night object-cover"
              />
            ))}
          </span>
          <span className="min-w-0">
            <span className="block text-[15px] font-semibold">
              같은 분위기 사진끼리 묶어 드려요
            </span>
            <span className="block text-[13px] text-mute">
              갤러리 접근을 허용하면 바로 골라 쓸 수 있어요
            </span>
          </span>
        </button>
      )}

      <div className="mt-9 flex items-end justify-between">
        <h2 className="text-[19px] font-bold">시선 고르기</h2>
        <span className="text-[13px] text-mute">같은 사진, 다른 카드</span>
      </div>
      <div className="-mx-5 mt-4 flex gap-3 overflow-x-auto px-5 pb-1">
        {POVS.map((p, i) => (
          <div
            key={p.id}
            className="relative h-44 w-32 shrink-0 overflow-hidden rounded-3xl"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={SAMPLE_PHOTOS[[7, 2, 0, 3][i]].url}
              alt=""
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
            <div className="absolute inset-x-3 bottom-3">
              <p className="text-[17px] font-bold">{p.name}</p>
              <p className="text-[12px] leading-snug text-white/75">
                {p.tagline}
              </p>
            </div>
          </div>
        ))}
      </div>

      {made.length > 0 && (
        <>
          <h2 className="mt-9 text-[19px] font-bold">최근 만든 카드</h2>
          <div className="-mx-5 mt-4 flex gap-3 overflow-x-auto px-5">
            {made.map((p) => (
              <div key={p.id} className="w-28 shrink-0">
                <Card
                  card={recent[p.id]!.card!}
                  photoUrls={photoUrls}
                  width={112}
                />
                <p className="mt-2 text-[13px] text-mute">{p.name}</p>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function Picker({
  library,
  picked,
  onToggle,
  onAdd,
  onBack,
  onNext,
}: {
  library: Photo[];
  picked: string[];
  onToggle: (id: string) => void;
  onAdd: () => void;
  onBack: () => void;
  onNext: () => void;
}) {
  return (
    <div className="flex h-full flex-col">
      <TopBar
        onBack={onBack}
        title="사진 고르기"
        right={
          <span className="text-[15px] font-semibold text-aqua">
            {picked.length}장
          </span>
        }
      />
      <p className="px-5 pb-4 text-[15px] text-mute">
        8장 정도 고르면 가장 좋아요.
      </p>
      <div className="grid flex-1 auto-rows-min grid-cols-3 gap-1 overflow-y-auto px-1 pb-28">
        <button
          onClick={onAdd}
          className="grid aspect-square place-items-center bg-surface text-mute"
        >
          <span className="grid justify-items-center gap-1 text-[12px]">
            <IconPlus />
            다른 사진
          </span>
        </button>
        {library.map((p) => {
          const n = picked.indexOf(p.id);
          return (
            <button
              key={p.id}
              onClick={() => onToggle(p.id)}
              className="relative aspect-square overflow-hidden"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={p.url}
                alt={p.name}
                className={`h-full w-full object-cover transition ${n >= 0 ? "scale-95 rounded-xl" : ""}`}
              />
              <span
                className={`absolute right-2 top-2 grid size-6 place-items-center rounded-full border-2 text-[12px] font-bold ${
                  n >= 0
                    ? "border-aqua bg-aqua text-night"
                    : "border-white/80 bg-black/20"
                }`}
              >
                {n >= 0 ? n + 1 : ""}
              </span>
            </button>
          );
        })}
      </div>
      <FloatingCta disabled={picked.length < 2} onClick={onNext}>
        다음
      </FloatingCta>
    </div>
  );
}

function PovPicker({
  pov,
  photos,
  onPick,
  onBack,
  onNext,
}: {
  pov: PovId;
  photos: Photo[];
  onPick: (p: PovId) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  return (
    <div className="flex h-full flex-col">
      <TopBar onBack={onBack} title="" />
      <div className="flex-1 overflow-y-auto px-5 pb-28">
        <h1 className="text-[26px] font-bold leading-tight tracking-[-0.02em]">
          어떤 시선으로 올릴까요?
        </h1>
        <p className="mt-2 text-[15px] text-mute">
          사진 {photos.length}장이 시선에 따라 다른 카드가 돼요.
        </p>
        <div className="mt-6 grid gap-3">
          {POVS.map((p) => {
            const on = p.id === pov;
            const sel = select(photos, p.id);
            return (
              <button
                key={p.id}
                onClick={() => onPick(p.id)}
                className={`flex items-center gap-4 rounded-3xl p-3 pr-5 text-left transition ${on ? "bg-aqua text-night" : "bg-surface"}`}
              >
                <div className="flex -space-x-6">
                  {sel.picks.slice(0, 3).map((pick, i) => {
                    const ph = photos.find((x) => x.id === pick.photoId);
                    return (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        key={pick.photoId}
                        src={ph?.url}
                        alt=""
                        className={`size-16 rounded-2xl object-cover ring-2 ${on ? "ring-aqua" : "ring-surface"}`}
                        style={{
                          zIndex: 3 - i,
                          transform: `rotate(${(i - 1) * 6}deg)`,
                        }}
                      />
                    );
                  })}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[17px] font-bold">{p.name}</p>
                  <p
                    className={`text-[13px] leading-snug ${on ? "text-night/70" : "text-mute"}`}
                  >
                    {p.tagline}
                  </p>
                </div>
                <span
                  className={`grid size-6 shrink-0 place-items-center rounded-full border-2 ${on ? "border-night bg-night" : "border-mute/50"}`}
                >
                  {on && <span className="size-2 rounded-full bg-aqua" />}
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <FloatingCta onClick={onNext}>
        {povById(pov).name} 카드 만들기
      </FloatingCta>
    </div>
  );
}

function Making({
  photos,
  pov,
  step,
  progress,
  selection,
}: {
  photos: Photo[];
  pov: PovId;
  step: number;
  progress: number;
  selection?: PovResult["selection"];
}) {
  const picks = new Set(selection?.picks.map((p) => p.photoId));
  const excluded = new Set(selection?.excluded.map((p) => p.photoId));
  return (
    <div className="flex h-full flex-col px-5 pb-10 pt-6">
      <p className="text-[13px] font-semibold text-aqua">
        {povById(pov).name} 시선
      </p>
      <h1 className="mt-1 text-[26px] font-bold leading-tight tracking-[-0.02em]">
        {MAKING_STEPS[step]}
      </h1>
      <div className="relative mt-8 grid grid-cols-3 gap-2 overflow-hidden rounded-3xl">
        {photos.slice(0, 9).map((p) => {
          const dim = step >= 2 && excluded.has(p.id);
          const pick = step >= 3 && picks.has(p.id);
          return (
            <div key={p.id} className="relative aspect-square">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={p.url}
                alt=""
                className={`h-full w-full rounded-2xl object-cover transition duration-500 ${dim ? "opacity-25 grayscale" : ""} ${pick ? "ring-[3px] ring-aqua ring-offset-2 ring-offset-night" : ""} ${step >= 3 && !pick && !dim ? "opacity-50" : ""}`}
              />
            </div>
          );
        })}
        {step < 3 && (
          <div className="pointer-events-none absolute inset-x-0 h-24 animate-[scan_1.6s_ease-in-out_infinite] bg-gradient-to-b from-transparent via-aqua/35 to-transparent motion-reduce:hidden" />
        )}
      </div>
      <div className="mt-auto">
        <div className="h-1.5 overflow-hidden rounded-full bg-surface">
          <div
            className="h-full rounded-full bg-aqua transition-all duration-700"
            style={{ width: `${progress * 100}%` }}
          />
        </div>
        <p className="mt-3 text-[13px] text-mute">
          가게 이름이나 가격은 AI가 지어내지 않아요.
        </p>
      </div>
    </div>
  );
}

function Editor({
  pov,
  results,
  photoUrls,
  selectedId,
  canUndo,
  canRedo,
  stageRef,
  sheet,
  onBack,
  onUndo,
  onRedo,
  onCompare,
  onPreview,
  onSave,
  onSelect,
  onMove,
  onPov,
  onTool,
}: {
  pov: PovId;
  results: Partial<Record<PovId, PovResult>>;
  photoUrls: Record<string, string>;
  selectedId: string | null;
  canUndo: boolean;
  canRedo: boolean;
  stageRef: React.RefObject<Konva.Stage | null>;
  sheet: Sheet;
  onBack: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onCompare: () => void;
  onPreview: () => void;
  onSave: () => void;
  onSelect: (id: string | null) => void;
  onMove: (c: CardData) => void;
  onPov: (p: PovId) => void;
  onTool: (s: Sheet) => void;
}) {
  const [ref, w] = useWidth();
  const card = results[pov]?.card;
  const cw = Math.min(w - 40, 360);
  return (
    <div className="flex h-full flex-col">
      <div className="flex h-14 shrink-0 items-center gap-2 px-4">
        <RoundButton label="뒤로" onClick={onBack}>
          <IconBack />
        </RoundButton>
        <RoundButton label="되돌리기" onClick={onUndo} disabled={!canUndo}>
          <IconUndo />
        </RoundButton>
        <RoundButton label="다시 하기" onClick={onRedo} disabled={!canRedo}>
          <IconRedo />
        </RoundButton>
        <RoundButton
          label="올렸을 때 보기"
          onClick={onPreview}
          disabled={!card}
        >
          <IconEye />
        </RoundButton>
        <button
          onClick={onCompare}
          className="ml-auto flex h-10 items-center gap-1.5 rounded-full bg-surface px-3.5 text-[14px] font-semibold"
        >
          <IconCompare /> 비교
        </button>
        <button
          onClick={onSave}
          disabled={!card}
          className="h-10 rounded-full bg-aqua px-4 text-[14px] font-bold text-night disabled:opacity-40"
        >
          저장
        </button>
      </div>

      <div
        ref={ref}
        className="flex min-h-0 flex-1 items-center justify-center"
      >
        {w > 0 && (
          <div className="relative" style={{ width: cw, height: cw * 1.25 }}>
            {card ? (
              <div className="overflow-hidden rounded-[6px] shadow-[0_30px_60px_-24px_rgba(0,0,0,0.7)]">
                <Card
                  card={card}
                  photoUrls={photoUrls}
                  width={cw}
                  editable
                  selectedId={selectedId}
                  onSelect={onSelect}
                  onChange={onMove}
                  stageRef={stageRef}
                />
              </div>
            ) : (
              <div className="absolute inset-0 animate-pulse rounded-[6px] bg-surface" />
            )}
          </div>
        )}
      </div>

      {/* POV 스트립 */}
      <div className="shrink-0 pt-3">
        <div className="flex justify-center gap-3 px-4">
          {POVS.map((p) => {
            const r = results[p.id];
            const first = r?.selection?.picks[0]?.photoId;
            const on = p.id === pov;
            return (
              <button
                key={p.id}
                onClick={() => onPov(p.id)}
                className="grid justify-items-center gap-1.5"
              >
                <span
                  className={`relative block size-[58px] overflow-hidden rounded-2xl ${on ? "ring-2 ring-aqua ring-offset-2 ring-offset-night" : "opacity-70"}`}
                >
                  {first ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={photoUrls[first]}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="block h-full w-full animate-pulse bg-surface" />
                  )}
                </span>
                <span
                  className={`text-[13px] ${on ? "font-semibold text-aqua" : "text-mute"}`}
                >
                  {p.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 툴바 */}
      <div className="relative mx-4 mb-4 mt-4 flex h-16 shrink-0 items-center justify-around rounded-full bg-surface px-2">
        <Tool
          label="글"
          on={sheet === "text"}
          onClick={() =>
            onSelect(card?.elements.find((e) => e.type === "text")?.id ?? null)
          }
        >
          <IconText />
        </Tool>
        <Tool
          label="사진"
          on={sheet === "photo"}
          onClick={() =>
            onSelect(card?.elements.find((e) => e.type === "photo")?.id ?? null)
          }
        >
          <IconGallery small />
        </Tool>
        <button
          onClick={() => onTool("reasons")}
          aria-label="AI가 고른 이유"
          className={`-mt-8 grid size-16 place-items-center rounded-full shadow-[0_10px_30px_-8px_rgba(127,207,203,0.8)] ${sheet === "reasons" ? "bg-snow text-night" : "bg-aqua text-night"}`}
        >
          <IconSpark />
        </button>
        <Tool
          label="배경"
          on={sheet === "color"}
          onClick={() => onTool("color")}
        >
          <IconPalette />
        </Tool>
        <Tool
          label="정보"
          on={sheet === "povinfo"}
          onClick={() => onTool("povinfo")}
        >
          <IconInfo />
        </Tool>
        <Tool
          label="음악"
          on={sheet === "music"}
          onClick={() => onTool("music")}
        >
          <IconMusic />
        </Tool>
      </div>
    </div>
  );
}

function Compare({
  pov,
  other,
  results,
  photoUrls,
  onOther,
  onBack,
  onChoose,
}: {
  pov: PovId;
  other: PovId;
  results: Partial<Record<PovId, PovResult>>;
  photoUrls: Record<string, string>;
  onOther: (p: PovId) => void;
  onBack: () => void;
  onChoose: (p: PovId) => void;
}) {
  const [ref, w] = useWidth();
  const cw = Math.floor((w - 40 - 12) / 2);
  const col = (p: PovId) => (
    <button onClick={() => onChoose(p)} className="text-left">
      <div
        className="overflow-hidden rounded-[4px]"
        style={{ width: cw, height: cw * 1.25 }}
      >
        {results[p]?.card ? (
          <Card card={results[p]!.card!} photoUrls={photoUrls} width={cw} />
        ) : (
          <div className="h-full w-full animate-pulse bg-surface" />
        )}
      </div>
      <p
        className={`mt-3 text-[15px] font-bold ${p === pov ? "text-aqua" : ""}`}
      >
        {povById(p).name}
      </p>
      <p className="text-[13px] text-mute">{povById(p).design}</p>
    </button>
  );
  return (
    <div className="flex h-full flex-col">
      <TopBar onBack={onBack} title="나란히 비교" />
      <div ref={ref} className="flex-1 overflow-y-auto px-5">
        <p className="text-[15px] text-mute">
          같은 사진인데 고른 사진, 글, 디자인이 모두 달라요.
        </p>
        {w > 0 && (
          <div className="mt-6 flex gap-3">
            {col(pov)}
            {col(other)}
          </div>
        )}
      </div>
      <div className="flex justify-center gap-2 px-5 pb-6 pt-4">
        {POVS.filter((p) => p.id !== pov).map((p) => (
          <button
            key={p.id}
            onClick={() => onOther(p.id)}
            className={`h-11 rounded-full px-5 text-[15px] font-semibold ${p.id === other ? "bg-snow text-night" : "bg-surface"}`}
          >
            {p.name}
          </button>
        ))}
      </div>
    </div>
  );
}

function Saved({
  card,
  pov,
  photoUrls,
  onEdit,
  onNew,
}: {
  card: CardData;
  pov: PovId;
  photoUrls: Record<string, string>;
  onEdit: () => void;
  onNew: () => void;
}) {
  return (
    <div className="flex h-full flex-col items-center overflow-y-auto px-5 pb-6 pt-8 text-center">
      <div className="rotate-[-3deg] overflow-hidden rounded-[4px] shadow-[0_30px_60px_-20px_rgba(0,0,0,0.8)]">
        <Card card={card} photoUrls={photoUrls} width={200} />
      </div>
      <span className="mt-8 grid size-12 place-items-center rounded-full bg-aqua text-night">
        <IconCheck />
      </span>
      <h1 className="mt-4 text-[24px] font-bold tracking-[-0.02em]">
        갤러리에 저장했어요
      </h1>
      <p className="mt-2 text-[15px] text-mute">1080×1350 · 인스타그램 4:5</p>
      <SongHint pov={pov} />
      <div className="mt-auto grid w-full gap-2 pt-6">
        <button className="flex h-14 items-center justify-between rounded-2xl bg-surface px-5 text-left">
          <span>
            <span className="block text-[15px] font-semibold">
              PC에서 이어서 편집
            </span>
            <span className="block text-[13px] text-mute">
              로그인하면 같은 디자인으로 열려요
            </span>
          </span>
          <IconArrow />
        </button>
        <div className="grid grid-cols-2 gap-2">
          <GhostButton onClick={onEdit}>다시 고치기</GhostButton>
          <PrimaryButton onClick={onNew}>새 카드</PrimaryButton>
        </div>
      </div>
    </div>
  );
}

function SongHint({ pov }: { pov: PovId }) {
  const t = recommendMusic(pov).tracks[0];
  return (
    <div className="mt-6 flex w-full items-center gap-3 rounded-2xl bg-surface p-3 text-left">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-aqua text-night">
        <IconMusic size={18} />
      </span>
      <div className="min-w-0">
        <p className="text-[12px] text-mute">올릴 때 이 곡 어때요?</p>
        <p className="truncate text-[14px] font-semibold">
          {t.title} · {t.artist}
        </p>
      </div>
    </div>
  );
}

function MobilePreview({
  card,
  pov,
  inputs,
  photoUrls,
  onBack,
  onSave,
}: {
  card: CardData;
  pov: PovId;
  inputs: Record<string, string>;
  photoUrls: Record<string, string>;
  onBack: () => void;
  onSave: () => void;
}) {
  const [mode, setMode] = useState<PreviewMode>("story");
  const [ref, w] = useWidth();
  return (
    <div className="flex h-full flex-col">
      <TopBar onBack={onBack} title="올렸을 때 보기" />
      <div className="flex justify-center pb-3">
        <ModeTabs mode={mode} onMode={setMode} />
      </div>
      <div
        ref={ref}
        className="flex min-h-0 flex-1 justify-center overflow-y-auto px-5 pb-4"
      >
        {w > 0 && (
          <PostPreview
            mode={mode}
            card={card}
            pov={pov}
            inputs={inputs}
            photoUrls={photoUrls}
            width={Math.min(w - 40, mode === "story" ? 280 : 340)}
          />
        )}
      </div>
      <div className="shrink-0 px-5 pb-5">
        <PrimaryButton onClick={onSave}>갤러리에 저장</PrimaryButton>
      </div>
    </div>
  );
}

function MoodGroupCard({
  g,
  photoUrls,
  onClick,
}: {
  g: MoodGroup;
  photoUrls: Record<string, string>;
  onClick: () => void;
}) {
  const [a, b, c] = g.photoIds;
  return (
    <button
      onClick={onClick}
      className="w-60 shrink-0 rounded-3xl bg-surface p-2.5 text-left"
    >
      <div className="grid h-36 grid-cols-3 grid-rows-2 gap-1 overflow-hidden rounded-2xl">
        {/* eslint-disable @next/next/no-img-element */}
        <img
          src={photoUrls[a]}
          alt=""
          className={`h-full w-full object-cover ${b ? "col-span-2 row-span-2" : "col-span-3 row-span-2"}`}
        />
        {b && (
          <img
            src={photoUrls[b]}
            alt=""
            className={`h-full w-full object-cover ${c ? "" : "row-span-2"}`}
          />
        )}
        {c && (
          <img
            src={photoUrls[c]}
            alt=""
            className="h-full w-full object-cover"
          />
        )}
        {/* eslint-enable @next/next/no-img-element */}
      </div>
      <div className="px-1.5 pb-1 pt-3">
        <p className="text-[16px] font-bold">{g.title}</p>
        <p className="text-[12px] text-mute">
          {g.when} · 사진 {g.photoIds.length}장
        </p>
        <div className="mt-2 flex flex-wrap gap-1">
          {g.mood.map((m) => (
            <span
              key={m}
              className="rounded-full bg-surface2 px-2 py-0.5 text-[11px] text-snow/80"
            >
              #{m}
            </span>
          ))}
        </div>
        <p className="mt-3 flex items-center justify-between text-[13px] font-semibold text-aqua">
          {povById(g.pov).name} 카드로 만들기 <IconArrow />
        </p>
      </div>
    </button>
  );
}

function BottomSheet({
  title,
  children,
  onClose,
  compact,
}: {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
  compact?: boolean;
}) {
  return (
    <div className="absolute inset-0 z-20 flex flex-col justify-end">
      {!compact && (
        <button
          aria-label="닫기"
          onClick={onClose}
          className="absolute inset-0 bg-black/55 backdrop-blur-[2px]"
        />
      )}
      <div
        className={`relative rounded-t-[28px] bg-surface px-5 pb-8 pt-3 shadow-[0_-20px_40px_-20px_rgba(0,0,0,0.6)] ${compact ? "mb-[104px] mx-2 rounded-[28px] pb-5" : ""}`}
      >
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-white/20" />
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-[19px] font-bold">{title}</h2>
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

function TopBar({
  onBack,
  title,
  right,
}: {
  onBack: () => void;
  title: string;
  right?: React.ReactNode;
}) {
  return (
    <div className="flex h-14 shrink-0 items-center gap-3 px-4">
      <RoundButton label="뒤로" onClick={onBack}>
        <IconBack />
      </RoundButton>
      <h1 className="flex-1 text-[17px] font-bold">{title}</h1>
      {right}
    </div>
  );
}

function FloatingCta({
  children,
  onClick,
  disabled,
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-night via-night/90 to-transparent px-5 pb-6 pt-10">
      <PrimaryButton onClick={onClick} disabled={disabled}>
        {children}
      </PrimaryButton>
    </div>
  );
}

function BigAction({
  label,
  icon,
  onClick,
}: {
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="flex h-28 flex-col justify-between rounded-3xl bg-aqua p-4 text-left text-night"
    >
      {icon}
      <span className="text-[17px] font-bold">{label}</span>
    </button>
  );
}

function RoundButton({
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
      onClick={onClick}
      disabled={disabled}
      className="grid size-10 place-items-center rounded-full bg-surface text-snow disabled:text-snow/25"
    >
      {children}
    </button>
  );
}

function Tool({
  children,
  label,
  on,
  onClick,
}: {
  children: React.ReactNode;
  label: string;
  on: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`grid min-w-11 justify-items-center gap-0.5 text-[11px] font-medium ${on ? "text-aqua" : "text-snow/80"}`}
    >
      {children}
      {label}
    </button>
  );
}

export function StatusBar() {
  return (
    <div className="relative flex h-11 items-center justify-between px-8 text-[15px] font-semibold text-snow">
      <span>9:41</span>
      <span className="absolute left-1/2 top-2 h-7 w-28 -translate-x-1/2 rounded-full bg-black" />
      <span className="flex items-center gap-1.5">
        <svg
          width="17"
          height="11"
          viewBox="0 0 17 11"
          fill="currentColor"
          aria-hidden
        >
          <rect x="0" y="7" width="3" height="4" rx="1" />
          <rect x="4.5" y="5" width="3" height="6" rx="1" />
          <rect x="9" y="2.5" width="3" height="8.5" rx="1" />
          <rect x="13.5" y="0" width="3" height="11" rx="1" />
        </svg>
        <span className="h-3 w-6 rounded-[4px] border border-snow/60 p-[2px]">
          <span className="block h-full w-4/5 rounded-[2px] bg-snow" />
        </span>
      </span>
    </div>
  );
}
