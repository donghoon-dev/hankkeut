import type { Metadata } from "next";
import Link from "next/link";
import { RELEASES } from "@/data/changelog";
import { APP_NAME } from "@/lib/brand";

export const metadata: Metadata = {
  title: `버전 노트 · ${APP_NAME}`,
  description: `${APP_NAME}의 버전별 변경 사항을 안내해요.`,
};

export default function ChangelogPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pt-[max(env(safe-area-inset-top),1.25rem)] pb-[max(env(safe-area-inset-bottom),2.5rem)]">
      <header className="flex items-center justify-between py-3">
        <Link
          href="/"
          className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-sm text-muted transition hover:bg-surface hover:text-ink"
        >
          <span aria-hidden>←</span>
          <span>{APP_NAME}으로 돌아가기</span>
        </Link>
      </header>

      <div className="animate-rise mt-2">
        <h1 className="font-serif text-2xl font-bold tracking-tight">버전 노트</h1>
        <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
          {APP_NAME}에 어떤 기능과 문제가 더해졌는지 버전별로 정리해 두었어요.
        </p>
      </div>

      <div className="mt-5 space-y-3">
        {RELEASES.map((release, index) => (
          <article
            key={release.version}
            className="animate-rise rounded-3xl bg-surface p-6 shadow-[0_1px_0_var(--line)]"
          >
            <header className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="flex items-center gap-2">
                <h2 className="font-serif text-xl font-bold tabular-nums">v{release.version}</h2>
                {index === 0 && (
                  <span className="rounded-full bg-good-soft px-2.5 py-0.5 text-xs font-medium text-good">
                    최신
                  </span>
                )}
              </div>
              <time dateTime={release.date} className="text-xs tabular-nums text-muted">
                {release.date}
              </time>
            </header>
            <p className="mt-1.5 text-[15px] font-semibold text-ink">{release.title}</p>
            <ul className="mt-3 list-disc space-y-2 pl-4 text-[14px] leading-relaxed text-muted">
              {release.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </article>
        ))}
      </div>

      <footer className="mt-6 px-1 text-xs leading-relaxed text-muted">
        <p>
          버전은 <code className="text-[12px]">큰 개편.기능 추가.수정</code> 순으로 올라가요. 핵심 학습 기능이
          자리 잡으면 <code className="text-[12px]">1.0.0</code>으로 정식 버전을 열어요.
        </p>
      </footer>
    </main>
  );
}
