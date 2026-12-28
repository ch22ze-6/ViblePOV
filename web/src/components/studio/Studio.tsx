"use client";

import type Konva from "konva";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Card from "@/components/card/Card";
import type { CardData, Photo, PhotoElement, PovId, PovResult, TextElement } from "@/lib/card/types";
import { buildCard, generate, type PovInputs } from "@/lib/mock/ai";
import { SAMPLE_PHOTOS } from "@/lib/mock/samples";
import { POVS, povById } from "@/lib/pov";

/**
 * ViblePOV 스튜디오 (MVP 목업, 한 화면).
 * 왼쪽: 올린 사진 / 가운데: 카드와 POV 전환 / 오른쪽: AI가 고른 이유·정보 입력·편집.
 * AI·업로드·저장은 목업이고, 서버 연동 지점은 lib/mock/ai.ts 의 generate() 하나다.
 */

const SWATCHES = ["#1C1B19", "#FFFFFF", "#0E3B40", "#F26A2E", "#3A5BD9", "#E889B0"];

/** 샘플 입력값 (맛집 정보는 사용자가 넣는 값) */
const SAMPLE_INPUTS: Partial<Record<PovId, PovInputs>> = {
  food: { store: "오후의 창가", menu: "시그니처 라떼", price: "6,500원" },
  travel: { place: "성수동", date: "2027.04.12" },
};

type View = "one" | "all";

/** 이벤트 처리 중에만 부르는 시계 (되돌리기 묶음용) */
const clock = () => Date.now();

/* ───────── hooks ───────── */

function useSize() {
  const [size, setSize] = useState({ w: 0, h: 0 });
  const ref = useCallback((node: HTMLElement | null) => {
    if (!node) return;
    const set = () => setSize({ w: node.clientWidth, h: node.clientHeight });
    set();
    const ro = new ResizeObserver(set);
    ro.observe(node);
    return () => ro.disconnect();
  }, []);
  return [ref, size] as const;
}

function useDesktop() {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia("(min-width: 1024px)");
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia("(min-width: 1024px)").matches,
    () => true,
  );
}

/* ───────── main ───────── */

export default function Studio() {
  const [photos, setPhotos] = useState<Photo[]>(SAMPLE_PHOTOS);
  const [pov, setPov] = useState<PovId>("daily");
  const [view, setView] = useState<View>("one");
  const [results, setResults] = useState<Partial<Record<PovId, PovResult>>>({});
  const [inputs, setInputs] = useState(SAMPLE_INPUTS);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [history, setHistory] = useState<{ pov: PovId; card: CardData }[]>([]);
  const lastEdit = useRef({ key: "", at: 0 });
  const stageRef = useRef<Konva.Stage>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const desktop = useDesktop();

  const resultsRef = useRef(results);
  useEffect(() => {
    resultsRef.current = results;
  }, [results]);

  /** 이미 만든 POV는 다시 만들지 않는다 */
  const ensure = useCallback(
    (target: PovId, list: Photo[] = photos, force = false) => {
      const cur = resultsRef.current[target];
      if (!force && cur && cur.status !== "failed") return;
      void generate(list, target, inputs[target] ?? {}, (r) => setResults((prev) => ({ ...prev, [target]: r })));
    },
    [photos, inputs],
  );

  useEffect(() => {
    const t = setTimeout(() => ensure("daily"), 0);
    return () => clearTimeout(t);
    // 첫 화면에서 한 번만
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const result = results[pov];
  const card = result?.card;
  const busy = !result || result.status === "pending" || result.status === "processing";

  const choosePov = (p: PovId) => {
    setPov(p);
    setSelectedId(null);
    ensure(p);
  };

  const showAll = () => {
    setView("all");
    setSelectedId(null);
    POVS.forEach((p) => ensure(p.id));
  };

  /** 카드 수정 + 되돌리기 기록 (같은 요소를 연달아 고치면 한 번으로 묶음) */
  const edit = (next: CardData, key = "move") => {
    if (!card) return;
    const now = clock();
    if (lastEdit.current.key !== key || now - lastEdit.current.at > 800) {
      setHistory((h) => [...h.slice(-30), { pov, card }]);
    }
    lastEdit.current = { key, at: now };
    setResults((prev) => ({ ...prev, [pov]: { ...prev[pov]!, card: next } }));
  };

  const undo = () => {
    const last = history.at(-1);
    if (!last) return;
    setHistory((h) => h.slice(0, -1));
    setResults((prev) => ({ ...prev, [last.pov]: { ...prev[last.pov]!, card: last.card } }));
    setPov(last.pov);
    setView("one");
    lastEdit.current = { key: "", at: 0 };
  };

  const patchEl = (changes: Partial<TextElement> | Partial<PhotoElement>, key: string) => {
    if (!card) return;
    edit({ ...card, elements: card.elements.map((el) => (el.id === selectedId ? ({ ...el, ...changes } as typeof el) : el)) }, key);
  };

  const setInput = (key: string, value: string) => {
    const next = { ...(inputs[pov] ?? {}), [key]: value };
    setInputs((prev) => ({ ...prev, [pov]: next }));
    // 글만 다시 채운다 (AI 다시 부르지 않음)
    if (result?.selection) {
      const { card: rebuilt, fixes } = buildCard(result.selection, photos, next);
      setResults((prev) => ({ ...prev, [pov]: { ...prev[pov]!, card: rebuilt, fixes } }));
    }
  };

  const addPhotos = (files: FileList | null) => {
    if (!files?.length) return;
    const added: Photo[] = Array.from(files).map((f, i) => ({
      id: `up-${Date.now()}-${i}`,
      url: URL.createObjectURL(f),
      name: f.name,
    }));
    const list = [...photos, ...added];
    setPhotos(list);
    setResults({});
    resultsRef.current = {};
    setHistory([]);
    setSelectedId(null);
    if (view === "all") POVS.forEach((p) => ensure(p.id, list, true));
    else ensure(pov, list, true);
  };

  const exportPng = () => {
    if (!card) return;
    setSelectedId(null);
    setTimeout(() => {
      const stage = stageRef.current;
      if (!stage) return;
      const a = document.createElement("a");
      a.href = stage.toDataURL({ pixelRatio: card.canvas.width / stage.width(), mimeType: "image/png" });
      a.download = `viblepov-${pov}.png`;
      a.click();
    }, 60);
  };

  const photoUrls = Object.fromEntries(photos.map((p) => [p.id, p.url]));
  const selected = card?.elements.find((e) => e.id === selectedId);
  const usedOrder = new Map(result?.selection?.picks.map((p, i) => [p.photoId, i + 1]) ?? []);
  const excluded = new Map(result?.selection?.excluded.map((e) => [e.photoId, e.why]) ?? []);

  return (
    <div className="flex min-h-dvh flex-col bg-white text-ink lg:h-dvh lg:overflow-hidden">
      {/* 상단 바 */}
      <header className="flex h-16 shrink-0 items-center gap-4 border-b border-line px-4 lg:px-6">
        <Logo />
        <div className="hidden h-6 w-px bg-line sm:block" />
        <p className="hidden truncate text-[15px] font-medium sm:block">성수 카페 기록</p>
        <div className="ml-auto flex items-center gap-2">
          <button
            onClick={undo}
            disabled={!history.length}
            aria-label="되돌리기"
            className="grid size-11 place-items-center rounded-full text-ink hover:bg-mist disabled:text-line"
          >
            <IconUndo />
          </button>
          <button
            onClick={exportPng}
            disabled={!card || view === "all"}
            className="flex h-11 items-center gap-2 rounded-full bg-ink px-5 text-[15px] font-semibold text-white disabled:bg-line disabled:text-muted"
          >
            <IconDownload />
            <span className="hidden sm:inline">이미지 저장</span>
          </button>
        </div>
      </header>

      <div className="flex flex-1 flex-col lg:grid lg:min-h-0 lg:grid-cols-[272px_minmax(0,1fr)_336px]">
        {/* 왼쪽: 사진 */}
        <aside className="order-3 border-t border-line lg:order-none lg:overflow-y-auto lg:border-r lg:border-t-0">
          <div className="flex items-center justify-between px-5 pb-3 pt-5">
            <p className="text-[15px] font-semibold">
              사진 {photos.length}장 <span className="ml-1 text-[13px] font-normal text-muted">샘플</span>
            </p>
            <button onClick={() => fileRef.current?.click()} className="flex h-9 items-center gap-1 rounded-full border border-line px-3 text-[13px] font-medium hover:bg-mist">
              <IconPlus /> 추가
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              multiple
              hidden
              onChange={(e) => {
                addPhotos(e.target.files);
                e.target.value = "";
              }}
            />
          </div>
          <ul className="flex gap-2 overflow-x-auto px-5 pb-4 lg:grid lg:grid-cols-2 lg:overflow-visible">
            {photos.map((p) => {
              const order = view === "one" ? usedOrder.get(p.id) : undefined;
              const why = view === "one" ? excluded.get(p.id) : undefined;
              return (
                <li key={p.id} className="relative w-24 shrink-0 lg:w-auto">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={p.url}
                    alt={p.name}
                    className={`aspect-square w-full rounded-lg object-cover ${order ? "outline-2 outline-offset-2 outline-orange outline" : ""} ${why ? "opacity-35" : ""}`}
                  />
                  {order && (
                    <span className="absolute left-1.5 top-1.5 grid size-6 place-items-center rounded-full bg-orange text-[12px] font-bold text-white">
                      {order}
                    </span>
                  )}
                  {why && <span className="absolute inset-x-1.5 bottom-1.5 rounded bg-white/90 px-1.5 py-0.5 text-[11px] font-medium text-muted">{why.includes("흔들") ? "흔들려서 뺐어요" : "비슷한 사진"}</span>}
                </li>
              );
            })}
          </ul>
          <p className="px-5 pb-6 text-[13px] leading-relaxed text-muted">사진은 비공개로 보관되고 24시간 뒤 자동으로 지워져요.</p>
        </aside>

        {/* 가운데: 카드 */}
        <main className="order-1 flex min-h-0 flex-col bg-aqua lg:order-none">
          <div className="flex items-center justify-center gap-2 px-4 pt-5 lg:pt-6">
            <div role="tablist" aria-label="POV" className="flex rounded-full bg-white/70 p-1 backdrop-blur">
              {POVS.map((p) => {
                const on = view === "one" && pov === p.id;
                return (
                  <button
                    key={p.id}
                    role="tab"
                    aria-selected={on}
                    onClick={() => {
                      setView("one");
                      choosePov(p.id);
                    }}
                    className={`h-10 rounded-full px-3.5 text-[15px] font-semibold transition sm:px-5 ${on ? "bg-ink text-white" : "text-ink/70 hover:text-ink"}`}
                  >
                    {p.name}
                  </button>
                );
              })}
            </div>
            <button
              onClick={() => (view === "all" ? setView("one") : showAll())}
              className={`flex h-12 items-center gap-2 rounded-full px-4 text-[15px] font-semibold ${view === "all" ? "bg-ink text-white" : "bg-white/70 text-ink"}`}
            >
              <IconGrid /> <span className="hidden sm:inline">네 가지 비교</span><span className="sm:hidden">비교</span>
            </button>
          </div>

          {view === "one" ? (
            <Workspace desktop={desktop}>
              {(w) => (
                <div className="relative" style={{ width: w, height: w * 1.25 }}>
                  {card && (
                    <div className="shadow-[0_24px_60px_-20px_rgba(14,59,64,0.45)]">
                      <Card card={card} photoUrls={photoUrls} width={w} editable selectedId={selectedId} onSelect={setSelectedId} onChange={(c) => edit(c, "move")} stageRef={stageRef} />
                    </div>
                  )}
                  {busy && <Generating label={`${povById(pov).name} 시선으로 사진을 고르고 있어요`} overlay={!!card} />}
                  {result?.status === "failed" && (
                    <div className="absolute inset-0 grid place-items-center bg-white/80 text-center">
                      <div>
                        <p className="font-semibold">카드를 만들지 못했어요</p>
                        <button onClick={() => ensure(pov, photos, true)} className="mt-3 h-11 rounded-full bg-ink px-5 font-semibold text-white">
                          다시 만들기
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </Workspace>
          ) : (
            <Workspace desktop={desktop} all>
              {(w) => (
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-5">
                  {POVS.map((p) => {
                    const r = results[p.id];
                    return (
                      <button
                        key={p.id}
                        onClick={() => {
                          setView("one");
                          choosePov(p.id);
                        }}
                        className="group text-left"
                      >
                        <div className="relative transition group-hover:-translate-y-1" style={{ width: w, height: w * 1.25 }}>
                          {r?.card && (
                            <div className="pointer-events-none shadow-[0_18px_40px_-16px_rgba(14,59,64,0.45)]">
                              <Card card={r.card} photoUrls={photoUrls} width={w} />
                            </div>
                          )}
                          {(!r || r.status !== "done") && <Generating label="" overlay={false} />}
                        </div>
                        <p className="mt-3 text-[15px] font-semibold">{p.name}</p>
                        <p className="text-[13px] text-ink/70">{p.tagline}</p>
                      </button>
                    );
                  })}
                </div>
              )}
            </Workspace>
          )}
        </main>

        {/* 오른쪽: 이유·정보·편집 */}
        <aside className="order-2 lg:order-none lg:overflow-y-auto lg:border-l lg:border-line">
          {view === "all" ? (
            <Section title="같은 사진, 네 가지 시선">
              <p className="text-[15px] leading-relaxed text-muted">
                같은 사진 {photos.length}장으로 만든 카드예요. 시선마다 고른 사진과 글, 디자인이 달라요. 마음에 드는 카드를 눌러 이어서 고쳐보세요.
              </p>
            </Section>
          ) : selected?.type === "text" ? (
            <Section title="글 고치기" onClose={() => setSelectedId(null)}>
              <textarea
                id="text-edit"
                value={selected.text}
                rows={3}
                onChange={(e) => patchEl({ text: e.target.value }, `text-${selected.id}`)}
                className="w-full resize-none rounded-xl border border-line p-3 text-[16px] leading-relaxed focus:border-ink focus:outline-none"
              />
              {selected.maxChars && (
                <p className={`mt-1 text-right text-[13px] ${selected.text.length > selected.maxChars ? "text-orange" : "text-muted"}`}>
                  {selected.text.length} / {selected.maxChars}자
                </p>
              )}
              <p className="mb-2 mt-5 text-[13px] font-medium text-muted">글자색</p>
              <div className="flex gap-2">
                {SWATCHES.map((c) => (
                  <button
                    key={c}
                    aria-label={c}
                    onClick={() => patchEl({ color: c }, `color-${selected.id}`)}
                    className={`size-9 rounded-full border border-line ${selected.color.toUpperCase() === c ? "ring-2 ring-ink ring-offset-2" : ""}`}
                    style={{ background: c }}
                  />
                ))}
              </div>
              <label htmlFor="text-size" className="mb-2 mt-5 block text-[13px] font-medium text-muted">
                글자 크기
              </label>
              <input
                id="text-size"
                type="range"
                min={0.018}
                max={0.08}
                step={0.002}
                value={selected.fontSize}
                onChange={(e) => patchEl({ fontSize: Number(e.target.value) }, `size-${selected.id}`)}
                className="w-full accent-ink"
              />
            </Section>
          ) : selected?.type === "photo" ? (
            <Section title="사진 바꾸기" onClose={() => setSelectedId(null)}>
              <ul className="grid grid-cols-4 gap-2">
                {photos.map((p) => (
                  <li key={p.id}>
                    <button onClick={() => patchEl({ photoId: p.id, reason: "직접 고른 사진이에요" }, `photo-${selected.id}`)} className="block w-full">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.url} alt={p.name} className={`aspect-square w-full rounded-lg object-cover ${p.id === selected.photoId ? "outline outline-[3px] outline-offset-2 outline-orange" : ""}`} />
                    </button>
                  </li>
                ))}
              </ul>
            </Section>
          ) : (
            <>
              {povById(pov).inputs.length > 0 && (
                <Section title={`${povById(pov).name} 정보`}>
                  <div className="grid gap-3">
                    {povById(pov).inputs.map((f) => (
                      <label key={f.key} htmlFor={`in-${f.key}`} className="grid gap-1.5">
                        <span className="text-[13px] font-medium text-muted">{f.label}</span>
                        <input
                          id={`in-${f.key}`}
                          value={inputs[pov]?.[f.key] ?? ""}
                          placeholder={f.placeholder}
                          onChange={(e) => setInput(f.key, e.target.value)}
                          className="h-12 rounded-xl border border-line px-3.5 text-[16px] focus:border-ink focus:outline-none"
                        />
                      </label>
                    ))}
                  </div>
                  <p className="mt-3 text-[13px] leading-relaxed text-muted">가게 이름이나 가격은 AI가 지어내지 않아요. 비워두면 카드에서 빠져요.</p>
                </Section>
              )}
              <Section title="AI가 고른 사진">
                {result?.selection ? (
                  <ol className="grid gap-4">
                    {result.selection.picks.map((pick, i) => (
                      <li key={pick.photoId} className="flex gap-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={photoUrls[pick.photoId]} alt="" className="size-16 shrink-0 rounded-lg object-cover" />
                        <div>
                          <p className="text-[13px] font-semibold text-orange">{i + 1}번째 사진</p>
                          <p className="mt-0.5 text-[15px] leading-snug">{pick.reason}</p>
                        </div>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <div className="grid gap-4">
                    {[0, 1].map((i) => (
                      <div key={i} className="flex gap-3">
                        <div className="size-16 animate-pulse rounded-lg bg-mist" />
                        <div className="flex-1 space-y-2 pt-1">
                          <div className="h-3 w-16 animate-pulse rounded bg-mist" />
                          <div className="h-3 w-full animate-pulse rounded bg-mist" />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <p className="mt-5 text-[13px] leading-relaxed text-muted">카드의 사진이나 글을 누르면 바로 고칠 수 있어요. 끌어서 옮길 수도 있어요.</p>
              </Section>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}

/* ───────── parts ───────── */

/** 가운데 작업 영역: 카드 크기를 화면에 맞춘다 */
function Workspace({ children, desktop, all }: { children: (w: number) => React.ReactNode; desktop: boolean; all?: boolean }) {
  const [ref, { w, h }] = useSize();
  let cw = 0;
  if (w > 0) {
    if (all) {
      const cols = desktop ? 4 : 2;
      const gap = desktop ? 20 : 16;
      const byW = (w - 48 - gap * (cols - 1)) / cols;
      cw = desktop ? Math.min(byW, (h - 120) / 1.25) : byW;
    } else {
      cw = desktop ? Math.min(w - 96, (h - 48) / 1.25, 600) : Math.min(w - 32, 460);
    }
  }
  return (
    <div ref={ref} className="flex flex-1 items-start justify-center px-4 py-6 lg:min-h-0 lg:items-center lg:px-6">
      {cw > 0 && children(Math.floor(cw))}
    </div>
  );
}

function Generating({ label, overlay }: { label: string; overlay: boolean }) {
  return (
    <div className={`absolute inset-0 flex flex-col items-center justify-center gap-4 ${overlay ? "bg-white/75 backdrop-blur-sm" : "animate-pulse bg-white/50"}`}>
      {label && (
        <>
          <span className="size-9 animate-spin rounded-full border-[3px] border-ink/15 border-t-ink motion-reduce:animate-none" />
          <p className="px-6 text-center text-[15px] font-medium">{label}</p>
        </>
      )}
    </div>
  );
}

function Section({ title, children, onClose }: { title: string; children: React.ReactNode; onClose?: () => void }) {
  return (
    <section className="border-b border-line px-5 py-6 last:border-b-0">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-[17px] font-bold">{title}</h2>
        {onClose && (
          <button onClick={onClose} className="h-9 rounded-full px-3 text-[13px] font-medium text-muted hover:bg-mist">
            완료
          </button>
        )}
      </div>
      {children}
    </section>
  );
}

function Logo() {
  return (
    <div className="flex items-center gap-2">
      <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden>
        <circle cx="11" cy="14" r="9" fill="#7FCFCB" />
        <circle cx="17" cy="14" r="9" fill="#F26A2E" style={{ mixBlendMode: "multiply" }} />
      </svg>
      <span className="text-[19px] font-extrabold tracking-[-0.02em]">ViblePOV</span>
    </div>
  );
}

const IconUndo = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M9 14 4 9l5-5" />
    <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
  </svg>
);
const IconDownload = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
  </svg>
);
const IconPlus = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
    <path d="M12 5v14M5 12h14" />
  </svg>
);
const IconGrid = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
    <rect x="3" y="3" width="7.5" height="9" rx="1.5" />
    <rect x="13.5" y="3" width="7.5" height="9" rx="1.5" />
    <rect x="3" y="14" width="7.5" height="7" rx="1.5" />
    <rect x="13.5" y="14" width="7.5" height="7" rx="1.5" />
  </svg>
);
