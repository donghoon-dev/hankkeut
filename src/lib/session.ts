import type { Category, Question } from "@/data/types";
import type { DateKey } from "./date";
import type { Progress } from "./progress";

/** 학습 1회 구성: 영역별 2문제씩, 총 6문제. (docs/product/learning-design.md) */
export const PER_CATEGORY = 2;
/** 처음 보는 문제가 남아 있으면 영역마다 최소 이만큼은 새 문제로 채운다. 복습이 새 문제를 막지 않게. */
export const MIN_FRESH = 1;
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
 * 영역별로 ① 처음 보는 문제 MIN_FRESH개를 자리 잡아 두고
 * ② 남은 자리를 복습할 때가 된 문제(오래 밀린 순)로 채운다.
 * ③ 그래도 모자라면 처음 보는 문제, 다음 복습일이 가까운 문제 순으로 채운다.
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
    const reserved = fresh.slice(0, Math.min(MIN_FRESH, PER_CATEGORY));
    const rest = [...due, ...fresh.slice(reserved.length), ...later];
    picked.push(...rest.slice(0, PER_CATEGORY - reserved.length), ...reserved);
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
