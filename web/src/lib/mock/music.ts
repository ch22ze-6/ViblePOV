/**
 * 음악 추천 (기획서 2장 "추가" 기능, 5단계: 카드 분위기에 맞는 곡 제안)
 *
 * 목업: POV별로 정해 둔 곡을 돌려준다.
 * 실제: VLM이 카드 분석 때 분위기 키워드(mood)를 같이 돌려주고,
 *       서버가 그 키워드로 음악 API(예: Spotify 검색/추천)를 불러 곡을 고른다.
 *       음원은 재생하지 않고 곡 정보만 보여 준다. 인스타그램에 올릴 때 사용자가 직접 붙인다.
 */
import type { PovId } from "@/lib/card/types";

export interface Track {
  title: string;
  artist: string;
  /** 이 카드에 어울리는 이유 (한 줄) */
  why: string;
}

export interface MusicPick {
  /** AI가 읽은 카드 분위기 */
  mood: string[];
  tracks: Track[];
}

const BY_POV: Record<PovId, MusicPick> = {
  daily: {
    mood: ["느긋한", "따뜻한", "오후"],
    tracks: [
      {
        title: "Blueming",
        artist: "아이유",
        why: "밝고 산뜻한 기타 소리가 오후 카페 사진과 어울려요",
      },
      {
        title: "주저하는 연인들을 위해",
        artist: "잔나비",
        why: "천천히 흘러가는 하루 분위기에 맞아요",
      },
      {
        title: "Square (2017)",
        artist: "백예린",
        why: "잔잔하고 따뜻한 색감과 잘 맞아요",
      },
    ],
  },
  food: {
    mood: ["달콤한", "경쾌한", "디저트"],
    tracks: [
      {
        title: "200%",
        artist: "악뮤",
        why: "통통 튀는 리듬이 디저트 사진에 잘 붙어요",
      },
      {
        title: "우주를 줄게",
        artist: "볼빨간사춘기",
        why: "달달한 분위기라 메뉴 소개에 잘 어울려요",
      },
      {
        title: "폰서트",
        artist: "10CM",
        why: "가볍고 귀여운 느낌이라 맛집 피드에 자주 쓰여요",
      },
    ],
  },
  travel: {
    mood: ["설레는", "탁 트인", "여행"],
    tracks: [
      {
        title: "여행",
        artist: "볼빨간사춘기",
        why: "제목부터 여행, 떠나는 기분이 바로 전해져요",
      },
      {
        title: "Everything",
        artist: "검정치마",
        why: "여행지 풍경을 천천히 넘겨 볼 때 어울려요",
      },
      {
        title: "한 페이지가 될 수 있게",
        artist: "DAY6",
        why: "밝은 밴드 소리가 순서대로 넘기는 카드와 맞아요",
      },
    ],
  },
  fashion: {
    mood: ["세련된", "차분한", "도시"],
    tracks: [
      {
        title: "Ditto",
        artist: "NewJeans",
        why: "차분하고 감각적인 분위기가 착장 사진과 맞아요",
      },
      {
        title: "instagram",
        artist: "DEAN",
        why: "도시적인 무드라 룩북 피드에 잘 어울려요",
      },
      {
        title: "TOMBOY",
        artist: "혁오",
        why: "힘을 뺀 스타일링과 잘 어울리는 곡이에요",
      },
    ],
  },
};

export function recommendMusic(pov: PovId): MusicPick {
  return BY_POV[pov];
}
