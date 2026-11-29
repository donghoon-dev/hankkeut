"use client";

import { useCallback, useEffect, useState } from "react";
import { CATEGORY_LABEL, type Question } from "@/data/types";
import type { Answer } from "@/lib/progress";
import { reportUrl } from "@/lib/report";
import { shuffleOptions } from "@/lib/session";

/** 문제 한 칸. retry는 틀린 문제를 학습 끝에 한 번 더 푸는 것이라 기록에 남지 않는다. */
interface Item {
  q: Question;
  retry: boolean;
}

interface Props {
  set: Question[];
  onFinish: (answers: Answer[]) => void;
  onQuit: () => void;
}

export function Quiz({ set, onFinish, onQuit }: Props) {
  const [items, setItems] = useState<Item[]>(() => set.map((q) => ({ q, retry: false })));
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const { q, retry } = items[index];
  const answered = selected !== null;
  const atEnd = index === items.length - 1;
  // 첫 바퀴가 끝날 때 틀린 문제가 있으면 한 번 더 푼다 (Anki의 "1분 뒤 다시").
  const wrongIds = answers.filter((a) => !a.correct).map((a) => a.id);
  const addsRetry = atEnd && !retry && wrongIds.length > 0;
  const isLast = atEnd && !addsRetry;
  const answer = answers.find((a) => a.id === q.id);

  const choose = useCallback(
    (i: number) => {
      if (selected !== null || i >= q.options.length) return;
      setSelected(i);
      if (!retry) setAnswers((a) => [...a, { id: q.id, correct: i === q.answer, chosen: q.options[i] }]);
    },
    [q, retry, selected],
  );

  const toggleUnsure = () =>
    setAnswers((list) => list.map((a) => (a.id === q.id ? { ...a, unsure: !a.unsure } : a)));

  const next = useCallback(() => {
    if (selected === null) return;
    if (isLast) {
      onFinish(answers);
      return;
    }
    if (addsRetry) {
      const again = set.filter((x) => wrongIds.includes(x.id));
      setItems((list) => [...list, ...again.map((x) => ({ q: shuffleOptions(x), retry: true }))]);
    }
    setIndex((i) => i + 1);
    setSelected(null);
    window.scrollTo({ top: 0 });
  }, [addsRetry, answers, isLast, onFinish, selected, set, wrongIds]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const n = Number(e.key);
      if (n >= 1 && n <= 4) choose(n - 1);
      else if (e.key === "Enter" && answered) {
        e.preventDefault();
        next();
      } else if (e.key === "Escape") onQuit();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [answered, choose, next, onQuit]);

  const correct = selected === q.answer;

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pt-[max(env(safe-area-inset-top),1rem)] pb-32">
      <div className="flex items-center gap-3 py-3">
        <button
          onClick={onQuit}
          aria-label="그만하기"
          className="-ml-2 grid size-10 place-items-center rounded-full text-muted transition hover:bg-surface"
        >
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden>
            <path d="M4 4l10 10M14 4L4 14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </button>
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-line" aria-hidden>
          <div
            className="h-full rounded-full bg-accent transition-[width] duration-500 ease-out"
            style={{ width: `${((index + (answered ? 1 : 0)) / items.length) * 100}%` }}
          />
        </div>
        <span className="w-9 text-right text-xs tabular-nums text-muted">
          {index + 1}/{items.length}
        </span>
      </div>

      <div key={`${q.id}-${retry}`} className="animate-rise">
        <div className="mt-4 flex flex-wrap gap-1.5">
          <span className="rounded-full bg-accent-soft px-3 py-1 text-xs font-medium text-accent">
            {CATEGORY_LABEL[q.category]}
          </span>
          {retry && (
            <span className="rounded-full bg-surface px-3 py-1 text-xs font-medium text-muted">
              한 번 더
            </span>
          )}
        </div>
        <h2 className="mt-4 font-serif text-[22px] leading-[1.6]">
          <Prompt text={q.prompt} fill={answered ? q.options[q.answer] : null} />
        </h2>

        <div className="mt-7 flex flex-col gap-2.5">
          {q.options.map((opt, i) => {
            const state = !answered
              ? "idle"
              : i === q.answer
                ? "right"
                : i === selected
                  ? "wrong"
                  : "dim";
            return (
              <button
                key={opt}
                onClick={() => choose(i)}
                disabled={answered}
                className={`flex items-center gap-3 rounded-2xl border px-4 py-4 text-left text-[17px] transition active:scale-[0.99] ${
                  {
                    idle: "border-line bg-surface hover:border-accent/50",
                    right: "border-good bg-good-soft text-good font-medium",
                    wrong: "border-bad bg-bad-soft text-bad",
                    dim: "border-line bg-surface opacity-50",
                  }[state]
                }`}
              >
                <span
                  className={`grid size-6 shrink-0 place-items-center rounded-full text-xs ${
                    state === "idle" ? "bg-bg text-muted" : "bg-surface/60"
                  }`}
                  aria-hidden
                >
                  {state === "right" ? "✓" : state === "wrong" ? "✕" : i + 1}
                </span>
                <span>{opt}</span>
              </button>
            );
          })}
        </div>

        {answered && (
          <Feedback
            q={q}
            correct={correct}
            chosen={q.options[selected]}
            unsure={!retry && correct ? Boolean(answer?.unsure) : null}
            onUnsure={toggleUnsure}
          />
        )}
      </div>

      {answered && (
        <div className="fixed inset-x-0 bottom-0 bg-gradient-to-t from-bg via-bg to-transparent px-5 pt-8 pb-[max(env(safe-area-inset-bottom),1.25rem)]">
          <button
            onClick={next}
            autoFocus
            className="animate-rise mx-auto block w-full max-w-md rounded-2xl bg-ink py-4 text-[17px] font-semibold text-bg transition active:scale-[0.98]"
          >
            {isLast ? "결과 보기" : addsRetry ? "틀린 문제 한 번 더" : "다음"}
          </button>
        </div>
      )}
    </main>
  );
}

/** "___" 를 빈칸으로 그리고, 답한 뒤에는 정답으로 채운다. 빈칸이 여럿이면 정답을 " / " 로 나눠 채운다. */
function Prompt({ text, fill }: { text: string; fill: string | null }) {
  const parts = text.split("___");
  const fills = fill?.split(" / ") ?? [];
  return (
    <>
      {parts.map((part, i) => (
        <span key={i}>
          {part}
          {i < parts.length - 1 &&
            (fill ? (
              <span className="rounded-md bg-good-soft px-1 text-good">{fills[i] ?? fill}</span>
            ) : (
              <span className="mx-0.5 inline-block w-14 translate-y-1 border-b-2 border-ink/40" aria-label="빈칸" />
            ))}
        </span>
      ))}
    </>
  );
}

interface FeedbackProps {
  q: Question;
  correct: boolean;
  chosen: string;
  /** null이면 "헷갈렸어요"를 보여 주지 않는다(틀렸거나 다시 푸는 문제). */
  unsure: boolean | null;
  onUnsure: () => void;
}

function Feedback({ q, correct, chosen, unsure, onUnsure }: FeedbackProps) {
  return (
    <section className="animate-rise mt-6 rounded-3xl bg-surface p-5 shadow-[0_1px_0_var(--line)]" aria-live="polite">
      <div className="flex items-start justify-between gap-3">
        <p className={`pt-1.5 font-semibold ${correct ? "text-good" : "text-bad"}`}>
          {correct ? "정답이에요" : `정답은 '${q.options[q.answer]}'`}
        </p>
        {unsure !== null && (
          <button
            onClick={onUnsure}
            aria-pressed={unsure}
            className={`min-h-9 shrink-0 rounded-full border px-3 text-[13px] transition ${
              unsure ? "border-accent bg-accent-soft text-accent" : "border-line text-muted hover:border-accent/50"
            }`}
          >
            {unsure ? "헷갈렸어요 ✓" : "헷갈렸어요"}
          </button>
        )}
      </div>
      {unsure && <p className="mt-1 text-[13px] text-muted">곧 다시 나와요.</p>}
      <p className="mt-2 text-[15px] leading-relaxed">{q.explanation}</p>

      {q.words && (
        <dl className="mt-4 space-y-2.5 border-t border-line pt-4">
          {q.words.map((w) => (
            <div key={w.word}>
              <dt className="text-[15px] font-semibold">
                {w.word}
                {w.hanja && <span className="ml-1.5 text-xs font-normal text-muted">{w.hanja}</span>}
              </dt>
              <dd className="mt-0.5 text-sm leading-relaxed text-muted">{w.meaning}</dd>
            </div>
          ))}
        </dl>
      )}

      <div className="mt-4 rounded-2xl bg-bg px-4 py-3">
        <p className="text-xs text-muted">예문</p>
        {q.example.split(" / ").map((line) => (
          <p key={line} className="mt-1 font-serif text-[15px] leading-relaxed">
            {line}
          </p>
        ))}
      </div>

      <div className="mt-4">
        <p className="text-xs text-muted">근거</p>
        <ul className="mt-1.5 flex flex-wrap gap-1.5">
          {q.refs.map((r) => (
            <li key={r.source + r.detail}>
              <a
                href={r.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-line px-3 py-1.5 text-[13px] transition hover:border-accent/60"
              >
                {r.source} {r.detail}
                <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden className="text-muted">
                  <path d="M3 1h6v6M9 1L1 9" stroke="currentColor" strokeWidth="1.4" fill="none" strokeLinecap="round" />
                </svg>
              </a>
            </li>
          ))}
        </ul>
      </div>

      <p className="mt-5 border-t border-line pt-4 text-[13px] text-muted">
        답이나 해설이 이상한가요?{" "}
        <a
          href={reportUrl(q, chosen)}
          target="_blank"
          rel="noreferrer"
          className="font-medium text-ink underline decoration-line underline-offset-4 hover:decoration-accent"
        >
          이 문제 신고하기
        </a>
      </p>
    </section>
  );
}
