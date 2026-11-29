"use client";

import Link from "next/link";
import { RELEASES } from "@/data/changelog";
import { markVersionSeen, useHasUnseenVersion } from "@/lib/prefs";

/** 새 버전이 배포됐을 때 한 번만 보여 주는 업데이트 안내. 확인하거나 닫으면 다음 업데이트까지 안 보인다. */
export function UpdateBanner() {
  const unseen = useHasUnseenVersion();
  const latest = RELEASES[0];
  if (!unseen || !latest) return null;

  return (
    <div className="animate-rise mt-2 flex items-center gap-2 rounded-2xl border border-line bg-surface px-4 py-2 text-sm shadow-[0_1px_0_var(--line)]">
      <Link
        href="/changelog"
        onClick={() => markVersionSeen(latest.version)}
        className="flex min-h-11 flex-1 items-center gap-2 text-left transition hover:text-accent"
      >
        <span className="shrink-0 rounded-full bg-accent-soft px-2 py-0.5 text-xs font-medium tabular-nums text-accent">
          v{latest.version}
        </span>
        <span className="line-clamp-1 text-[13px] font-medium text-ink">{latest.title}</span>
        <span className="ml-auto shrink-0 text-xs text-muted">보기 →</span>
      </Link>
      <button
        type="button"
        onClick={() => markVersionSeen(latest.version)}
        aria-label="업데이트 안내 닫기"
        className="-mr-2 grid size-11 shrink-0 place-items-center rounded-full text-muted transition hover:bg-bg hover:text-ink"
      >
        ✕
      </button>
    </div>
  );
}
