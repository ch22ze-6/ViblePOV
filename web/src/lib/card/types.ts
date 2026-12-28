/**
 * 카드 데이터 형식 (기획서 6장 "카드 데이터 예시" 기반, version 1 초안)
 *
 * - AI는 이미지를 그리지 않고 이 데이터를 돌려준다.
 * - 웹(Konva)과 앱(Skia)은 같은 데이터로 카드를 그린다.
 * - 위치·크기(x, y, w, h)와 fontSize는 카드 크기에 대한 비율(0~1)이다.
 *
 * 기획서 예시에서 추가한 항목(팀 확정 필요):
 *   - canvas.background : 카드 배경색
 *   - "shape" 요소       : 정보 박스 같은 단색 사각형
 *   - text.fontSize / align / weight / maxChars
 */

export type PovId = "daily" | "food" | "travel" | "fashion";

export interface CardData {
  version: 1;
  pov: PovId;
  templateId: string;
  canvas: { width: number; height: number; background: string };
  elements: CardElement[];
}

export type CardElement = PhotoElement | TextElement | ShapeElement;

interface BaseElement {
  /** 편집·선택용 고유 id (템플릿 안에서만 유일하면 됨) */
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface PhotoElement extends BaseElement {
  type: "photo";
  photoId: string;
  /** AI가 이 사진을 고른 이유 (한 문장) */
  reason: string;
  /** 사진 순서 표시 (여행 POV 등) */
  badge?: string;
  radius?: number;
}

export type TextRole = "title" | "body" | "info" | "caption";

export interface TextElement extends BaseElement {
  type: "text";
  role: TextRole;
  text: string;
  font: "main" | "sub";
  color: string;
  /** 카드 너비 대비 비율 */
  fontSize: number;
  align?: "left" | "center" | "right";
  weight?: "normal" | "bold";
  /** 템플릿이 허용하는 최대 글자 수 (서버 검사용) */
  maxChars?: number;
}

export interface ShapeElement extends BaseElement {
  type: "shape";
  fill: string;
  radius?: number;
}

/** 업로드된 사진 (DB photos 테이블 + 분석 결과에 대응) */
export interface Photo {
  id: string;
  url: string;
  name: string;
  /** 목업 분석 결과. 실제로는 VLM이 채운다 */
  analysis?: PhotoAnalysis;
}

export interface PhotoAnalysis {
  scene: string;
  /** POV별 적합도 0~3 (목업용 단순화) */
  scores: Partial<Record<PovId, number>>;
  blurry?: boolean;
  /** 거의 같은 사진 묶음 키 */
  dupGroup?: string;
  /** POV별 고른 이유 */
  reasons?: Partial<Record<PovId, string>>;
}

/** POV 선정 결과 (POST /api/projects/{id}/generate 의 결과 일부) */
export interface Selection {
  pov: PovId;
  picks: { photoId: string; reason: string }[];
  /** 중복·흐림으로 제외한 사진 */
  excluded: { photoId: string; why: string }[];
}

export type GenerateStatus = "idle" | "pending" | "processing" | "done" | "failed";

export interface PovResult {
  status: GenerateStatus;
  selection?: Selection;
  card?: CardData;
  /** 서버 검사에서 고친 내용 (디버그/설명용) */
  fixes?: string[];
  error?: string;
}
