import { CATEGORY_LABEL, type Question } from "@/data/types";
import { grass, streak, type Answer, type Progress } from "@/lib/progress";
import { WeekStrip } from "./Grass";

interface Props {
  progress: Progress;
  set: Question[];
  answers: Answer[];
  day: string;
  onHome: () => void;
  onAgain: () => void;
}

function message(score: number, total: number) {
  if (score === total) return "전부 맞혔어요. 완벽해요!";
  if (score >= total - 2) return "잘했어요. 틀린 문제는 내일 다시 나와요.";
  return "괜찮아요. 틀린 문제는 내일 다시 만나면 돼요.";
}

export function Result({ progress, set, answers, day, onHome, onAgain }: Props) {
  const score = answers.filter((a) => a.correct).length;
  const current = streak(progress, day);
  const firstToday = progress.days[day]?.sets === 1;
  const wrong = set.filter((q) => answers.find((a) => a.id === q.id && !a.correct));

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pt-[max(env(safe-area-inset-top),1.25rem)] pb-44">
      <section className="mt-10 text-center">
        <p className="text-sm text-muted">{firstToday ? "오늘의 학습 완료" : "추가 학습 완료"}</p>
        <p className="animate-pop mt-3 font-serif text-7xl font-bold tabular-nums text-accent">
          {current}
          <span className="ml-1 text-2xl text-ink">일째</span>
        </p>
        <p className="mt-4 text-[17px]">
          {set.length}문제 중 <b className="tabular-nums">{score}</b>문제 정답
        </p>
        <p className="mt-1 text-sm text-muted">{message(score, set.length)}</p>
      </section>

      <section className="animate-rise mt-8 rounded-3xl bg-surface px-5 py-4 shadow-[0_1px_0_var(--line)]">
        <p className="mb-3 text-sm text-muted">이번 주</p>
        <WeekStrip cells={grass(progress, day, 1)[0]} today={day} />
      </section>

      {wrong.length > 0 && (
        <section className="animate-rise mt-8 rounded-3xl bg-surface p-5 shadow-[0_1px_0_var(--line)] [animation-delay:80ms]">
          <p className="text-sm text-muted">다시 볼 문제</p>
          <ul className="mt-3 space-y-3">
            {wrong.map((q) => (
              <li key={q.id} className="text-[15px] leading-relaxed">
                <span className="mr-2 text-xs text-accent">{CATEGORY_LABEL[q.category]}</span>
                <b>{q.options[q.answer]}</b>
                <span className="text-muted"> — {q.explanation.split(". ")[0].replace(/\.$/, "")}.</span>
              </li>
            ))}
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
          <button onClick={onAgain} className="w-full rounded-2xl py-3 text-[15px] text-muted transition hover:text-ink">
            한 번 더 학습하기
          </button>
        </div>
      </div>
    </main>
  );
}
