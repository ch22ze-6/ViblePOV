"use client";

import type Konva from "konva";
import { useRef, useState } from "react";
import type {
  CardData,
  Photo,
  PhotoElement,
  PovId,
  PovResult,
  TextElement,
} from "@/lib/card/types";
import { buildCard, generate, type PovInputs } from "@/lib/mock/ai";
import { SAMPLE_PHOTOS } from "@/lib/mock/samples";
import { POVS } from "@/lib/pov";
import type { MoodGroup } from "@/lib/mock/moods";
import { MAKING_STEPS, type Screen, type Sheet } from "./shared";

/**
 * ViblePOV 화면 흐름 상태 (PC 웹·모바일 공통).
 * 기획서 3장: 홈 → 사진 고르기(동의) → POV 고르기(정보 입력) → AI 진행 → 편집 → 비교 → 저장
 * AI·업로드·저장은 목업이다. 서버 연동 지점은 lib/mock/ai.ts 의 generate().
 * sheet 는 모바일에선 바텀시트, PC에선 오른쪽 패널·모달로 그린다.
 */

const SAMPLE_INPUTS: Partial<Record<PovId, PovInputs>> = {
  food: { store: "오후의 창가", menu: "수플레 팬케이크", price: "13,000원" },
};

const clock = () => Date.now();

export function useFlow() {
  const [screen, setScreen] = useState<Screen>("home");
  const [sheet, setSheet] = useState<Sheet>(null);
  const [consented, setConsented] = useState(false);
  const [galleryAllowed, setGalleryAllowed] = useState(false);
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
    const added: Photo[] = Array.from(files).map((f, i) => ({
      id: `up-${clock()}-${i}`,
      url: URL.createObjectURL(f),
      name: f.name,
    }));
    setLibrary((prev) => [...added, ...prev]);
    setPicked((prev) => [...added.map((a) => a.id), ...prev]);
    setScreen("pick");
    if (!consented) setSheet("consent");
  };

  /** 모든 POV를 미리 만들어 둔다 (POV를 바꿀 때 기다리지 않게, 기획서 10장) */
  const prefetch = (list: Photo[], first: PovId) => {
    POVS.filter((p) => p.id !== first).forEach((p) => {
      void generate(list, p.id, inputs[p.id] ?? {}, (r) =>
        setResults((prev) => ({ ...prev, [p.id]: r })),
      );
    });
  };

  /** 분위기 묶음 하나를 골라 바로 시작: 사진과 추천 시선을 채운다 */
  const pickGroup = (g: MoodGroup) => {
    setPicked(g.photoIds);
    setPov(g.pov);
    openPicker();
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
    MAKING_STEPS.forEach((_, i) =>
      setTimeout(
        () => setMaking({ step: i, progress: (i + 1) / MAKING_STEPS.length }),
        i * 700,
      ),
    );
    void generate(list, pov, inputs[pov] ?? {}, (r) =>
      setResults((prev) => ({ ...prev, [pov]: r })),
    );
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
    setResults((prev) => ({
      ...prev,
      [last.pov]: { ...prev[last.pov]!, card: last.card },
    }));
    setPov(last.pov);
    lastEdit.current = { key: "", at: 0 };
  };

  const redo = () => {
    const next = future.at(-1);
    if (!next || !results[next.pov]?.card) return;
    setFuture((f) => f.slice(0, -1));
    setPast((h) => [...h, { pov: next.pov, card: results[next.pov]!.card! }]);
    setResults((prev) => ({
      ...prev,
      [next.pov]: { ...prev[next.pov]!, card: next.card },
    }));
    setPov(next.pov);
  };

  const patchSelected = (
    changes: Partial<TextElement> | Partial<PhotoElement>,
    key: string,
  ) => {
    if (!card) return;
    commit(
      {
        ...card,
        elements: card.elements.map((el) =>
          el.id === selectedId ? ({ ...el, ...changes } as typeof el) : el,
        ),
      },
      key,
    );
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
      setResults((prev) => ({
        ...prev,
        [target]: { ...prev[target]!, card: rebuilt, fixes },
      }));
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
        a.href = stage.toDataURL({
          pixelRatio: card.canvas.width / stage.width(),
          mimeType: "image/png",
        });
        a.download = `viblepov-${pov}.png`;
        a.click();
      }
      setScreen("saved");
    }, 60);
  };

  return {
    screen,
    setScreen,
    sheet,
    setSheet,
    consented,
    setConsented,
    library,
    setLibrary,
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
    pickGroup,
    galleryAllowed,
    setGalleryAllowed,
    addFiles,
    startMaking,
    commit,
    undo,
    redo,
    patchSelected,
    onSelect,
    setInput,
    save,
  };
}

export type Flow = ReturnType<typeof useFlow>;
