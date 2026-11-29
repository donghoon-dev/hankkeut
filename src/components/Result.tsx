import { CATEGORY_LABEL, type Question } from "@/data/types";
import { isBookmarked, toggleBookmark, useBookmarks } from "@/lib/bookmarks";
import { addDays } from "@/lib/date";
import { grass, streak, type Answer, type Progress } from "@/lib/progress";
import { SCOPE_LABEL, type StudyScope } from "@/lib/session";
import { WeekStrip } from "./Grass";
import { StarIcon } from "./Wordbook";

interface Props {
  progress: Progress;
  set: Question[];
  answers: Answer[];
  day: string;
  scope: StudyScope;
  customHeading?: string;
  onHome: () => void;
  onAgain: () => void;
}

function message(score: number, total: number, hasTomorrow: boolean) {
  if (score === total) return "전부 맞혔어요. 완벽해요!";
  const retryHint = hasTomorrow
    ? "틀린 문제는 내일 다시 나와요."
    : "틀린 문제는 간격을 줄여서 곧 다시 나와요.";
  if (score >= Math.ceil((total * 2) / 3)) return `잘했어요. ${retryHint}`;
  if (score > 0) return `괜찮아요. ${retryHint}`;
  return `처음엔 누구나 헷갈려요. ${retryHint}`;
}

export function Result({ progress, set, answers, day, scope, customHeading, onHome, onAgain }: Props) {
  const bookmarks = useBookmarks();
  const score = answers.filter((a) => a.correct).length;
  const current = streak(progress, day);
  const firstToday = progress.days[day]?.sets === 1;
  const heading =
    customHeading ??
    (scope === "all"
      ? firstToday
        ? "오늘의 학습 완료"
        : "추가 학습 완료"
      : `${SCOPE_LABEL[scope]} 학습 완료`);
  const byId = new Map(answers.map((a) => [a.id, a]));
  const wrong = set
    .map((q) => ({ q, answer: byId.get(q.id) }))
    .filter((x): x is { q: Question; answer: Answer } => Boolean(x.answer && !x.answer.correct));
  const tomorrow = addDays(day, 1);
  const hasTomorrow = wrong.some(({ q }) => progress.cards[q.id]?.due === tomorrow);

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pt-[max(env(safe-area-inset-top),1.25rem)] pb-44">
      <section className="mt-10 text-center">
        <p className="text-sm text-muted">{heading}</p>
        <p className="animate-pop mt-3 font-serif text-7xl font-bold tabular-nums text-accent">
          {current}
          <span className="ml-1 text-2xl text-ink">일째</span>
        </p>
        <p className="mt-4 text-[17px]">
          {set.length}문제 중 <b className="tabular-nums">{score}</b>문제 정답
        </p>
        <p className="mt-1 text-sm text-muted">{message(score, set.length, hasTomorrow)}</p>
      </section>

      <section className="animate-rise mt-8 rounded-3xl bg-surface px-5 py-4 shadow-[0_1px_0_var(--line)]">
        <p className="mb-3 text-sm text-muted">이번 주</p>
        <WeekStrip cells={grass(progress, day, 1)[0]} today={day} />
      </section>

      {wrong.length > 0 && (
        <section className="animate-rise mt-8 rounded-3xl bg-surface p-5 shadow-[0_1px_0_var(--line)] [animation-delay:80ms]">
          <p className="text-sm text-muted">다시 볼 문제</p>
          <ul className="mt-3 space-y-3.5">
            {wrong.map(({ q, answer }) => {
              const saved = isBookmarked(bookmarks, q.id);
              return (
                <li key={q.id} className="flex items-start justify-between gap-2 text-[15px] leading-relaxed">
                  <div className="min-w-0 flex-1">
                    <div>
                      <span className="mr-2 text-xs font-medium text-accent">{CATEGORY_LABEL[q.category]}</span>
                      <b>{q.options[q.answer]}</b>
                      {answer.chosen && (
                        <span className="ml-2 text-xs text-bad">내 답: {answer.chosen}</span>
                      )}
                    </div>
                    <p className="mt-0.5 text-sm text-muted">
                      {q.explanation.split(". ")[0].replace(/\.$/, "")}.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleBookmark(q.id)}
                    aria-pressed={saved}
                    aria-label={saved ? "단어장에서 빼기" : "단어장에 담기"}
                    className={`-mr-2 -mt-1 grid size-11 shrink-0 place-items-center rounded-full transition hover:bg-bg ${
                      saved ? "text-accent" : "text-muted"
                    }`}
                  >
                    <StarIcon filled={saved} />
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <div className="fixed inset-x-0 bottom-0 bg-gradient-to-t from-bg via-bg to-transparent px-5 pt-8 pb-[max(env(safe-area-inset-bottom),1.25rem)]">
        <div className="mx-auto flex max-w-md flex-col gap-2">
          <button
            onClick={onHome}
            autoFocus
            className="w-full rounded-2xl bg-accent py-4 text-[17px] font-semibold text-accent-ink transition active:scale-[0.98]"
          >
            확인
          </button>
          <button onClick={onAgain} className="min-h-11 w-full rounded-2xl py-3 text-[15px] text-muted transition hover:text-ink">
            한 번 더 학습하기
          </button>
        </div>
      </div>
    </main>
  );
}
