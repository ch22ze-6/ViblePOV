"use client";

import dynamic from "next/dynamic";

/** Konva는 window를 쓰므로 브라우저에서만 불러온다 */
const Card = dynamic(() => import("./CardCanvas"), {
  ssr: false,
  loading: () => <div className="aspect-[4/5] w-full animate-pulse rounded-lg bg-stone-200" />,
});

export default Card;
