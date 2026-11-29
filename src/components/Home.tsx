import Link from "next/link";
import { CURRENT_VERSION } from "@/data/changelog";
import { QUESTION_BY_ID, QUESTIONS } from "@/data/questions";
import { CATEGORY_LABEL } from "@/data/types";
import { listBookmarkedQuestions, useBookmarks } from "@/lib/bookmarks";
import { APP_NAME, APP_TAGLINE } from "@/lib/brand";
import { markVersionSeen, useEndlessBest } from "@/lib/prefs";
import { dueCount, grass, longestStreak, streak, totals, type Progress } from "@/lib/progress";
import { CATEGORIES, SCOPE_LABEL, SET_SIZE, STUDY_SCOPES, type StudyScope } from "@/lib/session";
import { useToday } from "@/lib/store";
import { Grass, GrassLegend } from "./Grass";
import { Account } from "./Account";
import { InstallHint } from "./InstallHint";
import { UpdateBanner } from "./UpdateBanner";

const WEEKS = 18;

interface HomeProps {
  progress: Progress;
  scope: StudyScope;
  onScopeChange: (scope: StudyScope) => void;
  onStart: () => void;
  onStartEndless: () => void;
  onOpenWordbook: () => void;
}

export function Home({
  progress,
  scope,
  onScopeChange,
  onStart,
  onStartEndless,
  onOpenWordbook,
}: HomeProps) {
  const day = useToday();
  const bookmarks = useBookmarks();
  const endlessBest = useEndlessBest();
  const savedCount = listBookmarkedQuestions(bookmarks, QUESTION_BY_ID).length;
  const scopeBest = endlessBest[scope] ?? 0;

  const current = streak(progress, day);
  const best = longestStreak(progress);
  const todaySets = progress.days[day]?.sets ?? 0;
  const doneToday = todaySets > 0;
  const { correct, total, learned } = totals(progress, QUESTION_BY_ID);
  const dueTotal = dueCount(progress, day, QUESTION_BY_ID);

  const status = doneToday
    ? dueTotal > 0
      ? `오늘 복습할 문제 ${dueTotal}개가 남았어요.`
      : todaySets < 4
        ? "오늘 복습을 다 비웠어요. 한 번 더 하면 잔디가 더 진해져요."
        : "오늘 잔디 최고 단계까지 채웠어요!"
    : current > 0
      ? dueTotal > 0
        ? `오늘 하면 ${current + 1}일째예요 · 복습 ${dueTotal}개 대기 중`
        : `오늘 하면 ${current + 1}일째예요.`
      : "오늘부터 시작해 볼까요?";

  const categoryStats = CATEGORIES.map((cat) => {
    const pool = QUESTIONS.filter((q) => q.category === cat);
    let seen = 0;
    let due = 0;
    for (const q of pool) {
      const card = progress.cards[q.id];
      if (card) {
        seen++;
        if (card.due <= day) due++;
      }
    }
    return { cat, seen, total: pool.length, due };
  });

  const startLabel =
    scope === "all"
      ? doneToday
        ? "한 번 더 학습하기"
        : "오늘의 학습 시작"
      : doneToday
        ? `${SCOPE_LABEL[scope]} 한 번 더`
        : `${SCOPE_LABEL[scope]} 학습 시작`;

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pt-[max(env(safe-area-inset-top),1.25rem)] pb-48">
      <header className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 py-3">
        <h1 className="font-serif text-2xl font-bold tracking-tight">{APP_NAME}</h1>
        <p className="text-[13px] text-muted">{APP_TAGLINE}</p>
      </header>

      <UpdateBanner />

      <section className="animate-rise mt-4 rounded-3xl bg-surface p-6 shadow-[0_1px_0_var(--line)]">
        <p className="text-sm text-muted">연속 학습</p>
        <p className="mt-1 flex items-baseline gap-1">
          <span className="font-serif text-6xl font-bold tabular-nums text-accent">{current}</span>
          <span className="text-lg font-medium">일</span>
          {doneToday && (
            <span className="ml-2 rounded-full bg-good-soft px-2.5 py-1 text-xs font-medium tabular-nums text-good">
              {todaySets === 1 ? "오늘 완료" : `오늘 ${todaySets}회`}
            </span>
          )}
        </p>
        <p className="mt-2 text-[15px] leading-relaxed">{status}</p>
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

      <section className="animate-rise mt-3 grid grid-cols-2 gap-2 [animation-delay:150ms]">
        <button
          type="button"
          onClick={onOpenWordbook}
          className="flex min-h-20 flex-col justify-between rounded-2xl bg-surface p-4 text-left shadow-[0_1px_0_var(--line)] transition hover:bg-surface/80 active:scale-[0.99]"
        >
          <div className="flex items-center justify-between">
            <span className="text-[15px] font-semibold text-ink">내 단어장</span>
            <span className="text-xs text-muted" aria-hidden>
              →
            </span>
          </div>
          <p className="mt-2 text-xs tabular-nums text-muted">
            {savedCount > 0 ? `${savedCount}개 담아둠` : "마음에 든 말 담기"}
          </p>
        </button>

        <button
          type="button"
          onClick={onStartEndless}
          className="flex min-h-20 flex-col justify-between rounded-2xl bg-surface p-4 text-left shadow-[0_1px_0_var(--line)] transition hover:bg-surface/80 active:scale-[0.99]"
        >
          <div className="flex items-center justify-between">
            <span className="text-[15px] font-semibold text-ink">끝까지 도전</span>
            <span className="text-xs text-accent" aria-hidden>
              →
            </span>
          </div>
          <p className="mt-2 text-xs tabular-nums text-muted">
            {scopeBest > 0 ? `${SCOPE_LABEL[scope]} 최고 ${scopeBest}문제` : "틀릴 때까지 연속 정답"}
          </p>
        </button>
      </section>

      <section className="animate-rise mt-3 rounded-3xl bg-surface p-5 shadow-[0_1px_0_var(--line)] [animation-delay:180ms]">
        <div className="mb-3 flex items-center justify-between">
          <p className="text-sm text-muted">영역별 진행률</p>
          <p className="text-xs text-muted">누르면 해당 영역 선택</p>
        </div>
        <div className="space-y-2">
          {categoryStats.map(({ cat, seen, total: catTotal, due }) => {
            const pct = catTotal > 0 ? Math.round((seen / catTotal) * 100) : 0;
            const selected = scope === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => onScopeChange(selected ? "all" : cat)}
                className={`block w-full rounded-xl px-2.5 py-2 text-left transition ${
                  selected ? "bg-accent-soft/70" : "hover:bg-bg"
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-ink">
                    {CATEGORY_LABEL[cat]}
                    {due > 0 && (
                      <span className="ml-1.5 font-normal text-accent">복습 {due}</span>
                    )}
                  </span>
                  <span className="tabular-nums text-muted">
                    {seen}/{catTotal}
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-bg" aria-hidden>
                  <div
                    className="h-full rounded-full bg-accent transition-[width] duration-500"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>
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
            onClick={() => markVersionSeen()}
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

      <div className="fixed inset-x-0 bottom-0 bg-gradient-to-t from-bg via-bg to-transparent px-5 pt-6 pb-[max(env(safe-area-inset-bottom),1.25rem)]">
        <div className="mx-auto max-w-md space-y-2">
          <div
            role="radiogroup"
            aria-label="학습 영역 선택"
            className="grid grid-cols-4 gap-1 rounded-2xl border border-line/70 bg-surface p-1 shadow-[0_1px_0_var(--line)]"
          >
            {STUDY_SCOPES.map((s) => {
              const active = s === scope;
              return (
                <button
                  key={s}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onScopeChange(s)}
                  className={`min-h-11 rounded-xl px-1 text-[13px] transition ${
                    active ? "bg-ink font-semibold text-bg" : "text-muted hover:text-ink"
                  }`}
                >
                  {SCOPE_LABEL[s]}
                </button>
              );
            })}
          </div>
          <button
            onClick={onStart}
            className="block w-full rounded-2xl bg-accent py-4 text-[17px] font-semibold text-accent-ink shadow-lg shadow-accent/20 transition active:scale-[0.98]"
          >
            {startLabel}
            <span className="ml-2 text-sm font-normal opacity-80">
              {scope === "all" ? `${SET_SIZE}문제 · 약 1분` : `${SET_SIZE}문제`}
            </span>
          </button>
        </div>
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
