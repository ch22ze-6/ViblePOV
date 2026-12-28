"use client";

import dynamic from "next/dynamic";

/** 업로드한 사진(blob URL)·화면 상태가 모두 브라우저에만 있으므로 클라이언트 전용으로 그린다 */
const CreateFlow = dynamic(() => import("./CreateFlow"), {
  ssr: false,
  loading: () => <p className="p-10 text-center text-stone-400">불러오는 중…</p>,
});

export default function CreateFlowClient() {
  return <CreateFlow />;
}
