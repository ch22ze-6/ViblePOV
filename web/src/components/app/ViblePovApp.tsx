"use client";

import type Konva from "konva";
import { useCallback, useRef, useState, useSyncExternalStore } from "react";
import Card from "@/components/card/Card";
import type { CardData, Photo, PhotoElement, PovId, PovResult, TextElement } from "@/lib/card/types";
import { buildCard, generate, select, type PovInputs } from "@/lib/mock/ai";
import { SAMPLE_PHOTOS } from "@/lib/mock/samples";
import { POVS, povById } from "@/lib/pov";

/**
 * ViblePOV 앱 목업 (모바일 웹·앱 공통 화면).
 * 기획서 3장 사용자 흐름: 홈 → 사진 고르기(동의) → POV 고르기(정보 입력) → AI 진행 → 편집 → 비교 → 저장
 * AI·업로드·저장은 목업이다. 서버 연동 지점은 lib/mock/ai.ts 의 generate().
 */

type Screen = "home" | "pick" | "pov" | "making" | "editor" | "compare" | "saved";
type Sheet = null | "consent" | "info" | "reasons" | "text" | "photo" | "color" | "povinfo";

const SWATCHES = ["#1C1B19", "#FFFFFF", "#0E3B40", "#F26A2E", "#7FCFCB", "#E889B0"];
const BG_SWATCHES = ["#F5F3EF", "#FFFFFF", "#E3F4F2", "#FDEBE3", "#0E3B40", "#0E0E0E"];
const SAMPLE_INPUTS: Partial<Record<PovId, PovInputs>> = {
  food: { store: "오후의 창가", menu: "시그니처 라떼", price: "6,500원" },
};

const MAKING_STEPS = [
  "사진을 올리는 중",
  "장면과 분위기를 살펴보는 중",
  "비슷한 사진은 한 장만 남기는 중",
  "시선에 맞는 사진을 고르는 중",
  "글을 쓰고 카드를 만드는 중",
];

const clock = () => Date.now();

function useNarrow() {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia("(max-width: 520px)");
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia("(max-width: 520px)").matches,
    () => false,
  );
}

function useWidth() {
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

/* ═════════════ 앱 ═════════════ */

export default function ViblePovApp() {
  const narrow = useNarrow();
  return narrow ? (
    <div className="h-dvh bg-night">
      <App />
    </div>
  ) : (
    <div className="grid min-h-dvh place-items-center bg-night bg-[radial-gradient(60%_50%_at_50%_40%,rgba(127,207,203,0.16),transparent)] p-6">
      <div className="relative h-[min(860px,calc(100dvh-48px))] w-[400px] rounded-[56px] border-[10px] border-[#1B2A2F] bg-night shadow-[0_40px_120px_-30px_rgba(0,0,0,0.8)]">
        <div className="absolute inset-0 overflow-hidden rounded-[46px]">
          <StatusBar />
          <div className="absolute inset-x-0 bottom-0 top-11">
            <App />
          </div>
        </div>
      </div>
    </div>
  );
}

function StatusBar() {
  return (
    <div className="relative flex h-11 items-center justify-between px-8 text-[15px] font-semibold text-snow">
      <span>9:41</span>
      <span className="absolute left-1/2 top-2 h-7 w-28 -translate-x-1/2 rounded-full bg-black" />
      <span className="flex items-center gap-1.5">
        <svg width="17" height="11" viewBox="0 0 17 11" fill="currentColor" aria-hidden>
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

function App() {
  const [screen, setScreen] = useState<Screen>("home");
  const [sheet, setSheet] = useState<Sheet>(null);
  const [consented, setConsented] = useState(false);
  const [library, setLibrary] = useState<Photo[]>(SAMPLE_PHOTOS);
  const [picked, setPicked] = useState<string[]>([]);
  const [pov, setPov] = useState<PovId>("daily");
  const [inputs, setInputs] = useState(SAMPLE_INPUTS);
  const [results, setResults] = useState<Partial<Record<PovId, PovResult>>>({});
  const [making, setMaking] = useState({ step: 0, progress: 0 });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [past, setPast] = useState<{ pov: PovId; card: CardData }[]>([]);
  const [future, setFuture] = useState<{ pov: PovId; card: CardData }[]>([]);
  const [compareWith, setCompareWith] = useState<PovId>("food");
  const lastEdit = useRef({ key: "", at: 0 });
  const stageRef = useRef<Konva.Stage>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);

  const photos = library.filter((p) => picked.includes(p.id));
  const photoUrls = Object.fromEntries(library.map((p) => [p.id, p.url]));
  const card = results[pov]?.card;
  const selEl = card?.elements.find((e) => e.id === selectedId);
  const selText = selEl?.type === "text" ? selEl : null;
  const selPhoto = selEl?.type === "photo" ? selEl : null;

  /* ── 흐름 ── */

  const openPicker = () => {
    setScreen("pick");
    if (!consented) setSheet("consent");
  };

  const addFiles = (files: FileList | null) => {
    if (!files?.length) return;
    const added: Photo[] = Array.from(files).map((f, i) => ({ id: `up-${clock()}-${i}`, url: URL.createObjectURL(f), name: f.name }));
    setLibrary((prev) => [...added, ...prev]);
    setPicked((prev) => [...added.map((a) => a.id), ...prev]);
    setScreen("pick");
    if (!consented) setSheet("consent");
  };

  /** 모든 POV를 미리 만들어 둔다 (POV를 바꿀 때 기다리지 않게, 기획서 10장) */
  const prefetch = (list: Photo[], first: PovId) => {
    POVS.filter((p) => p.id !== first).forEach((p) => {
      void generate(list, p.id, inputs[p.id] ?? {}, (r) => setResults((prev) => ({ ...prev, [p.id]: r })));
    });
  };

  const startMaking = () => {
    setSheet(null);
    setScreen("making");
    setResults({});
    setPast([]);
    setFuture([]);
    setSelectedId(null);
    setMaking({ step: 0, progress: 0 });
    const list = photos;
    // 진행 화면 연출 (실제로는 GET /api/projects/{id}/cards 상태를 따라감)
    MAKING_STEPS.forEach((_, i) => setTimeout(() => setMaking({ step: i, progress: (i + 1) / MAKING_STEPS.length }), i * 700));
    void generate(list, pov, inputs[pov] ?? {}, (r) => setResults((prev) => ({ ...prev, [pov]: r })));
    setTimeout(
      () => {
        setScreen("editor");
        setSheet("reasons");
        prefetch(list, pov);
      },
      MAKING_STEPS.length * 700 + 300,
    );
  };

  /* ── 편집 ── */

  const commit = (next: CardData, key: string) => {
    if (!card) return;
    const now = clock();
    if (lastEdit.current.key !== key || now - lastEdit.current.at > 800) {
      setPast((h) => [...h.slice(-40), { pov, card }]);
      setFuture([]);
    }
    lastEdit.current = { key, at: now };
    setResults((prev) => ({ ...prev, [pov]: { ...prev[pov]!, card: next } }));
  };

  const undo = () => {
    const last = past.at(-1);
    if (!last || !results[last.pov]?.card) return;
    setPast((h) => h.slice(0, -1));
    setFuture((f) => [...f, { pov: last.pov, card: results[last.pov]!.card! }]);
    setResults((prev) => ({ ...prev, [last.pov]: { ...prev[last.pov]!, card: last.card } }));
    setPov(last.pov);
    lastEdit.current = { key: "", at: 0 };
  };

  const redo = () => {
    const next = future.at(-1);
    if (!next || !results[next.pov]?.card) return;
    setFuture((f) => f.slice(0, -1));
    setPast((h) => [...h, { pov: next.pov, card: results[next.pov]!.card! }]);
    setResults((prev) => ({ ...prev, [next.pov]: { ...prev[next.pov]!, card: next.card } }));
    setPov(next.pov);
  };

  const patchSelected = (changes: Partial<TextElement> | Partial<PhotoElement>, key: string) => {
    if (!card) return;
    commit({ ...card, elements: card.elements.map((el) => (el.id === selectedId ? ({ ...el, ...changes } as typeof el) : el)) }, key);
  };

  const onSelect = (id: string | null) => {
    setSelectedId(id);
    const el = card?.elements.find((e) => e.id === id);
    if (el?.type === "text") setSheet("text");
    else if (el?.type === "photo") setSheet("photo");
    else setSheet(null);
  };

  const setInput = (target: PovId, key: string, value: string) => {
    const next = { ...(inputs[target] ?? {}), [key]: value };
    setInputs((prev) => ({ ...prev, [target]: next }));
    const sel = results[target]?.selection;
    if (sel) {
      const { card: rebuilt, fixes } = buildCard(sel, photos, next);
      setResults((prev) => ({ ...prev, [target]: { ...prev[target]!, card: rebuilt, fixes } }));
    }
  };

  const save = () => {
    if (!card) return;
    setSelectedId(null);
    setSheet(null);
    setTimeout(() => {
      const stage = stageRef.current;
      if (stage) {
        const a = document.createElement("a");
        a.href = stage.toDataURL({ pixelRatio: card.canvas.width / stage.width(), mimeType: "image/png" });
        a.download = `viblepov-${pov}.png`;
        a.click();
      }
      setScreen("saved");
    }, 60);
  };

  /* ── 화면 ── */

  const fileInputs = (
    <>
      <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => (addFiles(e.target.files), (e.target.value = ""))} />
      <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => (addFiles(e.target.files), (e.target.value = ""))} />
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
        />
      )}

      {screen === "pick" && (
        <Picker
          library={library}
          picked={picked}
          onToggle={(id) => setPicked((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))}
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
          onNext={() => (povById(pov).inputs.length ? setSheet("info") : startMaking())}
        />
      )}

      {screen === "making" && <Making photos={photos} pov={pov} step={making.step} progress={making.progress} selection={results[pov]?.selection} />}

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
        <BottomSheet onClose={() => (setSheet(null), setScreen("home"))} title="사진을 올리기 전에">
          <ul className="space-y-3 text-[15px] leading-relaxed text-snow/80">
            <li className="flex gap-3">
              <Dot />
              <span>
                카드를 만들기 위해 사진을 <b className="text-snow">비공개로 저장</b>해요.
              </span>
            </li>
            <li className="flex gap-3">
              <Dot />
              <span>
                사진을 분석하려고 <b className="text-snow">외부 AI 서비스로 전송</b>해요.
              </span>
            </li>
            <li className="flex gap-3">
              <Dot />
              <span>
                사진은 <b className="text-snow">24시간 뒤 자동으로 삭제</b>돼요. 만든 카드 이미지는 남아요.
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

      {sheet === "info" && (
        <BottomSheet onClose={() => setSheet(null)} title={`${povById(pov).name} 정보`}>
          <InfoFields pov={pov} values={inputs[pov] ?? {}} onChange={(k, v) => setInputs((prev) => ({ ...prev, [pov]: { ...(prev[pov] ?? {}), [k]: v } }))} />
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

      {screen === "editor" && sheet === "reasons" && results[pov]?.selection && (
        <BottomSheet onClose={() => setSheet(null)} title="AI가 이렇게 골랐어요" compact>
          <ol className="-mx-5 flex snap-x gap-2 overflow-x-auto px-5">
            {results[pov]!.selection!.picks.map((pick, i) => (
              <li key={pick.photoId} className="flex w-[260px] shrink-0 snap-start items-center gap-3 rounded-2xl bg-surface2 p-2.5 pr-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photoUrls[pick.photoId]} alt="" className="size-14 shrink-0 rounded-xl object-cover" />
                <div className="min-w-0">
                  <p className="text-[12px] font-semibold text-aqua">{i + 1}번째 사진</p>
                  <p className="text-[14px] leading-snug">{pick.reason}</p>
                </div>
              </li>
            ))}
          </ol>
          {results[pov]!.selection!.excluded.length > 0 && (
            <p className="mt-3 text-[13px] text-mute">흔들리거나 비슷한 사진 {results[pov]!.selection!.excluded.length}장은 뺐어요.</p>
          )}
        </BottomSheet>
      )}

      {screen === "editor" && sheet === "text" && selText && (
        <BottomSheet onClose={() => onSelect(null)} title="글" compact>
          <textarea
            id="edit-text"
            value={selText.text}
            rows={2}
            onChange={(e) => patchSelected({ text: e.target.value }, `text-${selText.id}`)}
            className="w-full resize-none rounded-2xl bg-surface2 p-4 text-[16px] leading-relaxed text-snow outline-none focus:ring-2 focus:ring-aqua"
          />
          {selText.maxChars && (
            <p className={`mt-1 text-right text-[13px] ${selText.text.length > selText.maxChars ? "text-orange" : "text-mute"}`}>
              {selText.text.length} / {selText.maxChars}
            </p>
          )}
          <div className="mt-3 flex items-center gap-3">
            {SWATCHES.map((c) => (
              <button
                key={c}
                aria-label={`글자색 ${c}`}
                onClick={() => patchSelected({ color: c }, `color-${selText.id}`)}
                className={`size-9 rounded-full ring-offset-2 ring-offset-surface ${selText.color.toUpperCase() === c ? "ring-2 ring-aqua" : ""}`}
                style={{ background: c, boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.15)" }}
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
            onChange={(e) => patchSelected({ fontSize: Number(e.target.value) }, `size-${selText.id}`)}
            className="mt-5 w-full accent-aqua"
          />
        </BottomSheet>
      )}

      {screen === "editor" && sheet === "photo" && selPhoto && (
        <BottomSheet onClose={() => onSelect(null)} title="사진 바꾸기" compact>
          <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1">
            {photos.map((p) => (
              <button key={p.id} onClick={() => patchSelected({ photoId: p.id, reason: "직접 고른 사진이에요" }, `photo-${selPhoto.id}`)} className="shrink-0">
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
                onClick={() => commit({ ...card, canvas: { ...card.canvas, background: c } }, "bg")}
                className={`size-11 rounded-2xl ring-offset-2 ring-offset-surface ${card.canvas.background.toUpperCase() === c ? "ring-2 ring-aqua" : ""}`}
                style={{ background: c, boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.15)" }}
              />
            ))}
          </div>
        </BottomSheet>
      )}

      {screen === "editor" && sheet === "povinfo" && (
        <BottomSheet onClose={() => setSheet(null)} title={`${povById(pov).name} 정보`} compact>
          {povById(pov).inputs.length ? (
            <InfoFields pov={pov} values={inputs[pov] ?? {}} onChange={(k, v) => setInput(pov, k, v)} />
          ) : (
            <p className="text-[15px] text-mute">일상 카드는 따로 넣을 정보가 없어요.</p>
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
}: {
  onCamera: () => void;
  onGallery: () => void;
  onSample: () => void;
  recent: Partial<Record<PovId, PovResult>>;
  photoUrls: Record<string, string>;
}) {
  const made = POVS.filter((p) => recent[p.id]?.card);
  return (
    <div className="flex h-full flex-col overflow-y-auto px-5 pb-8">
      <div className="flex items-center justify-between pt-3">
        <Logo />
        <button aria-label="내 작업" className="grid size-11 place-items-center rounded-full bg-surface">
          <IconUser />
        </button>
      </div>

      <h1 className="mt-8 text-[30px] font-bold leading-[1.15] tracking-[-0.02em]">
        사진을 넣고
        <br />
        시선만 고르세요
      </h1>
      <p className="mt-3 text-[15px] leading-relaxed text-mute">고르기, 글쓰기, 카드 디자인까지 한 번에 끝나요.</p>

      <div className="mt-7 grid grid-cols-2 gap-3">
        <BigAction label="사진 찍기" onClick={onCamera} icon={<IconCamera />} />
        <BigAction label="갤러리에서" onClick={onGallery} icon={<IconGallery />} />
      </div>

      <button onClick={onSample} className="mt-3 flex h-14 items-center justify-between rounded-2xl bg-surface px-5 text-left">
        <span>
          <span className="block text-[15px] font-semibold">샘플 카페 사진 8장으로 해보기</span>
        </span>
        <IconArrow />
      </button>

      <div className="mt-9 flex items-end justify-between">
        <h2 className="text-[19px] font-bold">시선 고르기</h2>
        <span className="text-[13px] text-mute">같은 사진, 다른 카드</span>
      </div>
      <div className="-mx-5 mt-4 flex gap-3 overflow-x-auto px-5 pb-1">
        {POVS.map((p, i) => (
          <div key={p.id} className="relative h-44 w-32 shrink-0 overflow-hidden rounded-3xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={SAMPLE_PHOTOS[[0, 3, 5, 6][i]].url} alt="" className="absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
            <div className="absolute inset-x-3 bottom-3">
              <p className="text-[17px] font-bold">{p.name}</p>
              <p className="text-[12px] leading-snug text-white/75">{p.tagline}</p>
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
                <Card card={recent[p.id]!.card!} photoUrls={photoUrls} width={112} />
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
      <TopBar onBack={onBack} title="사진 고르기" right={<span className="text-[15px] font-semibold text-aqua">{picked.length}장</span>} />
      <p className="px-5 pb-4 text-[15px] text-mute">8장 정도 고르면 가장 좋아요.</p>
      <div className="grid flex-1 auto-rows-min grid-cols-3 gap-1 overflow-y-auto px-1 pb-28">
        <button onClick={onAdd} className="grid aspect-square place-items-center bg-surface text-mute">
          <span className="grid justify-items-center gap-1 text-[12px]">
            <IconPlus />
            다른 사진
          </span>
        </button>
        {library.map((p) => {
          const n = picked.indexOf(p.id);
          return (
            <button key={p.id} onClick={() => onToggle(p.id)} className="relative aspect-square overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.url} alt={p.name} className={`h-full w-full object-cover transition ${n >= 0 ? "scale-95 rounded-xl" : ""}`} />
              <span
                className={`absolute right-2 top-2 grid size-6 place-items-center rounded-full border-2 text-[12px] font-bold ${
                  n >= 0 ? "border-aqua bg-aqua text-night" : "border-white/80 bg-black/20"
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
        <h1 className="text-[26px] font-bold leading-tight tracking-[-0.02em]">어떤 시선으로 올릴까요?</h1>
        <p className="mt-2 text-[15px] text-mute">사진 {photos.length}장이 시선에 따라 다른 카드가 돼요.</p>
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
                        style={{ zIndex: 3 - i, transform: `rotate(${(i - 1) * 6}deg)` }}
                      />
                    );
                  })}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[17px] font-bold">{p.name}</p>
                  <p className={`text-[13px] leading-snug ${on ? "text-night/70" : "text-mute"}`}>{p.tagline}</p>
                </div>
                <span className={`grid size-6 shrink-0 place-items-center rounded-full border-2 ${on ? "border-night bg-night" : "border-mute/50"}`}>
                  {on && <span className="size-2 rounded-full bg-aqua" />}
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <FloatingCta onClick={onNext}>{povById(pov).name} 카드 만들기</FloatingCta>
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
      <p className="text-[13px] font-semibold text-aqua">{povById(pov).name} 시선</p>
      <h1 className="mt-1 text-[26px] font-bold leading-tight tracking-[-0.02em]">{MAKING_STEPS[step]}</h1>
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
          <div className="h-full rounded-full bg-aqua transition-all duration-700" style={{ width: `${progress * 100}%` }} />
        </div>
        <p className="mt-3 text-[13px] text-mute">가게 이름이나 가격은 AI가 지어내지 않아요.</p>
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
        <button onClick={onCompare} className="ml-auto flex h-10 items-center gap-1.5 rounded-full bg-surface px-3.5 text-[14px] font-semibold">
          <IconCompare /> 비교
        </button>
        <button onClick={onSave} disabled={!card} className="h-10 rounded-full bg-aqua px-4 text-[14px] font-bold text-night disabled:opacity-40">
          저장
        </button>
      </div>

      <div ref={ref} className="flex min-h-0 flex-1 items-center justify-center">
        {w > 0 && (
          <div className="relative" style={{ width: cw, height: cw * 1.25 }}>
            {card ? (
              <div className="overflow-hidden rounded-[6px] shadow-[0_30px_60px_-24px_rgba(0,0,0,0.7)]">
                <Card card={card} photoUrls={photoUrls} width={cw} editable selectedId={selectedId} onSelect={onSelect} onChange={onMove} stageRef={stageRef} />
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
              <button key={p.id} onClick={() => onPov(p.id)} className="grid justify-items-center gap-1.5">
                <span
                  className={`relative block size-[58px] overflow-hidden rounded-2xl ${on ? "ring-2 ring-aqua ring-offset-2 ring-offset-night" : "opacity-70"}`}
                >
                  {first ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={photoUrls[first]} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <span className="block h-full w-full animate-pulse bg-surface" />
                  )}
                </span>
                <span className={`text-[13px] ${on ? "font-semibold text-aqua" : "text-mute"}`}>{p.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 툴바 */}
      <div className="relative mx-4 mb-4 mt-4 flex h-16 shrink-0 items-center justify-around rounded-full bg-surface px-2">
        <Tool label="글" on={sheet === "text"} onClick={() => onSelect(card?.elements.find((e) => e.type === "text")?.id ?? null)}>
          <IconText />
        </Tool>
        <Tool label="사진" on={sheet === "photo"} onClick={() => onSelect(card?.elements.find((e) => e.type === "photo")?.id ?? null)}>
          <IconGallery small />
        </Tool>
        <button
          onClick={() => onTool("reasons")}
          aria-label="AI가 고른 이유"
          className={`-mt-8 grid size-16 place-items-center rounded-full shadow-[0_10px_30px_-8px_rgba(127,207,203,0.8)] ${sheet === "reasons" ? "bg-snow text-night" : "bg-aqua text-night"}`}
        >
          <IconSpark />
        </button>
        <Tool label="배경" on={sheet === "color"} onClick={() => onTool("color")}>
          <IconPalette />
        </Tool>
        <Tool label="정보" on={sheet === "povinfo"} onClick={() => onTool("povinfo")}>
          <IconInfo />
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
      <div className="overflow-hidden rounded-[4px]" style={{ width: cw, height: cw * 1.25 }}>
        {results[p]?.card ? <Card card={results[p]!.card!} photoUrls={photoUrls} width={cw} /> : <div className="h-full w-full animate-pulse bg-surface" />}
      </div>
      <p className={`mt-3 text-[15px] font-bold ${p === pov ? "text-aqua" : ""}`}>{povById(p).name}</p>
      <p className="text-[13px] text-mute">{povById(p).design}</p>
    </button>
  );
  return (
    <div className="flex h-full flex-col">
      <TopBar onBack={onBack} title="나란히 비교" />
      <div ref={ref} className="flex-1 overflow-y-auto px-5">
        <p className="text-[15px] text-mute">같은 사진인데 고른 사진, 글, 디자인이 모두 달라요.</p>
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

function Saved({ card, photoUrls, onEdit, onNew }: { card: CardData; photoUrls: Record<string, string>; onEdit: () => void; onNew: () => void }) {
  return (
    <div className="flex h-full flex-col items-center overflow-y-auto px-5 pb-6 pt-8 text-center">
      <div className="rotate-[-3deg] overflow-hidden rounded-[4px] shadow-[0_30px_60px_-20px_rgba(0,0,0,0.8)]">
        <Card card={card} photoUrls={photoUrls} width={200} />
      </div>
      <span className="mt-8 grid size-12 place-items-center rounded-full bg-aqua text-night">
        <IconCheck />
      </span>
      <h1 className="mt-4 text-[24px] font-bold tracking-[-0.02em]">갤러리에 저장했어요</h1>
      <p className="mt-2 text-[15px] text-mute">1080×1350 · 인스타그램 4:5</p>
      <div className="mt-auto grid w-full gap-2 pt-8">
        <button className="flex h-14 items-center justify-between rounded-2xl bg-surface px-5 text-left">
          <span>
            <span className="block text-[15px] font-semibold">PC에서 이어서 편집</span>
            <span className="block text-[13px] text-mute">로그인하면 같은 디자인으로 열려요</span>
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

/* ═════════════ 부품 ═════════════ */

function InfoFields({ pov, values, onChange }: { pov: PovId; values: PovInputs; onChange: (k: string, v: string) => void }) {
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
      <p className="mt-3 text-[13px] leading-relaxed text-mute">AI는 이 정보를 지어내지 않아요. 비워두면 카드에서 빠져요.</p>
    </>
  );
}

function BottomSheet({ title, children, onClose, compact }: { title: string; children: React.ReactNode; onClose: () => void; compact?: boolean }) {
  return (
    <div className="absolute inset-0 z-20 flex flex-col justify-end">
      {!compact && <button aria-label="닫기" onClick={onClose} className="absolute inset-0 bg-black/55 backdrop-blur-[2px]" />}
      <div
        className={`relative rounded-t-[28px] bg-surface px-5 pb-8 pt-3 shadow-[0_-20px_40px_-20px_rgba(0,0,0,0.6)] ${compact ? "mb-[104px] mx-2 rounded-[28px] pb-5" : ""}`}
      >
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-white/20" />
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-[19px] font-bold">{title}</h2>
          <button onClick={onClose} aria-label="닫기" className="grid size-9 place-items-center rounded-full bg-surface2 text-mute">
            <IconClose />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function TopBar({ onBack, title, right }: { onBack: () => void; title: string; right?: React.ReactNode }) {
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

function FloatingCta({ children, onClick, disabled }: { children: React.ReactNode; onClick: () => void; disabled?: boolean }) {
  return (
    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-night via-night/90 to-transparent px-5 pb-6 pt-10">
      <PrimaryButton onClick={onClick} disabled={disabled}>
        {children}
      </PrimaryButton>
    </div>
  );
}

function PrimaryButton({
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

function GhostButton({ children, onClick }: { children: React.ReactNode; onClick?: () => void }) {
  return (
    <button onClick={onClick} className="h-14 w-full rounded-2xl bg-surface2 text-[16px] font-semibold text-snow">
      {children}
    </button>
  );
}

function BigAction({ label, icon, onClick }: { label: string; icon: React.ReactNode; onClick: () => void }) {
  return (
    <button onClick={onClick} className="flex h-28 flex-col justify-between rounded-3xl bg-aqua p-4 text-left text-night">
      {icon}
      <span className="text-[17px] font-bold">{label}</span>
    </button>
  );
}

function RoundButton({ children, label, onClick, disabled }: { children: React.ReactNode; label: string; onClick: () => void; disabled?: boolean }) {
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

function Tool({ children, label, on, onClick }: { children: React.ReactNode; label: string; on: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} className={`grid min-w-11 justify-items-center gap-0.5 text-[11px] font-medium ${on ? "text-aqua" : "text-snow/80"}`}>
      {children}
      {label}
    </button>
  );
}

const Dot = () => <span className="mt-2 size-1.5 shrink-0 rounded-full bg-aqua" />;

function Logo() {
  return (
    <div className="flex items-center gap-2">
      <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden>
        <circle cx="11" cy="14" r="9" fill="#7FCFCB" />
        <circle cx="17" cy="14" r="9" fill="#F26A2E" opacity="0.9" />
        <path d="M14 7.2a9 9 0 0 1 0 13.6a9 9 0 0 1 0-13.6z" fill="#E3F4F2" />
      </svg>
      <span className="text-[19px] font-extrabold tracking-[-0.02em]">ViblePOV</span>
    </div>
  );
}

/* 아이콘 */
const S = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
const IconBack = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" {...S} aria-hidden>
    <path d="M15 5l-7 7 7 7" />
  </svg>
);
const IconUndo = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" {...S} aria-hidden>
    <path d="M9 14 4 9l5-5" />
    <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
  </svg>
);
const IconRedo = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" {...S} aria-hidden>
    <path d="m15 14 5-5-5-5" />
    <path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13" />
  </svg>
);
const IconCompare = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" {...S} aria-hidden>
    <rect x="3" y="4" width="8" height="16" rx="2" />
    <rect x="13" y="4" width="8" height="16" rx="2" strokeDasharray="3 3" />
  </svg>
);
const IconCamera = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" {...S} aria-hidden>
    <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
    <circle cx="12" cy="13" r="3.5" />
  </svg>
);
const IconGallery = ({ small }: { small?: boolean }) => (
  <svg width={small ? 22 : 28} height={small ? 22 : 28} viewBox="0 0 24 24" {...S} aria-hidden>
    <rect x="3" y="4" width="18" height="16" rx="3" />
    <circle cx="9" cy="10" r="2" />
    <path d="m21 16-5-5-9 9" />
  </svg>
);
const IconArrow = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" {...S} aria-hidden>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);
const IconPlus = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" {...S} aria-hidden>
    <path d="M12 5v14M5 12h14" />
  </svg>
);
const IconUser = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" {...S} aria-hidden>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
  </svg>
);
const IconText = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" {...S} aria-hidden>
    <path d="M5 6V4h14v2M12 4v16M9 20h6" />
  </svg>
);
const IconPalette = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" {...S} aria-hidden>
    <path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 2-2s-1-2 0-3 2-.5 3-.5A4 4 0 0 0 21 11c0-4.4-4-8-9-8z" />
    <circle cx="7.5" cy="11" r="1" />
    <circle cx="11" cy="7" r="1" />
    <circle cx="16" cy="8.5" r="1" />
  </svg>
);
const IconInfo = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" {...S} aria-hidden>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v5M12 8h.01" />
  </svg>
);
const IconSpark = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    <path d="M12 2.5c.6 4.6 2.9 6.9 7.5 7.5-4.6.6-6.9 2.9-7.5 7.5-.6-4.6-2.9-6.9-7.5-7.5 4.6-.6 6.9-2.9 7.5-7.5z" />
    <path d="M19 15c.3 2 1.3 3 3 3.3-1.7.3-2.7 1.3-3 3.2-.3-1.9-1.3-2.9-3-3.2 1.7-.3 2.7-1.3 3-3.3z" />
  </svg>
);
const IconClose = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" {...S} aria-hidden>
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
);
const IconCheck = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" {...S} strokeWidth={2.6} aria-hidden>
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </svg>
);
