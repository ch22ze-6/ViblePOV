/**
 * 분위기별 사진 묶음 (갤러리 접근 허용 시)
 *
 * 목업: 샘플 사진을 미리 정해 둔 묶음으로 나눈다.
 * 실제(앱):
 *  1. expo-media-library 로 최근 사진(예: 30일)을 읽는다.
 *  2. 기기 안에서 이미지 임베딩(작은 비전 모델)과 촬영 시간·위치(EXIF)로 비슷한 사진끼리 묶는다.
 *     → 갤러리 사진은 서버로 보내지 않는다. 사용자가 고른 묶음만 업로드한다.
 *  3. 묶음마다 분위기 키워드와 어울리는 POV를 붙인다.
 */
import type { Photo, PovId } from "@/lib/card/types";

export interface MoodGroup {
  id: string;
  title: string;
  /** 언제·어디 (EXIF 기반) */
  when: string;
  mood: string[];
  /** 이 묶음에 어울리는 시선 */
  pov: PovId;
  photoIds: string[];
}

const PRESET: MoodGroup[] = [
  {
    id: "g-cafe",
    title: "달콤한 카페 오후",
    when: "12월 21일 · 연남동",
    mood: ["따뜻한", "디저트", "느긋한"],
    pov: "daily",
    photoIds: ["photo-8", "photo-5"],
  },
  {
    id: "g-street",
    title: "거리 위의 착장",
    when: "12월 14일 · 성수동",
    mood: ["시크한", "도시", "모노톤"],
    pov: "fashion",
    photoIds: ["photo-1", "photo-4", "photo-6"],
  },
  {
    id: "g-meal",
    title: "맛있게 먹은 것들",
    when: "12월 9일 ~ 21일",
    mood: ["푸짐한", "달콤한", "맛집"],
    pov: "food",
    photoIds: ["photo-3", "photo-7", "photo-2"],
  },
];

export function groupByMood(photos: Photo[]): MoodGroup[] {
  const have = new Set(photos.map((p) => p.id));
  const groups = PRESET.map((g) => ({
    ...g,
    photoIds: g.photoIds.filter((id) => have.has(id)),
  })).filter((g) => g.photoIds.length > 0);
  const used = new Set(groups.flatMap((g) => g.photoIds));
  const rest = photos.filter((p) => !used.has(p.id)).map((p) => p.id);
  if (rest.length)
    groups.unshift({
      id: "g-new",
      title: "방금 올린 사진",
      when: "오늘",
      mood: ["새 사진"],
      pov: "daily",
      photoIds: rest,
    });
  return groups;
}
