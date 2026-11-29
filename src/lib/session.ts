import { CATEGORY_LABEL, type Category, type Question } from "@/data/types";
import type { DateKey } from "./date";
import type { Progress } from "./progress";
import { freshWeight, type QuestionStatsMap } from "./stats";

/** 학습 1회 문제 수: 3문제(약 1분). (docs/adr/0010-three-question-set-and-scope.md) */
export const SET_SIZE = 3;
/** 처음 보는 문제가 남아 있으면 1회 학습 안에 최소 이만큼은 새 문제로 채운다. */
export const MIN_FRESH = 1;
export const CATEGORIES: Category[] = ["spelling", "spacing", "vocab"];

export type StudyScope = "all" | Category;
export const STUDY_SCOPES: StudyScope[] = ["all", ...CATEGORIES];
export const SCOPE_LABEL: Record<StudyScope, string> = {
  all: "전체",
  ...CATEGORY_LABEL,
};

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
 * Efraimidis-Spirakis 가중치 비복원 추출. (docs/adr/0011)
 * 가중치가 클수록 앞쪽에 놓일 확률이 높아지며, 모든 가중치가 같으면 균등 무작위 섞기와 같다.
 */
function weightedShuffle(items: Question[], stats: QuestionStatsMap | undefined, rand: Random): Question[] {
  if (!stats || Object.keys(stats).length === 0) return shuffle(items, rand);
  return items
    .map((q) => {
      const u = Math.max(rand(), 1e-9);
      const w = freshWeight(stats[q.id]);
      return { q, key: Math.pow(u, 1 / w) };
    })
    .sort((a, b) => b.key - a.key)
    .map((x) => x.q);
}

function splitPool(
  pool: Question[],
  progress: Progress,
  day: DateKey,
  rand: Random,
  stats?: QuestionStatsMap,
) {
  const due = pool
    .filter((q) => progress.cards[q.id] && progress.cards[q.id].due <= day)
    .sort((a, b) => progress.cards[a.id].due.localeCompare(progress.cards[b.id].due));
  const fresh = weightedShuffle(
    pool.filter((q) => !progress.cards[q.id]),
    stats,
    rand,
  );
  const later = pool
    .filter((q) => progress.cards[q.id] && progress.cards[q.id].due > day)
    .sort((a, b) => progress.cards[a.id].due.localeCompare(progress.cards[b.id].due));
  return { due, fresh, later };
}

/**
 * 학습 1회(3문제)를 고른다.
 * - 전체("all"): 맞춤법·띄어쓰기·어휘에서 1문제씩. 복습할 문제가 있는 영역은 오래 밀린 순으로 내되,
 *   새 문제가 남아 있는 영역이 있으면 전체 3문제 중 최소 MIN_FRESH(1)문제는 새 문제를 보장한다.
 * - 특정 영역: 해당 영역에서 3문제. 새 문제 MIN_FRESH개를 먼저 자리 잡아 두고 나머지를 복습 → 새 문제 → 다음 복습 순으로 채운다.
 * - stats가 있으면 새 문제 순서에 난이도·담아두기 가중치를 반영한다. (docs/adr/0011)
 */
export function pickSet(
  questions: Question[],
  progress: Progress,
  day: DateKey,
  scope: StudyScope = "all",
  rand: Random = Math.random,
  stats?: QuestionStatsMap,
): Question[] {
  if (scope !== "all") {
    const pool = questions.filter((q) => q.category === scope);
    const { due, fresh, later } = splitPool(pool, progress, day, rand, stats);
    const reserved = fresh.slice(0, Math.min(MIN_FRESH, SET_SIZE));
    const rest = [...due, ...fresh.slice(reserved.length), ...later];
    return [...rest.slice(0, SET_SIZE - reserved.length), ...reserved];
  }

  const buckets = CATEGORIES.map((category) => {
    const { due, fresh, later } = splitPool(
      questions.filter((q) => q.category === category),
      progress,
      day,
      rand,
      stats,
    );
    const pick = due[0] ?? fresh[0] ?? later[0];
    return { category, due, fresh, later, pick };
  }).filter((b): b is typeof b & { pick: Question } => Boolean(b.pick));

  // 새 문제가 남아 있는데 모든 자리가 복습/예정 문제로 채워졌다면,
  // 복습이 가장 덜 급한 영역 1곳을 새 문제로 바꿔 매일 새 문제를 접하게 한다.
  const freshCount = buckets.filter((b) => !progress.cards[b.pick.id]).length;
  if (freshCount < MIN_FRESH) {
    const replaceable = shuffle(
      buckets.filter((b) => progress.cards[b.pick.id] && b.fresh.length > 0),
      rand,
    ).sort((a, b) => progress.cards[b.pick.id].due.localeCompare(progress.cards[a.pick.id].due));
    for (const target of replaceable.slice(0, MIN_FRESH - freshCount)) {
      target.pick = target.fresh[0];
    }
  }

  return buckets.map((b) => b.pick);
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

/** 끝까지 도전 모드용 문제 덱. 선택한 영역의 전체 문제를 중복 없이 섞어 돌려준다. */
export function buildEndlessDeck(
  questions: Question[],
  scope: StudyScope = "all",
  rand: Random = Math.random,
): Question[] {
  const pool = scope === "all" ? questions : questions.filter((q) => q.category === scope);
  return shuffle(pool, rand).map((q) => shuffleOptions(q, rand));
}
