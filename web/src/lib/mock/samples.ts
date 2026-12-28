import type { Photo } from "@/lib/card/types";

/** GitHub Pages(/ViblePOV) 등 하위 경로 배포 대응 */
const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/**
 * 시연·디자인 확인용 샘플 사진 8장.
 * analysis 는 VLM 분석 결과를 흉내 낸 목업이다 (scores: POV별 적합도, 높을수록 먼저 고름).
 */
export const SAMPLE_PHOTOS: Photo[] = [
  {
    id: "photo-1",
    url: `${BASE}/samples/street.jpg`,
    name: "횡단보도 위 착장",
    analysis: {
      scene: "횡단보도에서 찍은 전신 착장",
      scores: { fashion: 3, travel: 2.4, daily: 1.5 },
      reasons: {
        fashion: "베스트와 와이드 데님까지 전신 실루엣이 잘 보여요",
        travel: "어디를 걷고 있었는지 거리 풍경이 함께 담겼어요",
        daily: "가을 거리의 분위기가 느껴져요",
      },
    },
  },
  {
    id: "photo-2",
    url: `${BASE}/samples/table.jpg`,
    name: "친구들과 한 상",
    analysis: {
      scene: "여러 메뉴를 나눠 먹는 식탁",
      scores: { daily: 2.5, food: 2.8, travel: 1.8 },
      reasons: {
        daily: "함께 먹는 손들이 보여 하루의 온기가 느껴져요",
        food: "여러 메뉴가 한 상에 보여 가게 소개에 좋아요",
        travel: "그곳에서 먹은 한 끼를 기록했어요",
      },
    },
  },
  {
    id: "photo-3",
    url: `${BASE}/samples/pancake.jpg`,
    name: "수플레 팬케이크",
    analysis: {
      scene: "딸기를 곁들인 수플레 팬케이크",
      scores: { food: 3, daily: 1.5, travel: 1.2 },
      reasons: {
        food: "메뉴가 선명하게 보여 소개에 가장 좋아요",
        daily: "햇살 받은 접시가 따뜻한 분위기를 줘요",
        travel: "햇살 좋은 곳에서 만난 디저트예요",
      },
    },
  },
  {
    id: "photo-4",
    url: `${BASE}/samples/scarf.jpg`,
    name: "체크 머플러",
    analysis: {
      scene: "레더 재킷과 체크 머플러",
      scores: { fashion: 2.6, daily: 1 },
      reasons: { fashion: "체크 머플러와 레더 재킷의 소재감이 살아 있어요" },
    },
  },
  {
    id: "photo-5",
    url: `${BASE}/samples/cafe-plush.jpg`,
    name: "인형과 디저트",
    analysis: {
      scene: "인형과 케이크, 라떼가 놓인 테이블",
      scores: { daily: 2.8, food: 2 },
      reasons: {
        daily: "인형과 디저트가 함께 있어 귀여운 하루가 느껴져요",
        food: "케이크 두 종류와 라떼를 한 번에 보여줘요",
      },
    },
  },
  {
    id: "photo-6",
    url: `${BASE}/samples/outfit.jpg`,
    name: "오늘의 착장",
    analysis: {
      scene: "전신 착장 사진",
      scores: { fashion: 2.4, daily: 0.8 },
      reasons: { fashion: "레더 재킷부터 부츠까지 전신이 다 나와요" },
    },
  },
  {
    id: "photo-7",
    url: `${BASE}/samples/malatang.jpg`,
    name: "마라탕",
    analysis: {
      scene: "위에서 찍은 마라탕",
      scores: { food: 2.4, travel: 1 },
      reasons: { food: "재료가 잘 보이게 위에서 찍었어요" },
    },
  },
  {
    id: "photo-8",
    url: `${BASE}/samples/tart.jpg`,
    name: "라즈베리 타르트",
    analysis: {
      scene: "손에 든 라즈베리 타르트",
      scores: { daily: 3, food: 2 },
      reasons: {
        daily: "손에 든 디저트가 오늘의 작은 행복을 보여줘요",
        food: "라즈베리 타르트가 예쁘게 담겼어요",
      },
    },
  },
];
