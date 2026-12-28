import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ViblePOV · Your vibe. Your point of view.",
  description: "사진을 넣고 시선(POV)을 고르면 사진 선정, 글, 카드 디자인까지 완성해주는 AI 콘텐츠 제작 서비스",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
      <head>
        {/* 웹·앱 카드가 같은 글꼴을 쓰도록 Pretendard 사용 (기획서 11장 위험 요소) */}
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
