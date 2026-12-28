"use client";

import type Konva from "konva";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Card from "@/components/card/Card";
import Mascot from "@/components/Mascot";
import type { CardData, Photo, PovId, PovResult, Selection } from "@/lib/card/types";
import { buildCard, fallbackCard, generate, type PovInputs } from "@/lib/mock/ai";
import { SAMPLE_PHOTOS } from "@/lib/mock/samples";
import { POVS, povById } from "@/lib/pov";

/**
 * MVP 제작 흐름 (기획서 3장 사용자 흐름 1~8).
 * 한 페이지 안의 단계로 만들었고, 실제 서비스에서는 단계마다 주소를 나눌 수 있다.
 * 상태는 모두 브라우저 메모리에 있고, 서버 연동 지점은 lib/mock/ai.ts 의 generate() 다.
 */

type StepId = "upload" | "pov" | "info" | "select" | "card" | "compare" | "edit";

const STEPS: { id: StepId; label: string }[] = [
  { id: "upload", label: "사진 올리기" },
  { id: "pov", label: "POV 고르기" },
  { id: "info", label: "정보 입력" },
  { id: "select", label: "AI가 고른 사진" },
  { id: "card", label: "카드 완성" },
  { id: "compare", label: "POV 비교" },
  { id: "edit", label: "편집·저장" },
];

type UploadItem = Photo & { progress: number; status: "uploading" | "done" | "failed"; file?: File };

const STEP_IDS = STEPS.map((s) => s.id);

/** ?demo=<step>&pov=<pov> : 샘플 사진으로 원하는 화면을 바로 열기 (디자인 확인용) */
function readDemo(): { step: StepId; pov: PovId } | null {
  const q = new URLSearchParams(window.location.search);
  const step = q.get("demo") as StepId | null;
  if (!step || !STEP_IDS.includes(step)) return null;
  const pov = (q.get("pov") as PovId | null) ?? "daily";
  return { step, pov: POVS.some((p) => p.id === pov) ? pov : "daily" };
}

/** 요소 너비 측정 (카드를 화면 너비에 맞춰 그리기 위함). React 19 콜백 ref 정리 함수 사용 */
function useWidth<T extends HTMLElement>() {
  const [width, setWidth] = useState(0);
  const ref = useCallback((node: T | null) => {
    if (!node) return;
    setWidth(Math.floor(node.getBoundingClientRect().width));
    const ro = new ResizeObserver(([e]) => setWidth(Math.floor(e.contentRect.width)));
    ro.observe(node);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

export default function CreateFlow() {
  const [demo] = useState(readDemo);
  const [step, setStep] = useState<StepId>(demo?.step ?? "upload");
  const [consent, setConsent] = useState(!!demo);
  const [photos, setPhotos] = useState<UploadItem[]>(() =>
    demo ? SAMPLE_PHOTOS.map((p) => ({ ...p, progress: 100, status: "done" })) : [],
  );
  const [pov, setPov] = useState<PovId | null>(demo?.pov ?? null);
  const [inputs, setInputs] = useState<Partial<Record<PovId, PovInputs>>>({});
  const [results, setResults] = useState<Partial<Record<PovId, PovResult>>>({});
  const [simulateFail, setSimulateFail] = useState(false);

  const resultsRef = useRef(results);
  useEffect(() => {
    resultsRef.current = results;
  }, [results]);

  const ready = useMemo(() => photos.filter((p) => p.status === "done"), [photos]);
  const photoUrls = useMemo(() => Object.fromEntries(photos.map((p) => [p.id, p.url])), [photos]);

  /** 이미 만든 결과는 다시 만들지 않는다 (기획서 4장 POV 비교 완료 조건) */
  const runGenerate = useCallback(
    async (target: PovId, force = false) => {
      const cur = resultsRef.current[target];
      if (!force && cur && cur.status !== "failed") return;
      await generate(
        ready,
        target,
        inputs[target] ?? {},
        (r) => setResults((prev) => ({ ...prev, [target]: r })),
        { fail: simulateFail },
      );
    },
    [ready, inputs, simulateFail],
  );

  // 데모 링크로 들어온 경우 결과 화면이 비어 있지 않도록 미리 생성
  const demoStarted = useRef(false);
  useEffect(() => {
    if (demoStarted.current || !demo) return;
    demoStarted.current = true;
    if (STEP_IDS.indexOf(demo.step) >= STEP_IDS.indexOf("select")) void runGenerate(demo.pov);
  }, [demo, runGenerate]);

  const povDef = pov ? povById(pov) : null;
  const result = pov ? results[pov] : undefined;

  const goNext = (from: StepId) => {
    if (from === "pov" && povDef && povDef.inputs.length === 0) {
      void runGenerate(povDef.id);
      setStep("select");
      return;
    }
    if (from === "info" && pov) {
      // 입력이 바뀌었으면 새로 만든다
      void runGenerate(pov, true);
    }
    setStep(STEP_IDS[STEP_IDS.indexOf(from) + 1]);
  };

  const updateCard = (target: PovId, card: CardData) =>
    setResults((prev) => ({ ...prev, [target]: { ...prev[target]!, card } }));

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-24">
      <Header step={step} onJump={setStep} canJump={!!(pov && result?.card)} />

      {step === "upload" && (
        <UploadStep
          photos={photos}
          setPhotos={setPhotos}
          consent={consent}
          setConsent={setConsent}
          onNext={() => setStep("pov")}
        />
      )}

      {step === "pov" && (
        <PovStep
          pov={pov}
          onPick={setPov}
          results={results}
          onBack={() => setStep("upload")}
          onNext={() => goNext("pov")}
        />
      )}

      {step === "info" && povDef && (
        <InfoStep
          povDef={povDef}
          values={inputs[povDef.id] ?? {}}
          onChange={(v) => setInputs((prev) => ({ ...prev, [povDef.id]: v }))}
          onBack={() => setStep("pov")}
          onNext={() => goNext("info")}
        />
      )}

      {step === "select" && pov && (
        <SelectStep
          pov={pov}
          result={result}
          photos={ready}
          photoUrls={photoUrls}
          simulateFail={simulateFail}
          setSimulateFail={setSimulateFail}
          onRetry={() => void runGenerate(pov, true)}
          onFallback={() => setResults((prev) => ({ ...prev, [pov]: fallbackCard(ready, pov, inputs[pov] ?? {}) }))}
          onSwap={(selection) => {
            const { card, fixes } = buildCard(selection, ready, inputs[pov] ?? {});
            setResults((prev) => ({ ...prev, [pov]: { ...prev[pov]!, selection, card, fixes } }));
          }}
          onNext={() => setStep("card")}
        />
      )}

      {(step === "card" || step === "edit") && pov && !result?.card && (
        <StatusPanel mood="picking" title="카드를 만드는 중이에요" next="잠시만 기다려 주세요." />
      )}

      {step === "card" && pov && result?.card && (
        <CardStep
          pov={pov}
          result={result}
          photoUrls={photoUrls}
          onCompare={() => setStep("compare")}
          onEdit={() => setStep("edit")}
        />
      )}

      {step === "compare" && pov && (
        <CompareStep
          pov={pov}
          results={results}
          photoUrls={photoUrls}
          onGenerate={runGenerate}
          onPick={(p) => {
            setPov(p);
            setStep("card");
          }}
        />
      )}

      {step === "edit" && pov && result?.card && (
        <EditStep
          pov={pov}
          card={result.card}
          photos={ready}
          photoUrls={photoUrls}
          onChange={(c) => updateCard(pov, c)}
        />
      )}
    </div>
  );
}

/* ───────────────────────── 공통 UI ───────────────────────── */

function Header({ step, onJump, canJump }: { step: StepId; onJump: (s: StepId) => void; canJump: boolean }) {
  const idx = STEP_IDS.indexOf(step);
  return (
    <header className="sticky top-0 z-10 -mx-4 mb-8 border-b border-stone-200 bg-white/90 px-4 py-3 backdrop-blur">
      <div className="flex items-center justify-between gap-4">
        <Link href="/" className="text-lg font-bold tracking-tight">
          Vible<span className="text-amber-600">POV</span>
        </Link>
        <Link href="/flow" className="text-xs text-stone-500 underline">
          유저 플로우 보기
        </Link>
      </div>
      <ol className="mt-3 flex gap-1 overflow-x-auto text-xs">
        {STEPS.map((s, i) => {
          const clickable = canJump && i >= STEP_IDS.indexOf("card");
          return (
            <li key={s.id}>
              <button
                disabled={!clickable}
                onClick={() => onJump(s.id)}
                className={`whitespace-nowrap rounded-full px-3 py-1 ${
                  i === idx
                    ? "bg-stone-900 text-white"
                    : i < idx
                      ? "bg-stone-200 text-stone-700"
                      : "bg-stone-100 text-stone-400"
                } ${clickable ? "cursor-pointer" : "cursor-default"}`}
              >
                {i + 1}. {s.label}
              </button>
            </li>
          );
        })}
      </ol>
    </header>
  );
}

function Title({ children, sub }: { children: React.ReactNode; sub?: string }) {
  return (
    <div className="mb-6">
      <h1 className="text-2xl font-bold">{children}</h1>
      {sub && <p className="mt-1 text-stone-500">{sub}</p>}
    </div>
  );
}

function Btn({
  children,
  onClick,
  disabled,
  variant = "primary",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  variant?: "primary" | "ghost";
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={
        variant === "primary"
          ? "rounded-xl bg-stone-900 px-5 py-3 font-semibold text-white disabled:bg-stone-300"
          : "rounded-xl border border-stone-300 px-5 py-3 font-semibold text-stone-700 disabled:text-stone-300"
      }
    >
      {children}
    </button>
  );
}

function Footer({ children }: { children: React.ReactNode }) {
  return <div className="mt-8 flex flex-wrap justify-end gap-2">{children}</div>;
}

/** 상황별 화면: 지금 상태와 다음에 할 일을 함께 적는다 (기획서 4장) */
function StatusPanel({ mood, title, next, children }: { mood: "picking" | "done" | "error"; title: string; next: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-stone-300 bg-stone-50 p-10 text-center">
      <Mascot mood={mood} />
      <p className="text-lg font-semibold">{title}</p>
      <p className="text-sm text-stone-500">{next}</p>
      {children}
    </div>
  );
}

/* ───────────────────────── 1. 사진 올리기 ───────────────────────── */

/** 업로드 흉내: 진행률을 올리고 15%는 실패시킨다. 실제로는 POST /api/projects/{id}/photos */
function simulateUpload(id: string, setPhotos: React.Dispatch<React.SetStateAction<UploadItem[]>>) {
  const fail = Math.random() < 0.15;
  let p = 0;
  const t = setInterval(() => {
    p += 20 + Math.random() * 20;
    setPhotos((prev) =>
      prev.map((it) => {
        if (it.id !== id) return it;
        if (p >= 100) return { ...it, progress: 100, status: fail ? "failed" : "done" };
        return { ...it, progress: Math.min(p, 95) };
      }),
    );
    if (p >= 100) clearInterval(t);
  }, 250);
}

function UploadStep({
  photos,
  setPhotos,
  consent,
  setConsent,
  onNext,
}: {
  photos: UploadItem[];
  setPhotos: React.Dispatch<React.SetStateAction<UploadItem[]>>;
  consent: boolean;
  setConsent: (v: boolean) => void;
  onNext: () => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);

  const fakeUpload = (id: string) => simulateUpload(id, setPhotos);

  const addFiles = (files: FileList | null) => {
    if (!files) return;
    const items: UploadItem[] = Array.from(files).map((f, i) => ({
      id: `up-${Date.now()}-${i}`,
      url: URL.createObjectURL(f),
      name: f.name,
      file: f,
      progress: 0,
      status: "uploading",
    }));
    setPhotos((prev) => [...prev, ...items]);
    items.forEach((it) => fakeUpload(it.id));
  };

  const retry = (id: string) => {
    setPhotos((prev) => prev.map((it) => (it.id === id ? { ...it, progress: 0, status: "uploading" } : it)));
    fakeUpload(id);
  };

  const useSamples = () =>
    setPhotos(SAMPLE_PHOTOS.map((p) => ({ ...p, progress: 100, status: "done" as const })));

  const done = photos.filter((p) => p.status === "done").length;
  const busy = photos.some((p) => p.status === "uploading");

  return (
    <section>
      <Title sub="여러 장을 한 번에 올려요. 8장 정도가 가장 좋아요.">사진을 올려주세요</Title>

      {/* 동의 (기획서 8장): 저장 목적, 보관 시간, 외부 AI 전송 안내 */}
      <label className="mb-4 flex gap-3 rounded-xl bg-amber-50 p-4 text-sm text-stone-700">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1" />
        <span>
          카드 제작을 위해 사진을 <b>비공개로 저장</b>하고, 분석을 위해 <b>외부 AI 서비스로 전송</b>하는 것에
          동의해요. 사진은 <b>24시간(보관 시간 미정)</b> 뒤 자동으로 삭제돼요.
        </span>
      </label>

      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          if (consent) addFiles(e.dataTransfer.files);
        }}
        className={`flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed p-10 text-center ${
          consent ? "border-stone-300" : "border-stone-200 opacity-50"
        }`}
      >
        <p className="font-semibold">사진을 끌어다 놓거나</p>
        <div className="flex flex-wrap justify-center gap-2">
          <Btn onClick={() => fileRef.current?.click()} disabled={!consent}>
            사진 고르기
          </Btn>
          <Btn variant="ghost" onClick={useSamples} disabled={!consent}>
            샘플 카페 사진 8장으로 해보기
          </Btn>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(e) => {
            addFiles(e.target.files);
            e.target.value = "";
          }}
        />
        {!consent && <p className="text-xs text-stone-500">위 안내에 동의하면 올릴 수 있어요</p>}
      </div>

      {photos.length > 0 && (
        <>
          <p className="mt-6 text-sm text-stone-500">
            {done}/{photos.length}장 올라감
          </p>
          <ul className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-6">
            {photos.map((p) => (
              <li key={p.id} className="relative aspect-square overflow-hidden rounded-lg bg-stone-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.url} alt={p.name} className="h-full w-full object-cover" />
                {p.status === "uploading" && (
                  <div className="absolute inset-x-0 bottom-0 h-1.5 bg-black/20">
                    <div className="h-full bg-amber-500 transition-all" style={{ width: `${p.progress}%` }} />
                  </div>
                )}
                {p.status === "failed" && (
                  <button
                    onClick={() => retry(p.id)}
                    className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 text-xs font-semibold text-white"
                  >
                    실패
                    <span className="underline">다시 올리기</span>
                  </button>
                )}
                <button
                  onClick={() => setPhotos((prev) => prev.filter((it) => it.id !== p.id))}
                  aria-label="사진 빼기"
                  className="absolute right-1 top-1 rounded-full bg-black/50 px-1.5 text-xs text-white"
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      <Footer>
        <Btn onClick={onNext} disabled={done < 2 || busy}>
          다음: POV 고르기
        </Btn>
      </Footer>
    </section>
  );
}

/* ───────────────────────── 2. POV 고르기 ───────────────────────── */

function PovStep({
  pov,
  onPick,
  results,
  onBack,
  onNext,
}: {
  pov: PovId | null;
  onPick: (p: PovId) => void;
  results: Partial<Record<PovId, PovResult>>;
  onBack: () => void;
  onNext: () => void;
}) {
  return (
    <section>
      <Title sub="같은 사진이라도 시선에 따라 고르는 사진, 글, 디자인이 달라져요.">어떤 시선으로 올릴까요?</Title>
      <ul className="grid gap-3 sm:grid-cols-2">
        {POVS.map((p) => (
          <li key={p.id}>
            <button
              onClick={() => onPick(p.id)}
              className={`w-full rounded-2xl border-2 p-5 text-left transition ${
                pov === p.id ? "border-stone-900 bg-stone-50" : "border-stone-200 hover:border-stone-400"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xl font-bold">
                  {p.emoji} {p.name}
                </span>
                <span className="flex gap-1 text-[10px]">
                  {p.phase === 2 && <span className="rounded bg-stone-100 px-1.5 py-0.5 text-stone-500">2단계</span>}
                  {results[p.id]?.status === "done" && (
                    <span className="rounded bg-green-100 px-1.5 py-0.5 text-green-700">만든 카드 있음</span>
                  )}
                </span>
              </div>
              <p className="mt-1 text-stone-600">{p.tagline}</p>
              {/* 예시 카드 자리: 디자인팀 예시 카드 이미지로 교체 */}
              <div className="mt-3 grid grid-cols-3 gap-2 text-xs text-stone-500">
                <span>📷 {p.picks}</span>
                <span>✍️ {p.copy}</span>
                <span>🎨 {p.design}</span>
              </div>
            </button>
          </li>
        ))}
      </ul>
      <Footer>
        <Btn variant="ghost" onClick={onBack}>
          이전
        </Btn>
        <Btn onClick={onNext} disabled={!pov}>
          다음
        </Btn>
      </Footer>
    </section>
  );
}

/* ───────────────────────── 3. 정보 입력 ───────────────────────── */

function InfoStep({
  povDef,
  values,
  onChange,
  onBack,
  onNext,
}: {
  povDef: ReturnType<typeof povById>;
  values: PovInputs;
  onChange: (v: PovInputs) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  return (
    <section>
      <Title sub="AI는 가게 이름·가격 같은 정보를 지어내지 않아요. 비워두면 그 칸은 빼고 만들어요.">
        {povDef.emoji} {povDef.name} 정보를 알려주세요
      </Title>
      <div className="grid max-w-md gap-4">
        {povDef.inputs.map((f) => (
          <label key={f.key} className="grid gap-1 text-sm">
            <span className="font-semibold">{f.label}</span>
            <input
              value={values[f.key] ?? ""}
              placeholder={f.placeholder}
              onChange={(e) => onChange({ ...values, [f.key]: e.target.value })}
              className="rounded-xl border border-stone-300 px-4 py-3"
            />
          </label>
        ))}
      </div>
      <Footer>
        <Btn variant="ghost" onClick={onBack}>
          이전
        </Btn>
        <Btn variant="ghost" onClick={() => { onChange({}); onNext(); }}>
          건너뛰기
        </Btn>
        <Btn onClick={onNext}>카드 만들기</Btn>
      </Footer>
    </section>
  );
}

/* ───────────────────────── 4. AI가 고른 사진 ───────────────────────── */

function SelectStep({
  pov,
  result,
  photos,
  photoUrls,
  simulateFail,
  setSimulateFail,
  onRetry,
  onFallback,
  onSwap,
  onNext,
}: {
  pov: PovId;
  result?: PovResult;
  photos: Photo[];
  photoUrls: Record<string, string>;
  simulateFail: boolean;
  setSimulateFail: (v: boolean) => void;
  onRetry: () => void;
  onFallback: () => void;
  onSwap: (s: Selection) => void;
  onNext: () => void;
}) {
  const [swapIdx, setSwapIdx] = useState<number | null>(null);
  const def = povById(pov);

  const devToggle = (
    <label className="mt-6 flex items-center gap-2 text-xs text-stone-400">
      <input type="checkbox" checked={simulateFail} onChange={(e) => setSimulateFail(e.target.checked)} />
      (개발용) AI 실패 상황 보기 — 체크 후 다시 시도
    </label>
  );

  if (!result || result.status === "pending" || result.status === "processing") {
    return (
      <section>
        <StatusPanel
          mood="picking"
          title={result?.status === "processing" ? `${def.name} 시선으로 사진을 고르는 중이에요` : "곧 시작해요"}
          next="잠시만 기다려 주세요. 보통 10초 안에 끝나요."
        />
        {devToggle}
      </section>
    );
  }

  if (result.status === "failed") {
    return (
      <section>
        <StatusPanel mood="error" title="사진을 고르지 못했어요" next="다시 시도하거나, 올린 순서대로 기본 카드를 만들 수 있어요.">
          <div className="mt-2 flex gap-2">
            <Btn onClick={onRetry}>다시 시도</Btn>
            <Btn variant="ghost" onClick={onFallback}>
              기본 카드로 만들기
            </Btn>
          </div>
        </StatusPanel>
        {devToggle}
      </section>
    );
  }

  const sel = result.selection!;
  const pickedIds = new Set(sel.picks.map((p) => p.photoId));
  const candidates = photos.filter((p) => !pickedIds.has(p.id));

  return (
    <section>
      <Title sub="사진마다 고른 이유를 확인하고, 마음에 안 들면 바꿀 수 있어요.">
        {def.emoji} {def.name} 시선으로 {sel.picks.length}장을 골랐어요
      </Title>
      <ol className="grid gap-3 sm:grid-cols-3">
        {sel.picks.map((pick, i) => (
          <li key={pick.photoId} className="overflow-hidden rounded-2xl border border-stone-200">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photoUrls[pick.photoId]} alt="" className="aspect-square w-full object-cover" />
            <div className="p-3">
              <p className="text-xs font-semibold text-stone-400">{i + 1}번째</p>
              <p className="mt-1 text-sm">{pick.reason}</p>
              <button onClick={() => setSwapIdx(swapIdx === i ? null : i)} className="mt-2 text-xs text-stone-500 underline">
                다른 사진으로 바꾸기
              </button>
            </div>
          </li>
        ))}
      </ol>

      {swapIdx !== null && (
        <div className="mt-4 rounded-2xl bg-stone-50 p-4">
          <p className="mb-2 text-sm font-semibold">{swapIdx + 1}번째 사진을 바꿀 사진을 골라주세요</p>
          <ul className="flex gap-2 overflow-x-auto">
            {candidates.map((c) => (
              <li key={c.id}>
                <button
                  onClick={() => {
                    const picks = sel.picks.map((p, i) => (i === swapIdx ? { photoId: c.id, reason: "직접 고른 사진이에요" } : p));
                    onSwap({ ...sel, picks });
                    setSwapIdx(null);
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={c.url} alt={c.name} className="h-20 w-20 rounded-lg object-cover" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {sel.excluded.length > 0 && (
        <details className="mt-4 text-sm text-stone-500">
          <summary>뺀 사진 {sel.excluded.length}장</summary>
          <ul className="mt-2 space-y-1">
            {sel.excluded.map((e) => (
              <li key={e.photoId}>
                · {photos.find((p) => p.id === e.photoId)?.name}: {e.why}
              </li>
            ))}
          </ul>
        </details>
      )}

      {devToggle}
      <Footer>
        <Btn onClick={onNext}>카드 보기</Btn>
      </Footer>
    </section>
  );
}

/* ───────────────────────── 5. 카드 완성 ───────────────────────── */

function CardStep({
  pov,
  result,
  photoUrls,
  onCompare,
  onEdit,
}: {
  pov: PovId;
  result: PovResult;
  photoUrls: Record<string, string>;
  onCompare: () => void;
  onEdit: () => void;
}) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const stageRef = useRef<Konva.Stage>(null);
  const def = povById(pov);
  return (
    <section className="grid gap-8 md:grid-cols-[1fr_280px]">
      <div ref={ref} className="mx-auto w-full max-w-md">
        {width > 0 && <Card card={result.card!} photoUrls={photoUrls} width={width} stageRef={stageRef} />}
      </div>
      <aside>
        <div className="flex items-center gap-3">
          <Mascot mood="done" size={64} />
          <div>
            <p className="text-xl font-bold">완성됐어요!</p>
            <p className="text-sm text-stone-500">
              {def.emoji} {def.name} · {result.card!.templateId}
            </p>
          </div>
        </div>
        <p className="mt-4 text-sm text-stone-500">다른 시선으로도 만들어 비교하거나, 직접 고칠 수 있어요.</p>
        <div className="mt-4 grid gap-2">
          <Btn onClick={onCompare}>다른 POV와 비교하기</Btn>
          <Btn variant="ghost" onClick={onEdit}>
            편집하기
          </Btn>
          <Btn variant="ghost" onClick={() => exportPng(stageRef.current, result.card!, pov)}>
            이미지로 저장
          </Btn>
        </div>
        {result.fixes && result.fixes.length > 0 && (
          <details className="mt-6 text-xs text-stone-400">
            <summary>서버 검사 기록 (개발용)</summary>
            <ul className="mt-1 list-disc pl-4">
              {result.fixes.map((f, i) => (
                <li key={i}>{f}</li>
              ))}
            </ul>
          </details>
        )}
        <details className="mt-2 text-xs text-stone-400">
          <summary>카드 데이터 JSON (개발용)</summary>
          <pre className="mt-1 max-h-64 overflow-auto rounded bg-stone-50 p-2">{JSON.stringify(result.card, null, 2)}</pre>
        </details>
      </aside>
    </section>
  );
}

function exportPng(stage: Konva.Stage | null, card: CardData, pov: PovId) {
  if (!stage) return;
  const url = stage.toDataURL({ pixelRatio: card.canvas.width / stage.width(), mimeType: "image/png" });
  const a = document.createElement("a");
  a.href = url;
  a.download = `viblepov-${pov}-${card.canvas.width}x${card.canvas.height}.png`;
  a.click();
}

/* ───────────────────────── 6. POV 비교 ───────────────────────── */

function CompareStep({
  pov,
  results,
  photoUrls,
  onGenerate,
  onPick,
}: {
  pov: PovId;
  results: Partial<Record<PovId, PovResult>>;
  photoUrls: Record<string, string>;
  onGenerate: (p: PovId) => unknown;
  onPick: (p: PovId) => void;
}) {
  const [other, setOther] = useState<PovId>(() => POVS.find((p) => p.id !== pov)!.id);
  const [ref, width] = useWidth<HTMLDivElement>();
  const colW = width > 0 ? Math.floor((width - 16) / 2) : 0;

  useEffect(() => {
    onGenerate(other);
  }, [other, onGenerate]);

  const column = (p: PovId) => {
    const r = results[p];
    const def = povById(p);
    return (
      <div>
        <p className="mb-2 font-semibold">
          {def.emoji} {def.name}
        </p>
        {r?.status === "done" && r.card ? (
          <>
            <Card card={r.card} photoUrls={photoUrls} width={colW} />
            <button onClick={() => onPick(p)} className="mt-2 text-sm text-stone-500 underline">
              이 카드로 계속
            </button>
          </>
        ) : r?.status === "failed" ? (
          <StatusPanel mood="error" title="만들지 못했어요" next="다시 시도해 주세요" />
        ) : (
          <div className="flex aspect-[4/5] items-center justify-center rounded-lg bg-stone-100">
            <Mascot mood="picking" size={64} />
          </div>
        )}
      </div>
    );
  };

  return (
    <section>
      <Title sub="같은 사진이 시선에 따라 어떻게 달라지는지 나란히 봐요. 이미 만든 결과는 다시 만들지 않아요.">
        POV 비교
      </Title>
      <div className="mb-4 flex flex-wrap gap-2">
        {POVS.filter((p) => p.id !== pov).map((p) => (
          <button
            key={p.id}
            onClick={() => setOther(p.id)}
            className={`rounded-full px-4 py-1.5 text-sm ${other === p.id ? "bg-stone-900 text-white" : "bg-stone-100"}`}
          >
            {p.emoji} {p.name}
          </button>
        ))}
      </div>
      <div ref={ref} className="grid grid-cols-2 gap-4">
        {colW > 0 && (
          <>
            {column(pov)}
            {column(other)}
          </>
        )}
      </div>
      <p className="mt-4 text-xs text-stone-400">
        비교용 카드는 정보 입력 없이 만들어요. 맛집 가격처럼 입력이 없는 칸은 빠져요.
      </p>
    </section>
  );
}

/* ───────────────────────── 7. 편집·저장 ───────────────────────── */

function EditStep({
  pov,
  card,
  photos,
  photoUrls,
  onChange,
}: {
  pov: PovId;
  card: CardData;
  photos: Photo[];
  photoUrls: Record<string, string>;
  onChange: (c: CardData) => void;
}) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const stageRef = useRef<Konva.Stage>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const selected = card.elements.find((e) => e.id === selectedId);

  const patch = (changes: Record<string, unknown>) =>
    onChange({
      ...card,
      elements: card.elements.map((el) => (el.id === selectedId ? ({ ...el, ...changes } as typeof el) : el)),
    });

  /** PUT /api/cards/{id} 흉내: 브라우저에 저장 */
  const save = () => {
    localStorage.setItem(`viblepov:card:${pov}`, JSON.stringify(card));
    setSavedAt(new Date().toLocaleTimeString());
  };

  return (
    <section className="grid gap-8 md:grid-cols-[1fr_300px]">
      <div ref={ref} className="mx-auto w-full max-w-md">
        {width > 0 && (
          <Card
            card={card}
            photoUrls={photoUrls}
            width={width}
            editable
            selectedId={selectedId}
            onSelect={setSelectedId}
            onChange={onChange}
            stageRef={stageRef}
          />
        )}
        <p className="mt-2 text-center text-xs text-stone-400">요소를 눌러 고르고, 끌어서 옮길 수 있어요</p>
      </div>

      <aside className="space-y-5">
        <label className="grid gap-1 text-sm">
          <span className="font-semibold">배경색</span>
          <input
            type="color"
            value={card.canvas.background}
            onChange={(e) => onChange({ ...card, canvas: { ...card.canvas, background: e.target.value } })}
          />
        </label>

        {!selected && <p className="text-sm text-stone-500">카드에서 사진이나 글을 눌러보세요.</p>}

        {selected?.type === "text" && (
          <div className="grid gap-3 text-sm">
            <label className="grid gap-1">
              <span className="font-semibold">글 ({selected.role})</span>
              <textarea
                value={selected.text}
                rows={3}
                onChange={(e) => patch({ text: e.target.value })}
                className="rounded-lg border border-stone-300 p-2"
              />
              {selected.maxChars && (
                <span className={`text-xs ${selected.text.length > selected.maxChars ? "text-red-500" : "text-stone-400"}`}>
                  {selected.text.length}/{selected.maxChars}자
                </span>
              )}
            </label>
            <label className="grid gap-1">
              <span className="font-semibold">글자색</span>
              <input type="color" value={selected.color} onChange={(e) => patch({ color: e.target.value })} />
            </label>
            <label className="grid gap-1">
              <span className="font-semibold">글자 크기</span>
              <input
                type="range"
                min={0.02}
                max={0.09}
                step={0.002}
                value={selected.fontSize}
                onChange={(e) => patch({ fontSize: Number(e.target.value) })}
              />
            </label>
          </div>
        )}

        {selected?.type === "photo" && (
          <div className="text-sm">
            <p className="mb-2 font-semibold">사진 바꾸기</p>
            <ul className="grid grid-cols-4 gap-2">
              {photos.map((p) => (
                <li key={p.id}>
                  <button
                    onClick={() => patch({ photoId: p.id, reason: "직접 고른 사진이에요" })}
                    className={`overflow-hidden rounded-lg border-2 ${p.id === selected.photoId ? "border-blue-500" : "border-transparent"}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.url} alt={p.name} className="aspect-square w-full object-cover" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {selected?.type === "shape" && (
          <label className="grid gap-1 text-sm">
            <span className="font-semibold">박스 색</span>
            <input type="color" value={selected.fill} onChange={(e) => patch({ fill: e.target.value })} />
          </label>
        )}

        <div className="grid gap-2 border-t border-stone-200 pt-5">
          <Btn onClick={save}>저장</Btn>
          <Btn
            variant="ghost"
            onClick={() => {
              setSelectedId(null); // 선택 테두리가 이미지에 찍히지 않게
              setTimeout(() => exportPng(stageRef.current, card, pov), 50);
            }}
          >
            이미지로 저장 (1080×1350)
          </Btn>
          {savedAt && <p className="text-xs text-green-700">{savedAt}에 저장했어요 (목업: 이 브라우저에만 저장)</p>}
        </div>
      </aside>
    </section>
  );
}
