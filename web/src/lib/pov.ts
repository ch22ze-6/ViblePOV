import type { PovId } from "@/lib/card/types";

export interface PovInputField {
  key: string;
  label: string;
  placeholder: string;
}

export interface PovDef {
  id: PovId;
  name: string;
  emoji: string;
  /** POV 선택 화면 한 줄 설명 */
  tagline: string;
  /** 기획서 6장 POV별 기준 */
  picks: string;
  copy: string;
  design: string;
  /** 사용자 입력 (AI가 지어내지 않는 정보) */
  inputs: PovInputField[];
  /** 1단계 범위 여부 (1단계는 일상·맛집 2개) */
  phase: 1 | 2;
  accent: string;
}

export const POVS: PovDef[] = [
  {
    id: "daily",
    name: "일상",
    emoji: "☀️",
    tagline: "오늘의 공기를 담은 감성 기록",
    picks: "창가, 손, 햇살",
    copy: "짧은 감성 글",
    design: "여백이 많음",
    inputs: [],
    phase: 1,
    accent: "#C98F5A",
  },
  {
    id: "food",
    name: "맛집",
    emoji: "🍰",
    tagline: "메뉴와 가격이 한눈에 보이는 소개",
    picks: "메뉴, 매장",
    copy: "메뉴명, 가격",
    design: "정보가 잘 보임",
    inputs: [
      { key: "store", label: "가게 이름", placeholder: "예) 오후의 창가" },
      { key: "menu", label: "메뉴명", placeholder: "예) 시그니처 라떼" },
      { key: "price", label: "가격", placeholder: "예) 6,500원" },
    ],
    phase: 1,
    accent: "#D0657E",
  },
  {
    id: "travel",
    name: "여행",
    emoji: "🧳",
    tagline: "장소와 순서가 드러나는 여정",
    picks: "풍경, 이동, 장소가 드러나는 사진",
    copy: "장소와 순서",
    design: "사진을 크게, 순서 표시",
    inputs: [
      { key: "place", label: "장소 이름", placeholder: "예) 성수동" },
      { key: "date", label: "날짜", placeholder: "예) 2027.03.14" },
    ],
    phase: 2,
    accent: "#4F7F8C",
  },
  {
    id: "fashion",
    name: "패션",
    emoji: "🧥",
    tagline: "인물 중심의 스타일 기록",
    picks: "전신, 소재, 소품",
    copy: "스타일 설명",
    design: "인물 중심, 작은 글",
    inputs: [
      { key: "brand", label: "브랜드", placeholder: "예) 무신사 스탠다드" },
      { key: "product", label: "제품명", placeholder: "예) 오버핏 트렌치코트" },
    ],
    phase: 2,
    accent: "#6A5A9C",
  },
];

export const povById = (id: PovId) => POVS.find((p) => p.id === id)!;
