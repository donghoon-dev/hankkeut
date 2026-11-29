"use client";

import { useState } from "react";
import { QUESTION_BY_ID } from "@/data/questions";
import { CATEGORY_LABEL, type Question } from "@/data/types";
import { listBookmarkedQuestions, toggleBookmark, useBookmarks } from "@/lib/bookmarks";
import { SCOPE_LABEL, STUDY_SCOPES, type StudyScope } from "@/lib/session";
import { GlossaryText } from "./GlossaryText";

interface Props {
  onBack: () => void;
  onReview: (questions: Question[]) => void;
}

/**
 * 담아둔 문제·어휘를 모아 보고 바로 복습하는 나만의 단어장.
 * 현재는 기기(localStorage)에 저장하며, 추후 로그인 동기화와 연결할 수 있게 분리했다.
 */
export function Wordbook({ onBack, onReview }: Props) {
  const bookmarks = useBookmarks();
  const [scope, setScope] = useState<StudyScope>("all");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const allSaved = listBookmarkedQuestions(bookmarks, QUESTION_BY_ID, "all");
  const visible = listBookmarkedQuestions(bookmarks, QUESTION_BY_ID, scope);

  const toggleExpand = (id: string) =>
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pt-[max(env(safe-area-inset-top),1.25rem)] pb-32">
      <header className="flex items-center justify-between py-3">
        <button
          type="button"
          onClick={onBack}
          className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-sm text-muted transition hover:bg-surface hover:text-ink"
        >
          <span aria-hidden>←</span>
          <span>돌아가기</span>
        </button>
        <span className="text-xs tabular-nums text-muted">총 {allSaved.length}개</span>
      </header>

      <div className="animate-rise mt-1">
        <h1 className="font-serif text-2xl font-bold tracking-tight">내 단어장</h1>
        <p className="mt-1 text-[13px] text-muted">
          담아둔 어휘와 헷갈린 표현을 언제든 꺼내 보고 복습할 수 있어요.
        </p>
      </div>

      <div
        role="tablist"
        aria-label="단어장 영역 필터"
        className="mt-4 grid grid-cols-4 gap-1 rounded-2xl border border-line/70 bg-surface p-1 shadow-[0_1px_0_var(--line)]"
      >
        {STUDY_SCOPES.map((s) => {
          const active = s === scope;
          return (
            <button
              key={s}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setScope(s)}
              className={`min-h-11 rounded-xl px-1 text-[13px] transition ${
                active ? "bg-ink font-semibold text-bg" : "text-muted hover:text-ink"
              }`}
            >
              {SCOPE_LABEL[s]}
            </button>
          );
        })}
      </div>

      {visible.length === 0 ? (
        <section className="animate-rise mt-6 rounded-3xl bg-surface p-6 text-center shadow-[0_1px_0_var(--line)]">
          <p className="text-[15px] font-medium text-ink">
            {allSaved.length === 0
              ? "아직 담아둔 문제가 없어요."
              : `${SCOPE_LABEL[scope]}에 담아둔 문제가 없어요.`}
          </p>
          <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
            문제를 푼 뒤 해설 화면에서 <b className="font-medium text-ink">☆ 담기</b>를 누르면 이곳에 모여요.
          </p>
        </section>
      ) : (
        <ul className="mt-4 space-y-3">
          {visible.map(({ q }) => {
            const isOpen = Boolean(expanded[q.id]);
            const answerText = q.options[q.answer];
            return (
              <li
                key={q.id}
                className="animate-rise rounded-3xl bg-surface p-5 shadow-[0_1px_0_var(--line)]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="inline-block rounded-full bg-accent-soft px-2.5 py-0.5 text-[11px] font-medium text-accent">
                      {CATEGORY_LABEL[q.category]}
                    </span>
                    <h2 className="mt-2 font-serif text-xl font-bold text-ink">{answerText}</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleBookmark(q.id)}
                    aria-label={`${answerText} 단어장에서 빼기`}
                    className="-mt-1 -mr-1.5 grid size-11 shrink-0 place-items-center rounded-full text-accent transition hover:bg-bg"
                  >
                    <StarIcon filled />
                  </button>
                </div>

                {q.words ? (
                  <dl className="mt-2.5 space-y-1.5">
                    {q.words.map((w) => (
                      <div key={w.word}>
                        <dt className="text-sm font-semibold text-ink">
                          {w.word}
                          {w.hanja && <span className="ml-1.5 text-xs font-normal text-muted">{w.hanja}</span>}
                        </dt>
                        <dd className="text-[13px] leading-relaxed text-muted">{w.meaning}</dd>
                      </div>
                    ))}
                  </dl>
                ) : (
                  <p className="mt-2 text-sm leading-relaxed text-muted">
                    {q.explanation.split(". ")[0].replace(/\.$/, "")}.
                  </p>
                )}

                <div className="mt-3 rounded-2xl bg-bg px-3.5 py-2.5">
                  {q.example.split(" / ").map((line) => (
                    <p key={line} className="font-serif text-[14px] leading-relaxed text-ink">
                      {line}
                    </p>
                  ))}
                </div>

                <div className="mt-2 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => toggleExpand(q.id)}
                    aria-expanded={isOpen}
                    className="-ml-2 inline-flex min-h-11 items-center px-2 text-xs font-medium text-muted transition hover:text-ink"
                  >
                    {isOpen ? "해설 접기 ▲" : "해설·출처 보기 ▼"}
                  </button>
                </div>

                {isOpen && (
                  <div className="animate-rise mt-1 border-t border-line pt-3">
                    <GlossaryText text={q.explanation} className="text-[14px] leading-relaxed text-ink" />
                    <ul className="mt-3 flex flex-wrap gap-1.5">
                      {q.refs.map((r) => (
                        <li key={r.source + r.detail}>
                          <a
                            href={r.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex min-h-11 items-center gap-1 whitespace-nowrap rounded-full border border-line px-3 text-xs text-muted transition hover:border-accent/60 hover:text-ink"
                          >
                            {r.source} {r.detail}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {visible.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 bg-gradient-to-t from-bg via-bg to-transparent px-5 pt-8 pb-[max(env(safe-area-inset-bottom),1.25rem)]">
          <button
            type="button"
            onClick={() => onReview(visible.map((v) => v.q))}
            className="mx-auto block w-full max-w-md rounded-2xl bg-accent py-4 text-[17px] font-semibold text-accent-ink shadow-lg shadow-accent/20 transition active:scale-[0.98]"
          >
            담은 문제 복습하기
            <span className="ml-2 text-sm font-normal opacity-80">
              {Math.min(visible.length, 10)}문제
            </span>
          </button>
        </div>
      )}
    </main>
  );
}

export function StarIcon({ filled }: { filled: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
      <path
        d="M12 3.5l2.63 5.33 5.88.86-4.25 4.14 1 5.86L12 16.92l-5.26 2.77 1-5.86-4.25-4.14 5.88-.86L12 3.5z"
        fill={filled ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}
