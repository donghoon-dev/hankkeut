import type { Category, Question } from "@/data/types";
import type { DateKey } from "./date";
import type { Progress } from "./progress";

/** 학습 1회 구성: 영역별 2문제씩, 총 6문제. (docs/product/learning-design.md) */
export const PER_CATEGORY = 2;
export const CATEGORIES: Category[] = ["spelling", "spacing", "vocab"];

export type Random = () => number;

function shuffle<T>(items: T[], rand: Random): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * 영역별로 ① 복습할 때가 된 문제(오래 밀린 순) ② 처음 보는 문제(무작위)
 * ③ 그래도 모자라면 다음 복습일이 가까운 문제 순으로 고른다.
 */
export function pickSet(
  questions: Question[],
  progress: Progress,
  day: DateKey,
  rand: Random = Math.random,
): Question[] {
  const picked: Question[] = [];
  for (const category of CATEGORIES) {
    const pool = questions.filter((q) => q.category === category);
    const due = pool
      .filter((q) => progress.cards[q.id] && progress.cards[q.id].due <= day)
      .sort((a, b) => progress.cards[a.id].due.localeCompare(progress.cards[b.id].due));
    const fresh = shuffle(
      pool.filter((q) => !progress.cards[q.id]),
      rand,
    );
    const later = pool
      .filter((q) => progress.cards[q.id] && progress.cards[q.id].due > day)
      .sort((a, b) => progress.cards[a.id].due.localeCompare(progress.cards[b.id].due));
    picked.push(...[...due, ...fresh, ...later].slice(0, PER_CATEGORY));
  }
  return picked;
}

/** 정답이 늘 첫 번째에 있지 않도록 보기 순서를 섞는다. */
export function shuffleOptions(q: Question, rand: Random = Math.random): Question {
  const order = shuffle(
    q.options.map((_, i) => i),
    rand,
  );
  return {
    ...q,
    options: order.map((i) => q.options[i]),
    answer: order.indexOf(q.answer),
  };
}
