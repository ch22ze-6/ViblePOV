import type { CardData, CardElement, PovId, Selection } from "@/lib/card/types";

/**
 * POV별 카드 템플릿 (임시 디자인).
 * 디자인팀 템플릿이 나오면 이 파일의 좌표·색·글꼴만 바꾸면 된다. 좌표는 카드 대비 비율(0~1).
 * 템플릿은 "사진 칸 + 글 칸"의 배치이고, AI는 칸에 들어갈 사진과 글만 고른다.
 */

export const CANVAS = { width: 1080, height: 1350 } as const;

export interface CardCopy {
  title: string;
  body: string;
  /** 작은 보조 글 (가게 이름, 장소·날짜, 브랜드 등). 사용자 입력으로만 채운다 */
  label: string;
}

export interface Template {
  id: string;
  pov: PovId;
  photoSlots: number;
  build: (picks: Selection["picks"], copy: CardCopy) => CardData;
}

type Box = { x: number; y: number; w: number; h: number };

const photo = (id: string, pick: Selection["picks"][number] | undefined, box: Box, extra: { badge?: string; radius?: number } = {}): CardElement[] =>
  pick ? [{ id, type: "photo", photoId: pick.photoId, reason: pick.reason, ...box, ...extra }] : [];

const text = (
  id: string,
  role: "title" | "body" | "info" | "caption",
  value: string,
  box: Box,
  style: { size: number; color: string; bold?: boolean; max?: number; align?: "left" | "center" | "right" },
): CardElement[] =>
  value
    ? [
        {
          id,
          type: "text",
          role,
          text: value,
          font: "main",
          color: style.color,
          fontSize: style.size,
          weight: style.bold ? "bold" : "normal",
          align: style.align,
          maxChars: style.max,
          ...box,
        },
      ]
    : [];

export const TEMPLATES: Record<PovId, Template> = {
  /** 일상: 여백이 많고 글이 작다 */
  daily: {
    id: "daily-01",
    pov: "daily",
    photoSlots: 2,
    build: (picks, copy) => ({
      version: 1,
      pov: "daily",
      templateId: "daily-01",
      canvas: { ...CANVAS, background: "#F5F3EF" },
      elements: [
        ...photo("p1", picks[0], { x: 0.083, y: 0.067, w: 0.834, h: 0.667 }),
        ...photo("p2", picks[1], { x: 0.694, y: 0.78, w: 0.223, h: 0.178 }),
        ...text("title", "title", copy.title, { x: 0.083, y: 0.79, w: 0.56, h: 0.06 }, { size: 0.046, color: "#1C1B19", bold: true, max: 12 }),
        ...text("body", "body", copy.body, { x: 0.083, y: 0.86, w: 0.56, h: 0.1 }, { size: 0.027, color: "#77736C", max: 40 }),
      ],
    }),
  },
  /** 맛집: 메뉴가 크게, 정보가 잘 보인다 */
  food: {
    id: "food-01",
    pov: "food",
    photoSlots: 3,
    build: (picks, copy) => ({
      version: 1,
      pov: "food",
      templateId: "food-01",
      canvas: { ...CANVAS, background: "#FFFFFF" },
      elements: [
        ...photo("p1", picks[0], { x: 0, y: 0, w: 1, h: 0.6 }),
        ...photo("p2", picks[1], { x: 0.056, y: 0.626, w: 0.435, h: 0.19 }),
        ...photo("p3", picks[2], { x: 0.509, y: 0.626, w: 0.435, h: 0.19 }),
        ...text("label", "caption", copy.label, { x: 0.056, y: 0.845, w: 0.888, h: 0.035 }, { size: 0.026, color: "#F26A2E", bold: true }),
        ...text("title", "title", copy.title, { x: 0.056, y: 0.885, w: 0.888, h: 0.06 }, { size: 0.05, color: "#141414", bold: true, max: 20 }),
        ...text("body", "body", copy.body, { x: 0.056, y: 0.945, w: 0.888, h: 0.035 }, { size: 0.026, color: "#8A8A8A", max: 30 }),
      ],
    }),
  },
  /** 여행: 사진을 크게, 순서 표시 */
  travel: {
    id: "travel-01",
    pov: "travel",
    photoSlots: 3,
    build: (picks, copy) => ({
      version: 1,
      pov: "travel",
      templateId: "travel-01",
      canvas: { ...CANVAS, background: "#0E3B40" },
      elements: [
        ...photo("p1", picks[0], { x: 0.056, y: 0.044, w: 0.888, h: 0.5 }, { badge: "1" }),
        ...photo("p2", picks[1], { x: 0.056, y: 0.558, w: 0.437, h: 0.25 }, { badge: "2" }),
        ...photo("p3", picks[2], { x: 0.507, y: 0.558, w: 0.437, h: 0.25 }, { badge: "3" }),
        ...text("title", "title", copy.title, { x: 0.056, y: 0.845, w: 0.888, h: 0.06 }, { size: 0.048, color: "#FFFFFF", bold: true, max: 16 }),
        ...text("label", "info", copy.label || copy.body, { x: 0.056, y: 0.915, w: 0.888, h: 0.04 }, { size: 0.026, color: "#8FD8D2" }),
      ],
    }),
  },
  /** 패션: 인물 중심, 작은 글 */
  fashion: {
    id: "fashion-01",
    pov: "fashion",
    photoSlots: 2,
    build: (picks, copy) => ({
      version: 1,
      pov: "fashion",
      templateId: "fashion-01",
      canvas: { ...CANVAS, background: "#0E0E0E" },
      elements: [
        ...photo("p1", picks[0], { x: 0, y: 0, w: 1, h: 0.86 }),
        ...photo("p2", picks[1], { x: 0.75, y: 0.6, w: 0.194, h: 0.2 }),
        ...text("title", "title", copy.title, { x: 0.056, y: 0.885, w: 0.6, h: 0.04 }, { size: 0.034, color: "#FFFFFF", bold: true, max: 18 }),
        ...text("label", "caption", copy.label || copy.body, { x: 0.056, y: 0.93, w: 0.888, h: 0.035 }, { size: 0.025, color: "#A3A3A3", max: 36 }),
      ],
    }),
  },
};
