import type { Photo } from "@/lib/card/types";

/** GitHub Pages(/ViblePOV) 등 하위 경로 배포 대응 */
const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/**
 * 시연·디자인 확인용 샘플 사진 8장 (같은 카페 사진 묶음).
 * analysis 는 VLM 분석 결과를 흉내 낸 목업이다.
 * 기획서의 1단계 통과 기준 "사진 8장으로 일상 카드와 맛집 카드가 서로 다르게 나온다"를 보여주기 위함.
 */
export const SAMPLE_PHOTOS: Photo[] = [
  {
    id: "photo-1",
    url: `${BASE}/samples/window.svg`,
    name: "창가 자리",
    analysis: {
      scene: "햇빛이 드는 창가 자리",
      scores: { daily: 3, travel: 2, food: 0, fashion: 0 },
      reasons: {
        daily: "햇살이 드는 창가가 일상 분위기에 맞아요",
        travel: "머문 장소의 분위기가 잘 드러나요",
      },
    },
  },
  {
    id: "photo-2",
    url: `${BASE}/samples/hand.svg`,
    name: "컵을 든 손",
    analysis: {
      scene: "컵을 감싼 손",
      scores: { daily: 3, fashion: 1, food: 1 },
      reasons: {
        daily: "손이 나와서 내 하루라는 느낌이 살아요",
        fashion: "손과 소품의 디테일이 보여요",
      },
    },
  },
  {
    id: "photo-3",
    url: `${BASE}/samples/sun.svg`,
    name: "테이블 위 햇살",
    analysis: {
      scene: "테이블에 비친 햇살",
      scores: { daily: 2, travel: 1 },
      reasons: { daily: "따뜻한 빛이 여백 많은 카드와 잘 어울려요" },
    },
  },
  {
    id: "photo-4",
    url: `${BASE}/samples/latte.svg`,
    name: "시그니처 라떼",
    analysis: {
      scene: "라떼 아트가 있는 커피",
      scores: { food: 3, daily: 1 },
      dupGroup: "latte",
      reasons: { food: "메뉴가 선명하게 보여 소개에 가장 좋아요" },
    },
  },
  {
    id: "photo-5",
    url: `${BASE}/samples/cake.svg`,
    name: "딸기 케이크",
    analysis: {
      scene: "딸기 케이크 한 조각",
      scores: { food: 3, daily: 1 },
      reasons: { food: "디저트 메뉴를 함께 보여줄 수 있어요" },
    },
  },
  {
    id: "photo-6",
    url: `${BASE}/samples/store.svg`,
    name: "매장 외관",
    analysis: {
      scene: "카페 매장 외관",
      scores: { food: 2, travel: 3 },
      reasons: {
        food: "매장을 찾아갈 때 도움이 되는 외관이에요",
        travel: "어디에 왔는지 한눈에 알 수 있어요",
      },
    },
  },
  {
    id: "photo-7",
    url: `${BASE}/samples/outfit.svg`,
    name: "오늘의 착장",
    analysis: {
      scene: "전신 착장 사진",
      scores: { fashion: 3, daily: 1, travel: 1 },
      reasons: {
        fashion: "전신이 다 나와 스타일을 보여주기 좋아요",
        travel: "여행 중의 나를 기록한 사진이에요",
      },
    },
  },
  {
    id: "photo-8",
    url: `${BASE}/samples/latte2.svg`,
    name: "라떼 (흔들림)",
    analysis: {
      scene: "흔들린 라떼 사진",
      scores: { food: 2 },
      blurry: true,
      dupGroup: "latte",
    },
  },
];
