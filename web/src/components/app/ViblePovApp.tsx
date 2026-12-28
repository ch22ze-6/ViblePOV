"use client";

import { useState, useSyncExternalStore } from "react";
import { DesktopApp } from "./DesktopApp";
import { MobileApp, StatusBar } from "./MobileApp";
import { useFlow } from "./useFlow";

/**
 * ViblePOV 목업. 기기별 역할(기획서 2장)에 따라 화면을 나눈다.
 * - 폭 1024px 이상: PC 웹 (세밀한 편집, POV 결과 비교)
 * - 그보다 좁으면: 모바일 웹·앱 화면
 * 두 화면은 같은 상태(useFlow)를 쓰므로, PC에서 "모바일 화면"으로 바꿔도 작업이 그대로 이어진다.
 * AI·업로드·저장은 목업이다. 서버 연동 지점은 lib/mock/ai.ts 의 generate().
 */

const WIDE = "(min-width: 1024px)";

function useWide() {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(WIDE);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(WIDE).matches,
    () => true,
  );
}

export default function ViblePovApp() {
  const f = useFlow();
  const wide = useWide();
  const [phonePreview, setPhonePreview] = useState(false);

  if (!wide) {
    return (
      <div className="h-dvh bg-night">
        <MobileApp f={f} />
      </div>
    );
  }

  if (!phonePreview)
    return <DesktopApp f={f} onMobile={() => setPhonePreview(true)} />;

  return (
    <div className="relative grid min-h-dvh place-items-center bg-night bg-[radial-gradient(60%_50%_at_50%_40%,rgba(127,207,203,0.16),transparent)] p-6">
      <button
        onClick={() => setPhonePreview(false)}
        className="absolute right-8 top-6 flex h-10 items-center gap-2 rounded-full bg-surface px-4 text-[14px] font-semibold text-snow"
      >
        <svg
          width="18"
          height="14"
          viewBox="0 0 18 14"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          aria-hidden
        >
          <rect x="1" y="1" width="16" height="10" rx="2" />
          <path d="M6 13h6" />
        </svg>
        PC 화면
      </button>
      <div className="relative h-[min(860px,calc(100dvh-48px))] w-[400px] rounded-[56px] border-[10px] border-[#1B2A2F] bg-night shadow-[0_40px_120px_-30px_rgba(0,0,0,0.8)]">
        <div className="absolute inset-0 overflow-hidden rounded-[46px]">
          <StatusBar />
          <div className="absolute inset-x-0 bottom-0 top-11">
            <MobileApp f={f} />
          </div>
        </div>
      </div>
    </div>
  );
}
