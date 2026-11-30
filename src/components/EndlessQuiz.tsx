"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CATEGORY_LABEL, type Question } from "@/data/types";
import { isBookmarked, toggleBookmark, useBookmarks } from "@/lib/bookmarks";
import type { Answer } from "@/lib/progress";
import { SCOPE_LABEL, type StudyScope } from "@/lib/session";
import { Feedback, Prompt, SpacingOption } from "./Quiz";
import { StarIcon } from "./Wordbook";

export interface EndlessOutcome {
  streakCount: number;
  clearedAll: boolean;
  answers: Answer[];
  missed?: { q: Question; chosen: string };
}

interface QuizProps {
  deck: Question[];
  scope: StudyScope;
  bestBefore: number;
  confirmQuit: boolean;
  onMarkDirty: () => void;
  onFinish: (outcome: EndlessOutcome) => void;
  onRequestQuit: () => void;
  onCancelQuit: () => void;
  onConfirmQuit: () => void;
}

/** 틀릴 때까지 계속 문제를 풀며 연속 정답 기록을 세우는 끝까지 도전 모드. */
export function EndlessQuiz({
  deck,
  scope,
  bestBefore,
  confirmQuit,
  onMarkDirty,
  onFinish,
  onRequestQuit,
  onCancelQuit,
  onConfirmQuit,
}: QuizProps) {
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const promptRef = useRef<HTMLHeadingElement | null>(null);
  const feedbackRef = useRef<HTMLElement | null>(null);
  const nextBtnRef = useRef<HTMLButtonElement | null>(null);

  const q = deck[index];
  const answered = selected !== null;
  const correct = selected === q.answer;
  const streakCount = answers.filter((a) => a.correct).length;
  const liveBest = Math.max(bestBefore, streakCount);
  const beatRecord = streakCount > bestBefore && streakCount > 0;
  const atDeckEnd = index === deck.length - 1;
  const endsNow = answered && (!correct || atDeckEnd);

  const choose = useCallback(
    (i: number) => {
      if (selected !== null || i >= q.options.length) return;
      setSelected(i);
      onMarkDirty();
      setAnswers((list) => [...list, { id: q.id, correct: i === q.answer, chosen: q.options[i] }]);
    },
    [onMarkDirty, q, selected],
  );

  // 맞혔지만 찍은 문제는 연속 기록에는 넣되, 복습 간격은 늘리지 않는다.
  const toggleUnsure = () =>
    setAnswers((list) => list.map((a) => (a.id === q.id ? { ...a, unsure: !a.unsure } : a)));

  const next = useCallback(() => {
    if (selected === null) return;
    if (!correct) {
      onFinish({
        streakCount,
        clearedAll: false,
        answers,
        missed: { q, chosen: q.options[selected] },
      });
      return;
    }
    if (atDeckEnd) {
      onFinish({ streakCount, clearedAll: true, answers });
      return;
    }
    setIndex((i) => i + 1);
    setSelected(null);
    window.scrollTo({ top: 0 });
  }, [answers, atDeckEnd, correct, onFinish, q, selected, streakCount]);

  useEffect(() => {
    if (index > 0) promptRef.current?.focus({ preventScroll: true });
  }, [index]);

  useEffect(() => {
    if (!answered) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    feedbackRef.current?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "nearest" });
  }, [answered]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (confirmQuit) {
        if (e.key === "Escape") onCancelQuit();
        return;
      }
      const n = Number(e.key);
      if (n >= 1 && n <= 4) {
        choose(n - 1);
      } else if (e.key === "Enter" && answered) {
        const interactive = e.target instanceof HTMLElement ? e.target.closest("a, button") : null;
        if (interactive && interactive !== nextBtnRef.current) return;
        e.preventDefault();
        next();
      } else if (e.key === "Escape") {
        onRequestQuit();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [answered, choose, confirmQuit, next, onCancelQuit, onRequestQuit]);

  const liveMessage = answered ? (correct ? "정답이에요." : `틀렸어요. 정답은 ${q.options[q.answer]}`) : "";

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pt-[max(env(safe-area-inset-top),1rem)] pb-32">
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {liveMessage}
      </p>

      <div className="flex items-center justify-between gap-3 py-2.5">
        <button
          onClick={onRequestQuit}
          aria-label="그만하기"
          className="-ml-2 grid size-11 shrink-0 place-items-center rounded-full text-muted transition hover:bg-surface"
        >
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden>
            <path d="M4 4l10 10M14 4L4 14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </button>

        <div className="flex items-center gap-2 text-xs tabular-nums">
          <span
            className={`rounded-full px-3 py-1 font-semibold ${
              beatRecord ? "bg-accent text-accent-ink" : "bg-surface text-ink"
            }`}
          >
            연속 {streakCount}문제
          </span>
          <span className="text-muted">최고 {liveBest}</span>
        </div>
      </div>

      {confirmQuit && (
        <div
          role="alertdialog"
          aria-labelledby="endless-quit-title"
          className="animate-rise mt-2 rounded-2xl border border-line bg-surface p-4 shadow-[0_1px_0_var(--line)]"
        >
          <p id="endless-quit-title" className="text-[15px] font-medium">
            끝까지 도전을 마칠까요?
          </p>
          <p className="mt-1 text-[13px] text-muted">
            중간에 나가면 이번 도전 기록은 저장되지 않아요.
          </p>
          <div className="mt-3 flex gap-2">
            <button
              onClick={onCancelQuit}
              autoFocus
              className="min-h-11 flex-1 rounded-xl bg-ink px-4 text-sm font-medium text-bg transition active:scale-[0.99]"
            >
              계속 도전
            </button>
            <button
              onClick={onConfirmQuit}
              className="min-h-11 flex-1 rounded-xl border border-line px-4 text-sm font-medium text-muted transition hover:text-ink"
            >
              그만두기
            </button>
          </div>
        </div>
      )}

      <div key={q.id} className="animate-rise">
        <div className="mt-4 flex flex-wrap gap-1.5">
          <span className="rounded-full bg-accent-soft px-3 py-1 text-xs font-medium text-accent">
            끝까지 도전 · {SCOPE_LABEL[scope]}
          </span>
          <span className="rounded-full bg-surface px-3 py-1 text-xs font-medium text-muted">
            {CATEGORY_LABEL[q.category]}
          </span>
        </div>
        <h2 ref={promptRef} tabIndex={-1} className="mt-4 font-serif text-[22px] leading-[1.6] outline-none">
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
                className={`flex min-h-14 items-center gap-3 rounded-2xl border px-4 py-4 text-left text-[17px] transition active:scale-[0.99] ${
                  {
                    idle: "border-line bg-surface hover:border-accent/50",
                    right: "border-good bg-good-soft text-good font-medium",
                    wrong: "border-bad bg-bad-soft text-bad",
                    dim: "border-line bg-surface opacity-55",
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
                <span>
                  {answered && q.category === "spacing" ? (
                    <SpacingOption text={opt} allOptions={q.options} />
                  ) : (
                    opt
                  )}
                </span>
              </button>
            );
          })}
        </div>

        {answered && (
          <Feedback
            ref={feedbackRef}
            q={q}
            correct={correct}
            chosen={q.options[selected]}
            unsure={correct ? Boolean(answers.find((a) => a.id === q.id)?.unsure) : null}
            onUnsure={toggleUnsure}
          />
        )}
      </div>

      {answered && (
        <div className="fixed inset-x-0 bottom-0 bg-gradient-to-t from-bg via-bg to-transparent px-5 pt-8 pb-[max(env(safe-area-inset-bottom),1.25rem)]">
          <button
            ref={nextBtnRef}
            onClick={next}
            className="animate-rise mx-auto block w-full max-w-md rounded-2xl bg-ink py-4 text-[17px] font-semibold text-bg transition active:scale-[0.98]"
          >
            {endsNow ? "도전 기록 보기" : `다음 문제 (${streakCount + 1}문제째 도전)`}
          </button>
        </div>
      )}
    </main>
  );
}

interface ResultProps {
  scope: StudyScope;
  outcome: EndlessOutcome;
  best: number;
  isNewRecord: boolean;
  onHome: () => void;
  onRetry: () => void;
}

export function EndlessResult({ scope, outcome, best, isNewRecord, onHome, onRetry }: ResultProps) {
  const bookmarks = useBookmarks();
  const missed = outcome.missed;
  const saved = missed ? isBookmarked(bookmarks, missed.q.id) : false;

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pt-[max(env(safe-area-inset-top),1.25rem)] pb-44">
      <section className="mt-10 text-center">
        <p className="text-sm text-muted">끝까지 도전 · {SCOPE_LABEL[scope]}</p>
        <p className="animate-pop mt-3 font-serif text-7xl font-bold tabular-nums text-accent">
          {outcome.streakCount}
          <span className="ml-1 text-2xl text-ink">문제</span>
        </p>
        <p className="mt-3 text-[15px] text-ink">
          {outcome.clearedAll
            ? "모든 문제를 한 번도 안 틀리고 마쳤어요!"
            : outcome.streakCount > 0
              ? `${outcome.streakCount}문제 연속으로 맞혔어요.`
              : "첫 문제부터 만만치 않았네요. 다시 도전해 볼까요?"}
        </p>
        <div className="mt-3 flex items-center justify-center gap-2 text-xs">
          {isNewRecord && (
            <span className="rounded-full bg-good-soft px-2.5 py-1 font-medium text-good">
              최고 기록 갱신!
            </span>
          )}
          <span className="text-muted">최고 기록 {best}문제</span>
        </div>
      </section>

      {missed && (
        <section className="animate-rise mt-8 rounded-3xl bg-surface p-5 shadow-[0_1px_0_var(--line)]">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs text-muted">여기서 멈췄어요</p>
              <p className="mt-1.5 text-[15px]">
                <span className="mr-2 text-xs font-medium text-accent">
                  {CATEGORY_LABEL[missed.q.category]}
                </span>
                <b>{missed.q.options[missed.q.answer]}</b>
                <span className="ml-2 text-xs text-bad">내 답: {missed.chosen}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => toggleBookmark(missed.q.id)}
              aria-pressed={saved}
              aria-label={saved ? "단어장에서 빼기" : "단어장에 담기"}
              className={`-mr-2 -mt-1 grid size-11 shrink-0 place-items-center rounded-full transition hover:bg-bg ${
                saved ? "text-accent" : "text-muted"
              }`}
            >
              <StarIcon filled={saved} />
            </button>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            {missed.q.explanation.split(". ")[0].replace(/\.$/, "")}.
          </p>
        </section>
      )}

      <div className="fixed inset-x-0 bottom-0 bg-gradient-to-t from-bg via-bg to-transparent px-5 pt-8 pb-[max(env(safe-area-inset-bottom),1.25rem)]">
        <div className="mx-auto flex max-w-md flex-col gap-2">
          <button
            onClick={onRetry}
            autoFocus
            className="w-full rounded-2xl bg-accent py-4 text-[17px] font-semibold text-accent-ink transition active:scale-[0.98]"
          >
            다시 도전하기
          </button>
          <button
            onClick={onHome}
            className="min-h-11 w-full rounded-2xl py-3 text-[15px] text-muted transition hover:text-ink"
          >
            홈으로
          </button>
        </div>
      </div>
    </main>
  );
}
