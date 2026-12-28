import type { CardData, Photo, PovId, PovResult, Selection } from "@/lib/card/types";
import { TEMPLATES, type CardCopy } from "@/lib/card/templates";

/**
 * AI 처리 목업 (기획서 6장 처리 순서).
 * 실제로는 Spring Boot 서버가 VLM API를 부르고, 화면은 같은 모양의 결과만 받는다.
 *
 *   1. 사진 축소           → (목업 생략)
 *   2. 사진별 분석          → analyze()
 *   3. 거의 같은 사진 묶기   → dedupe()
 *   4. POV 기준 선정·이유    → select()
 *   5. 제목·글 작성         → writeCopy()
 *   6. 서버 검사 후 저장     → validate()
 */

export type PovInputs = Record<string, string>;

const GENERIC_SCENES = ["인물 사진", "음식 사진", "풍경 사진", "실내 사진", "소품 사진"];

/** 2. 사용자가 올린 실제 사진은 목업이므로 이름 기준으로 그럴듯한 점수를 만든다 */
export function analyze(photo: Photo, index: number): Photo {
  if (photo.analysis) return photo;
  const povs: PovId[] = ["daily", "food", "travel", "fashion"];
  const main = povs[index % 4];
  return {
    ...photo,
    analysis: {
      scene: GENERIC_SCENES[index % GENERIC_SCENES.length],
      scores: { [main]: 3, [povs[(index + 1) % 4]]: 1 },
      reasons: { [main]: "(목업) 이 시선에 어울리는 장면이에요" },
    },
  };
}

/** 3. 흐린 사진과 거의 같은 사진 제외 */
function dedupe(photos: Photo[]) {
  const kept: Photo[] = [];
  const excluded: Selection["excluded"] = [];
  const seen = new Set<string>();
  for (const p of photos) {
    const a = p.analysis!;
    if (a.blurry) {
      excluded.push({ photoId: p.id, why: "흔들려서 제외했어요" });
      continue;
    }
    if (a.dupGroup) {
      if (seen.has(a.dupGroup)) {
        excluded.push({ photoId: p.id, why: "비슷한 사진이 있어 한 장만 남겼어요" });
        continue;
      }
      seen.add(a.dupGroup);
    }
    kept.push(p);
  }
  // 흐린 사진이 같은 묶음의 선명한 사진보다 먼저 와도 선명한 쪽이 남도록 위에서 blurry 먼저 거름
  return { kept, excluded };
}

/** 4. POV 기준 선정 */
export function select(photos: Photo[], pov: PovId): Selection {
  const analyzed = photos.map(analyze);
  const { kept, excluded } = dedupe(analyzed);
  const slots = TEMPLATES[pov].photoSlots;
  const ranked = [...kept].sort(
    (a, b) => (b.analysis!.scores[pov] ?? 0) - (a.analysis!.scores[pov] ?? 0),
  );
  const picks = ranked.slice(0, slots).map((p) => ({
    photoId: p.id,
    reason: p.analysis!.reasons?.[pov] ?? `${p.analysis!.scene}이(가) 함께 있으면 흐름이 자연스러워요`,
  }));
  return { pov, picks, excluded };
}

/** 5. POV 말투로 제목·글 작성. 가게 이름·가격 등은 사용자 입력만 사용 */
export function writeCopy(pov: PovId, inputs: PovInputs): CardCopy {
  switch (pov) {
    case "daily":
      return { title: "느린 오후", body: "햇살이 머무는 자리에서\n천천히 마신 한 잔", info: [] };
    case "food": {
      const info: string[] = [];
      const menuLine = [inputs.menu, inputs.price].filter(Boolean).join("  ");
      if (menuLine) info.push(menuLine);
      return {
        title: inputs.store || "오늘의 카페",
        body: "라떼와 디저트가 맛있는 곳",
        info,
      };
    }
    case "travel":
      return {
        title: inputs.place ? `${inputs.place} 산책` : "작은 여행의 기록",
        body: "걷다가 발견한 장소들",
        info: [inputs.place, inputs.date].filter(Boolean) as string[],
      };
    case "fashion":
      return {
        title: "OOTD · 오후의 무드",
        body: "편안한 실루엣에 포인트 소품 하나",
        info: [inputs.brand, inputs.product].filter(Boolean) as string[],
      };
  }
}

/** 6. 서버가 할 검사 (기획서 6장 "서버가 검사할 것") */
export function validate(
  card: CardData,
  photos: Photo[],
  inputs: PovInputs,
): { card: CardData; fixes: string[] } {
  const fixes: string[] = [];
  const ids = new Set(photos.map((p) => p.id));
  const userText = Object.values(inputs).join(" ");

  const elements = card.elements
    .filter((el) => {
      if (el.type === "photo" && !ids.has(el.photoId)) {
        fixes.push(`올리지 않은 사진(${el.photoId})을 뺐어요`);
        return false;
      }
      return true;
    })
    .map((el) => {
      if (el.type !== "text") return el;
      let text = el.text;
      // 사용자가 입력하지 않은 가격은 지운다
      text = text.replace(/[\d,]+\s*원/g, (m) => {
        if (userText.includes(m.trim())) return m;
        fixes.push(`입력하지 않은 가격 "${m}"을 지웠어요`);
        return "";
      });
      if (el.maxChars && text.replace(/\n/g, "").length > el.maxChars) {
        fixes.push(`${el.role} 글을 ${el.maxChars}자로 줄였어요`);
        text = text.slice(0, el.maxChars - 1) + "…";
      }
      return { ...el, text: text.trim() };
    });

  return { card: { ...card, elements }, fixes };
}

/** 4~6 + 템플릿 적용 */
export function buildCard(selection: Selection, photos: Photo[], inputs: PovInputs, copy?: CardCopy) {
  const tpl = TEMPLATES[selection.pov];
  const raw = tpl.build(selection.picks, copy ?? writeCopy(selection.pov, inputs));
  return validate(raw, photos, inputs);
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * POST /api/projects/{id}/generate + GET /api/projects/{id}/cards 폴링 흉내.
 * 실제 API로 바꿀 때 이 함수만 교체하면 된다.
 */
export async function generate(
  photos: Photo[],
  pov: PovId,
  inputs: PovInputs,
  onStatus: (r: PovResult) => void,
  opts: { fail?: boolean } = {},
): Promise<PovResult> {
  onStatus({ status: "pending" });
  await wait(400);
  onStatus({ status: "processing" });
  await wait(1200);

  if (opts.fail) {
    const r: PovResult = { status: "failed", error: "AI 응답이 늦어지고 있어요" };
    onStatus(r);
    return r;
  }

  const selection = select(photos, pov);
  const { card, fixes } = buildCard(selection, photos, inputs);
  const r: PovResult = { status: "done", selection, card, fixes };
  onStatus(r);
  return r;
}

/** AI 실패 시 기본 문구 + 올린 순서로 카드 만들기 (기획서 6장) */
export function fallbackCard(photos: Photo[], pov: PovId, inputs: PovInputs): PovResult {
  const selection: Selection = {
    pov,
    picks: photos.slice(0, TEMPLATES[pov].photoSlots).map((p) => ({
      photoId: p.id,
      reason: "올린 순서대로 넣었어요",
    })),
    excluded: [],
  };
  const { card, fixes } = buildCard(selection, photos, inputs);
  return { status: "done", selection, card, fixes: ["AI 대신 기본 문구로 만들었어요", ...fixes] };
}
