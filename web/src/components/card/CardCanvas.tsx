"use client";

import Konva from "konva";
import { useEffect, useState, type Ref } from "react";
import { Group, Image as KImage, Layer, Rect, Stage, Text } from "react-konva";
import type { CardData, CardElement, PhotoElement, TextElement } from "@/lib/card/types";

/**
 * 카드 데이터(JSON)를 Konva로 그린다.
 * 좌표는 비율(0~1)이므로 화면 크기와 상관없이 같은 배치가 나온다.
 * 내보내기는 pixelRatio로 원본 크기(1080×1350)에 맞춘다.
 */

const FONT = {
  main: 'Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif',
  sub: 'Pretendard, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif',
};

function useHtmlImage(src?: string) {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  useEffect(() => {
    if (!src) return;
    const el = new window.Image();
    el.onload = () => setImg(el);
    el.src = src;
    return () => {
      el.onload = null;
    };
  }, [src]);
  return src ? img : null;
}

/** object-fit: cover 처럼 잘라내기 */
function coverCrop(img: HTMLImageElement, w: number, h: number) {
  const ir = img.width / img.height;
  const br = w / h;
  if (ir > br) {
    const cw = img.height * br;
    return { x: (img.width - cw) / 2, y: 0, width: cw, height: img.height };
  }
  const ch = img.width / br;
  return { x: 0, y: (img.height - ch) / 2, width: img.width, height: ch };
}

interface Props {
  card: CardData;
  photoUrls: Record<string, string>;
  /** 화면에 보일 너비(px) */
  width: number;
  editable?: boolean;
  selectedId?: string | null;
  onSelect?: (id: string | null) => void;
  onChange?: (card: CardData) => void;
  stageRef?: Ref<Konva.Stage>;
}

export default function CardCanvas({
  card,
  photoUrls,
  width,
  editable,
  selectedId,
  onSelect,
  onChange,
  stageRef,
}: Props) {
  const { width: cw, height: ch, background } = card.canvas;
  const scale = width / cw;
  const height = ch * scale;

  const move = (id: string, node: Konva.Node) => {
    if (!onChange) return;
    onChange({
      ...card,
      elements: card.elements.map((el) =>
        el.id === id ? { ...el, x: node.x() / cw, y: node.y() / ch } : el,
      ),
    });
  };

  return (
    <Stage
      ref={stageRef}
      width={width}
      height={height}
      scaleX={scale}
      scaleY={scale}
      onMouseDown={(e) => {
        if (e.target === e.target.getStage()) onSelect?.(null);
      }}
      className="overflow-hidden rounded-lg shadow-sm"
    >
      <Layer>
        <Rect
          width={cw}
          height={ch}
          fill={background}
          onClick={() => onSelect?.(null)}
          onTap={() => onSelect?.(null)}
        />
        {card.elements.map((el) => (
          <Element
            key={el.id}
            el={el}
            cw={cw}
            ch={ch}
            url={el.type === "photo" ? photoUrls[el.photoId] : undefined}
            editable={editable}
            selected={selectedId === el.id}
            onSelect={() => onSelect?.(el.id)}
            onMoved={(node) => move(el.id, node)}
          />
        ))}
      </Layer>
    </Stage>
  );
}

function Element({
  el,
  cw,
  ch,
  url,
  editable,
  selected,
  onSelect,
  onMoved,
}: {
  el: CardElement;
  cw: number;
  ch: number;
  url?: string;
  editable?: boolean;
  selected: boolean;
  onSelect: () => void;
  onMoved: (node: Konva.Node) => void;
}) {
  const x = el.x * cw;
  const y = el.y * ch;
  const w = el.w * cw;
  const h = el.h * ch;
  const common = {
    x,
    y,
    draggable: editable,
    onClick: onSelect,
    onTap: onSelect,
    onDragStart: onSelect,
    onDragEnd: (e: Konva.KonvaEventObject<DragEvent>) => onMoved(e.target),
  };
  const outline = selected ? (
    <Rect width={w} height={h} stroke="#3B82F6" strokeWidth={6} dash={[18, 10]} listening={false} />
  ) : null;

  if (el.type === "shape") {
    return (
      <Group {...common}>
        <Rect width={w} height={h} fill={el.fill} cornerRadius={(el.radius ?? 0) * cw} />
        {outline}
      </Group>
    );
  }
  if (el.type === "photo") {
    return (
      <Group {...common}>
        <PhotoNode el={el} w={w} h={h} cw={cw} url={url} />
        {outline}
      </Group>
    );
  }
  return (
    <Group {...common}>
      <TextNode el={el} w={w} h={h} cw={cw} />
      {outline}
    </Group>
  );
}

function PhotoNode({ el, w, h, cw, url }: { el: PhotoElement; w: number; h: number; cw: number; url?: string }) {
  const img = useHtmlImage(url);
  const r = (el.radius ?? 0) * cw;
  return (
    <>
      {img ? (
        <KImage image={img} width={w} height={h} crop={coverCrop(img, w, h)} cornerRadius={r} />
      ) : (
        <Rect width={w} height={h} fill="#E5E1DC" cornerRadius={r} />
      )}
      {el.badge && (
        <Group x={24} y={24}>
          <Rect width={96} height={64} fill="#FFFFFFDD" cornerRadius={32} />
          <Text text={el.badge} width={96} height={64} align="center" verticalAlign="middle" fontSize={32} fontStyle="bold" fill="#2F5D69" />
        </Group>
      )}
    </>
  );
}

function TextNode({ el, w, h, cw }: { el: TextElement; w: number; h: number; cw: number }) {
  return (
    <Text
      text={el.text}
      width={w}
      height={h}
      fontSize={el.fontSize * cw}
      fontFamily={FONT[el.font]}
      fontStyle={el.weight === "bold" ? "bold" : "normal"}
      fill={el.color}
      align={el.align ?? "left"}
      lineHeight={1.35}
      wrap="word"
      ellipsis
    />
  );
}
