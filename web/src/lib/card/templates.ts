import type { CardData, CardElement, PovId, Selection } from "@/lib/card/types";

/**
 * POV별 카드 템플릿 (임시 와이어프레임).
 * 디자인팀(김원균)이 만든 템플릿이 나오면 이 파일의 좌표·색·글꼴만 바꾸면 된다.
 * 템플릿은 "사진 슬롯 + 글 슬롯"의 배치이고, AI는 슬롯에 들어갈 사진과 글만 고른다.
 */

export const CANVAS = { width: 1080, height: 1350 } as const;

export interface CardCopy {
  title: string;
  body: string;
  /** 사용자가 입력한 정보로만 만든 줄 (맛집 가격 등) */
  info: string[];
}

export interface Template {
  id: string;
  pov: PovId;
  label: string;
  photoSlots: number;
  limits: { title: number; body: number };
  build: (picks: Selection["picks"], copy: CardCopy) => CardData;
}

const photo = (
  id: string,
  pick: Selection["picks"][number] | undefined,
  box: { x: number; y: number; w: number; h: number },
  extra: { badge?: string; radius?: number } = {},
): CardElement[] =>
  pick ? [{ id, type: "photo", photoId: pick.photoId, reason: pick.reason, ...box, ...extra }] : [];

export const TEMPLATES: Record<PovId, Template> = {
  daily: {
    id: "daily-01",
    pov: "daily",
    label: "일상 · 여백형",
    photoSlots: 2,
    limits: { title: 12, body: 40 },
    build: (picks, copy) => ({
      version: 1,
      pov: "daily",
      templateId: "daily-01",
      canvas: { ...CANVAS, background: "#F7F3EE" },
      elements: [
        ...photo("p1", picks[0], { x: 0.1, y: 0.08, w: 0.8, h: 0.52 }, { radius: 0.01 }),
        ...photo("p2", picks[1], { x: 0.62, y: 0.53, w: 0.26, h: 0.2 }, { radius: 0.01 }),
        { id: "title", type: "text", role: "title", text: copy.title, font: "main", color: "#2B2622", fontSize: 0.06, weight: "bold", x: 0.1, y: 0.76, w: 0.8, h: 0.07, maxChars: 12 },
        { id: "body", type: "text", role: "body", text: copy.body, font: "sub", color: "#6B6159", fontSize: 0.032, x: 0.1, y: 0.84, w: 0.8, h: 0.1, maxChars: 40 },
      ],
    }),
  },
  food: {
    id: "food-01",
    pov: "food",
    label: "맛집 · 정보형",
    photoSlots: 3,
    limits: { title: 14, body: 30 },
    build: (picks, copy) => ({
      version: 1,
      pov: "food",
      templateId: "food-01",
      canvas: { ...CANVAS, background: "#FFFFFF" },
      elements: [
        ...photo("p1", picks[0], { x: 0, y: 0, w: 1, h: 0.5 }),
        ...photo("p2", picks[1], { x: 0.05, y: 0.52, w: 0.44, h: 0.22 }, { radius: 0.015 }),
        ...photo("p3", picks[2], { x: 0.51, y: 0.52, w: 0.44, h: 0.22 }, { radius: 0.015 }),
        { id: "box", type: "shape", fill: "#FFF1F3", x: 0.05, y: 0.76, w: 0.9, h: 0.2, radius: 0.02 },
        { id: "title", type: "text", role: "title", text: copy.title, font: "main", color: "#D0657E", fontSize: 0.055, weight: "bold", x: 0.09, y: 0.785, w: 0.82, h: 0.06, maxChars: 14 },
        ...(copy.info.length
          ? [{ id: "info", type: "text" as const, role: "info" as const, text: copy.info.join("\n"), font: "main" as const, color: "#2B2622", fontSize: 0.036, weight: "bold" as const, x: 0.09, y: 0.85, w: 0.82, h: 0.1 }]
          : [{ id: "body", type: "text" as const, role: "body" as const, text: copy.body, font: "sub" as const, color: "#6B6159", fontSize: 0.032, x: 0.09, y: 0.855, w: 0.82, h: 0.08, maxChars: 30 }]),
      ],
    }),
  },
  travel: {
    id: "travel-01",
    pov: "travel",
    label: "여행 · 순서형",
    photoSlots: 3,
    limits: { title: 14, body: 30 },
    build: (picks, copy) => ({
      version: 1,
      pov: "travel",
      templateId: "travel-01",
      canvas: { ...CANVAS, background: "#EEF4F5" },
      elements: [
        { id: "title", type: "text", role: "title", text: copy.title, font: "main", color: "#2F5D69", fontSize: 0.06, weight: "bold", x: 0.06, y: 0.04, w: 0.88, h: 0.07, maxChars: 14 },
        { id: "info", type: "text", role: "info", text: copy.info.join("  ·  ") || copy.body, font: "sub", color: "#4F7F8C", fontSize: 0.03, x: 0.06, y: 0.11, w: 0.88, h: 0.04 },
        ...photo("p1", picks[0], { x: 0.06, y: 0.17, w: 0.88, h: 0.4 }, { badge: "01", radius: 0.01 }),
        ...photo("p2", picks[1], { x: 0.06, y: 0.59, w: 0.43, h: 0.36 }, { badge: "02", radius: 0.01 }),
        ...photo("p3", picks[2], { x: 0.51, y: 0.59, w: 0.43, h: 0.36 }, { badge: "03", radius: 0.01 }),
      ],
    }),
  },
  fashion: {
    id: "fashion-01",
    pov: "fashion",
    label: "패션 · 인물형",
    photoSlots: 2,
    limits: { title: 16, body: 36 },
    build: (picks, copy) => ({
      version: 1,
      pov: "fashion",
      templateId: "fashion-01",
      canvas: { ...CANVAS, background: "#1E1A2B" },
      elements: [
        ...photo("p1", picks[0], { x: 0, y: 0, w: 1, h: 0.82 }),
        ...photo("p2", picks[1], { x: 0.72, y: 0.6, w: 0.22, h: 0.18 }, { radius: 0.01 }),
        { id: "title", type: "text", role: "title", text: copy.title, font: "main", color: "#FFFFFF", fontSize: 0.04, weight: "bold", x: 0.06, y: 0.85, w: 0.88, h: 0.05, maxChars: 16 },
        { id: "body", type: "text", role: "caption", text: copy.info.length ? copy.info.join(" · ") : copy.body, font: "sub", color: "#C9C3DD", fontSize: 0.026, x: 0.06, y: 0.91, w: 0.88, h: 0.05, maxChars: 36 },
      ],
    }),
  },
};
