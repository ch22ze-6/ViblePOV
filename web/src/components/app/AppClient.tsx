"use client";

import dynamic from "next/dynamic";

/** 화면 크기·업로드 사진(blob URL)에 따라 그리므로 브라우저에서만 그린다 */
const ViblePovApp = dynamic(() => import("./ViblePovApp"), {
  ssr: false,
  loading: () => <div className="min-h-dvh bg-night" />,
});

export default function AppClient() {
  return <ViblePovApp />;
}
