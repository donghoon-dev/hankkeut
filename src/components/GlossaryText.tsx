"use client";

import { useState } from "react";
import { splitGlossary, type GlossaryEntry } from "@/data/glossary";

interface Props {
  text: string;
  className?: string;
}

/**
 * 해설 문장 속 어려운 문법 용어(체언, 의존 명사 등)에 점선 밑줄을 두고,
 * 누르면 바로 아래에 쉬운 뜻과 예시를 띄워 준다.
 */
export function GlossaryText({ text, className }: Props) {
  const [active, setActive] = useState<GlossaryEntry | null>(null);
  const parts = splitGlossary(text);

  return (
    <div>
      <p className={className}>
        {parts.map((part, i) => {
          if (part.kind === "text") return <span key={i}>{part.text}</span>;
          const isOpen = active?.term === part.entry.term;
          return (
            <button
              key={`${part.entry.term}-${i}`}
              type="button"
              onClick={() => setActive(isOpen ? null : part.entry)}
              aria-expanded={isOpen}
              className={`inline cursor-pointer rounded px-0.5 underline decoration-dotted decoration-[1.5px] underline-offset-4 transition ${
                isOpen
                  ? "bg-accent-soft text-accent decoration-accent"
                  : "decoration-accent/70 hover:text-accent"
              }`}
            >
              {part.entry.term}
            </button>
          );
        })}
      </p>

      {active && (
        <div
          role="note"
          className="animate-rise mt-2.5 flex items-start gap-2 rounded-2xl border border-line bg-bg px-3.5 py-2.5 text-[13px] leading-relaxed"
        >
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-ink">{active.term}</p>
            <p className="mt-0.5 text-muted">{active.meaning}</p>
            <p className="mt-1 text-xs text-muted">
              <span className="font-medium text-ink">예</span> {active.example}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActive(null)}
            aria-label="용어 풀이 닫기"
            className="-mt-1 -mr-1.5 grid size-9 shrink-0 place-items-center rounded-full text-muted transition hover:bg-surface hover:text-ink"
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}
