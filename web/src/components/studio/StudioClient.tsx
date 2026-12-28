"use client";

import dynamic from "next/dynamic";

/** 화면 크기·업로드 사진(blob URL)에 따라 그리므로 브라우저에서만 그린다 */
const Studio = dynamic(() => import("./Studio"), {
  ssr: false,
  loading: () => <div className="min-h-dvh bg-aqua" />,
});

export default function StudioClient() {
  return <Studio />;
}
