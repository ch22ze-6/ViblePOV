import Link from "next/link";
import Mascot from "@/components/Mascot";
import { POVS } from "@/lib/pov";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-6 py-16">
      <div className="flex items-center gap-4">
        <Mascot mood="done" size={72} />
        <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">MVP 프로토타입 · AI 목업</span>
      </div>
      <h1 className="mt-6 text-4xl font-bold leading-tight sm:text-5xl">
        사진만 넣고, 시선만 고르세요.
        <br />
        <span className="text-amber-600">카드는 ViblePOV가 완성해요.</span>
      </h1>
      <p className="mt-4 text-lg text-stone-500">Your vibe. Your point of view.</p>

      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/create" className="rounded-xl bg-stone-900 px-6 py-3 font-semibold text-white">
          카드 만들기
        </Link>
        <Link href="/create?demo=compare&pov=daily" className="rounded-xl border border-stone-300 px-6 py-3 font-semibold">
          샘플로 POV 비교 보기
        </Link>
        <Link href="/flow" className="rounded-xl px-6 py-3 font-semibold text-stone-500 underline">
          유저 플로우 · 화면 목록
        </Link>
      </div>

      <ul className="mt-16 grid gap-3 sm:grid-cols-4">
        {POVS.map((p) => (
          <li key={p.id} className="rounded-2xl border border-stone-200 p-4">
            <p className="text-lg font-bold">
              {p.emoji} {p.name}
            </p>
            <p className="mt-1 text-sm text-stone-500">{p.tagline}</p>
          </li>
        ))}
      </ul>
    </main>
  );
}
