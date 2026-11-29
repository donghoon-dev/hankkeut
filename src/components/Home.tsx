import Link from "next/link";
import { CURRENT_VERSION } from "@/data/changelog";
import { QUESTION_BY_ID, QUESTIONS } from "@/data/questions";
import { APP_NAME, APP_TAGLINE } from "@/lib/brand";
import { grass, longestStreak, streak, totals, type Progress } from "@/lib/progress";
import { useToday } from "@/lib/store";
import { Grass, GrassLegend } from "./Grass";
import { Account } from "./Account";
import { InstallHint } from "./InstallHint";

const WEEKS = 18;

export function Home({ progress, onStart }: { progress: Progress; onStart: () => void }) {
  const day = useToday();
  const current = streak(progress, day);
  const best = longestStreak(progress);
  const doneToday = (progress.days[day]?.sets ?? 0) > 0;
  const { correct, total, learned } = totals(progress, QUESTION_BY_ID);

  const status = doneToday
    ? "오늘의 학습 완료. 내일 또 만나요."
    : current > 0
      ? `오늘 하면 ${current + 1}일째예요.`
      : "오늘부터 시작해 볼까요?";

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pt-[max(env(safe-area-inset-top),1.25rem)] pb-36">
      <header className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 py-3">
        <h1 className="font-serif text-2xl font-bold tracking-tight">{APP_NAME}</h1>
        <p className="text-[13px] text-muted">{APP_TAGLINE}</p>
      </header>

      <section className="animate-rise mt-4 rounded-3xl bg-surface p-6 shadow-[0_1px_0_var(--line)]">
        <p className="text-sm text-muted">연속 학습</p>
        <p className="mt-1 flex items-baseline gap-1">
          <span className="font-serif text-6xl font-bold tabular-nums text-accent">{current}</span>
          <span className="text-lg font-medium">일</span>
          {doneToday && (
            <span className="ml-2 rounded-full bg-good-soft px-2.5 py-1 text-xs font-medium text-good">
              오늘 완료
            </span>
          )}
        </p>
        <p className="mt-2 text-[15px]">{status}</p>
        {best > 0 && <p className="mt-1 text-xs text-muted">최장 기록 {best}일</p>}
      </section>

      <section className="animate-rise mt-3 rounded-3xl bg-surface p-5 shadow-[0_1px_0_var(--line)] [animation-delay:60ms]">
        <div className="mb-3 flex items-center justify-between">
          <p className="text-sm text-muted">최근 {WEEKS}주</p>
          <GrassLegend />
        </div>
        <Grass columns={grass(progress, day, WEEKS)} highlight={doneToday ? day : undefined} />
      </section>

      <section className="animate-rise mt-3 grid grid-cols-3 gap-2 [animation-delay:120ms]">
        <Stat label="푼 문제" value={total.toLocaleString()} />
        <Stat label="정답률" value={total ? `${Math.round((correct / total) * 100)}%` : "–"} />
        <Stat label="만난 문제" value={`${learned}/${QUESTIONS.length}`} />
      </section>

      <Account />

      <InstallHint />

      <footer className="mt-8 text-center text-xs leading-relaxed text-muted">
        <p>
          모든 해설에는 국립국어원 「한글 맞춤법」·「표준어 규정」·
          <br />
          「표준국어대사전」 출처를 붙였어요.
        </p>
        <p className="mt-2 flex items-center justify-center gap-1">
          <Link
            href="/changelog"
            className="inline-flex min-h-11 items-center px-2 tabular-nums underline underline-offset-4 transition hover:text-ink"
          >
            v{CURRENT_VERSION} 버전 노트
          </Link>
          <span aria-hidden>·</span>
          <Link
            href="/privacy"
            className="inline-flex min-h-11 items-center px-2 underline underline-offset-4 transition hover:text-ink"
          >
            개인정보처리방침
          </Link>
        </p>
      </footer>

      <div className="fixed inset-x-0 bottom-0 bg-gradient-to-t from-bg via-bg to-transparent px-5 pt-8 pb-[max(env(safe-area-inset-bottom),1.25rem)]">
        <button
          onClick={onStart}
          className="mx-auto block w-full max-w-md rounded-2xl bg-accent py-4 text-[17px] font-semibold text-accent-ink shadow-lg shadow-accent/20 transition active:scale-[0.98]"
        >
          {doneToday ? "한 번 더 학습하기" : "오늘의 학습 시작"}
          <span className="ml-2 text-sm font-normal opacity-80">6문제 · 약 2분</span>
        </button>
      </div>
    </main>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-surface px-3 py-3.5 text-center shadow-[0_1px_0_var(--line)]">
      <p className="text-lg font-semibold tabular-nums">{value}</p>
      <p className="mt-0.5 text-xs text-muted">{label}</p>
    </div>
  );
}
