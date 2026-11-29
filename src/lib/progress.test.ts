import { describe, expect, it } from "vitest";
import { QUESTIONS } from "@/data/questions";
import {
  dueCount,
  emptyProgress,
  grass,
  longestStreak,
  nextBox,
  recordSet,
  streak,
  totals,
  type CardState,
  type Progress,
} from "./progress";
import { buildEndlessDeck, pickSet, shuffleOptions } from "./session";

const withDays = (...days: string[]): Progress => {
  const p = emptyProgress();
  for (const d of days) p.days[d] = { sets: 1, correct: 6, total: 6 };
  return p;
};

describe("streak", () => {
  it("오늘 했으면 오늘부터 거꾸로 센다", () => {
    expect(streak(withDays("2026-11-27", "2026-11-28", "2026-11-29"), "2026-11-29")).toBe(3);
  });
  it("오늘 아직 안 했어도 어제까지 이어졌으면 유지된다", () => {
    expect(streak(withDays("2026-11-27", "2026-11-28"), "2026-11-29")).toBe(2);
  });
  it("어제를 건너뛰면 0", () => {
    expect(streak(withDays("2026-11-26", "2026-11-27"), "2026-11-29")).toBe(0);
  });
  it("월말·연말을 넘어가도 이어진다", () => {
    expect(streak(withDays("2026-12-31", "2027-01-01"), "2027-01-01")).toBe(2);
  });
  it("최장 기록", () => {
    expect(longestStreak(withDays("2026-11-01", "2026-11-02", "2026-11-03", "2026-11-10"))).toBe(3);
  });
});

describe("recordSet", () => {
  it("틀린 문제는 내일, 처음 보고 맞힌 문제는 4일 뒤에 다시 나온다", () => {
    const p = recordSet(emptyProgress(), [
      { id: "a", correct: false },
      { id: "b", correct: true },
    ], "2026-11-29");
    expect(p.cards.a).toMatchObject({ box: 0, due: "2026-11-30" });
    expect(p.cards.b).toMatchObject({ box: 2, due: "2026-12-03" });
    expect(p.days["2026-11-29"]).toEqual({ sets: 1, correct: 1, total: 2 });
  });
  it("같은 날 두 번 학습하면 횟수가 쌓인다", () => {
    let p = recordSet(emptyProgress(), [{ id: "a", correct: true }], "2026-11-29");
    p = recordSet(p, [{ id: "a", correct: true }], "2026-11-29");
    expect(p.days["2026-11-29"].sets).toBe(2);
  });
  it("복습일 전에 다시 맞혀도 상자와 복습일은 그대로다", () => {
    let p = recordSet(emptyProgress(), [{ id: "a", correct: true }], "2026-11-29");
    p = recordSet(p, [{ id: "a", correct: true }], "2026-11-29");
    expect(p.cards.a).toMatchObject({ box: 2, due: "2026-12-03", seen: 2 });
  });
  it("복습일 전이라도 틀리면 내일 다시 나온다", () => {
    let p = recordSet(emptyProgress(), [{ id: "a", correct: true }], "2026-11-29");
    p = recordSet(p, [{ id: "a", correct: false }], "2026-11-30");
    expect(p.cards.a).toMatchObject({ box: 0, due: "2026-12-01" });
  });
  it("복습일에 맞히면 다음 상자로 간다", () => {
    let p = recordSet(emptyProgress(), [{ id: "a", correct: true }], "2026-11-29");
    p = recordSet(p, [{ id: "a", correct: true }], "2026-12-03");
    expect(p.cards.a).toMatchObject({ box: 3, due: "2026-12-10" });
  });
});

describe("nextBox", () => {
  const card = (box: number, due: string): CardState => ({ box, due, seen: 3, correct: 3 });
  const day = "2026-11-29";

  it("간격은 성숙할수록 몇 달 단위까지 늘어난다", () => {
    expect(nextBox(card(5, day), { id: "a", correct: true }, day)).toEqual({ box: 6, due: "2027-01-28" });
    expect(nextBox(card(8, day), { id: "a", correct: true }, day)).toEqual({ box: 8, due: "2027-05-28" });
  });
  it("잘 알던 문제(30일 이상)를 틀리면 두 단계만 내려간다", () => {
    expect(nextBox(card(6, day), { id: "a", correct: false }, day).box).toBe(4);
    expect(nextBox(card(5, day), { id: "a", correct: false }, day).box).toBe(3);
  });
  it("덜 익은 문제를 틀리면 처음으로", () => {
    expect(nextBox(card(4, day), { id: "a", correct: false }, day)).toEqual({ box: 0, due: "2026-11-30" });
  });
  it("헷갈렸어요: 상자를 올리지 않고 같은 간격으로 다시", () => {
    expect(nextBox(card(3, day), { id: "a", correct: true, unsure: true }, day)).toEqual({ box: 3, due: "2026-12-06" });
  });
  it("처음 보고 헷갈렸어요: 이틀 뒤", () => {
    expect(nextBox(undefined, { id: "a", correct: true, unsure: true }, day)).toEqual({ box: 1, due: "2026-12-01" });
  });
});

describe("grass", () => {
  it("마지막 열은 이번 주(일~토)이고 미래 칸을 표시한다", () => {
    // 2026-11-29는 일요일
    const cols = grass(withDays("2026-11-29"), "2026-11-29", 4);
    expect(cols).toHaveLength(4);
    const last = cols[3];
    expect(last[0]).toMatchObject({ day: "2026-11-29", level: 1, future: false });
    expect(last[1].future).toBe(true);
  });
});

describe("pickSet", () => {
  it("전체(섞어서)는 영역별 1문제씩 3문제", () => {
    const set = pickSet(QUESTIONS, emptyProgress(), "2026-11-29", "all");
    expect(set).toHaveLength(3);
    expect(set.map((q) => q.category)).toEqual(["spelling", "spacing", "vocab"]);
  });
  it("특정 영역을 고르면 해당 영역 3문제만 나온다", () => {
    const set = pickSet(QUESTIONS, emptyProgress(), "2026-11-29", "vocab");
    expect(set).toHaveLength(3);
    expect(set.every((q) => q.category === "vocab")).toBe(true);
  });
  it("복습할 때가 된 문제를 먼저 낸다", () => {
    const target = QUESTIONS.find((q) => q.category === "vocab")!;
    const p = recordSet(emptyProgress(), [{ id: target.id, correct: false }], "2026-11-28");
    const set = pickSet(QUESTIONS, p, "2026-11-29", "all");
    expect(set.find((q) => q.category === "vocab")?.id).toBe(target.id);
  });
  it("세 영역 모두 복습이 밀려 있어도 3문제 중 최소 1문제는 새 문제를 낸다", () => {
    const sp = QUESTIONS.find((q) => q.category === "spelling")!;
    const sc = QUESTIONS.find((q) => q.category === "spacing")!;
    const vc = QUESTIONS.find((q) => q.category === "vocab")!;
    let p = recordSet(emptyProgress(), [{ id: sp.id, correct: false }], "2026-11-20");
    p = recordSet(p, [{ id: sc.id, correct: false }], "2026-11-22");
    p = recordSet(p, [{ id: vc.id, correct: false }], "2026-11-28");
    const set = pickSet(QUESTIONS, p, "2026-11-29", "all", () => 0);
    expect(set).toHaveLength(3);
    expect(set.filter((q) => !p.cards[q.id]).length).toBe(1);
    // 가장 덜 급한 복습(vocab) 자리가 새 문제로 바뀐다.
    expect(set.find((q) => q.category === "spelling")?.id).toBe(sp.id);
    expect(set.find((q) => q.category === "spacing")?.id).toBe(sc.id);
    expect(p.cards[set.find((q) => q.category === "vocab")!.id]).toBeUndefined();
  });
  it("특정 영역에서 복습이 밀려 있어도 새 문제 1개를 보장한다", () => {
    const vocab = QUESTIONS.filter((q) => q.category === "vocab");
    const overdue = vocab.slice(0, 5);
    const p = recordSet(emptyProgress(), overdue.map((q) => ({ id: q.id, correct: false })), "2026-11-20");
    const picked = pickSet(QUESTIONS, p, "2026-11-29", "vocab");
    expect(picked).toHaveLength(3);
    expect(picked.filter((q) => p.cards[q.id]).length).toBe(2);
    expect(picked.filter((q) => !p.cards[q.id]).length).toBe(1);
  });
  it("새 문제가 바닥나면 복습으로 모두 채운다", () => {
    const spacing = QUESTIONS.filter((q) => q.category === "spacing");
    const p = recordSet(emptyProgress(), spacing.map((q) => ({ id: q.id, correct: false })), "2026-11-20");
    const picked = pickSet(QUESTIONS, p, "2026-11-29", "spacing");
    expect(picked).toHaveLength(3);
    expect(picked.every((q) => p.cards[q.id])).toBe(true);
  });
  it("보기를 섞어도 정답은 그대로다", () => {
    const q = QUESTIONS[0];
    const s = shuffleOptions(q, () => 0);
    expect(s.options[s.answer]).toBe(q.options[q.answer]);
  });
  it("통계 가중치가 있으면 어려운·인기 문제가 매우 쉬운 문제보다 먼저 뽑힌다", () => {
    const pool = QUESTIONS.filter((q) => q.category === "vocab").slice(0, 4);
    const [easy, hardPopular, mid1, mid2] = pool;
    const stats = {
      [easy.id]: { attempts: 100, wrongCount: 2, bookmarkCount: 0 },
      [hardPopular.id]: { attempts: 100, wrongCount: 45, bookmarkCount: 25 },
      [mid1.id]: { attempts: 100, wrongCount: 15, bookmarkCount: 0 },
      [mid2.id]: { attempts: 100, wrongCount: 15, bookmarkCount: 0 },
    };
    // 동일한 난수(0.5)일 때 가중치가 가장 큰 hardPopular가 첫 순위에 오고 easy는 뒤로 밀린다.
    const picked = pickSet(pool, emptyProgress(), "2026-11-29", "vocab", () => 0.5, stats);
    expect(picked.some((q) => q.id === hardPopular.id)).toBe(true);
    expect(picked.some((q) => q.id === easy.id)).toBe(false);
  });
});

describe("totals", () => {
  it("현행 문제 목록을 넘기면 빠진 문제는 만난 문제 수에서 제외한다", () => {
    const p = recordSet(emptyProgress(), [
      { id: "sp-keep", correct: true },
      { id: "sp-retired", correct: false },
    ], "2026-11-29");
    expect(totals(p).learned).toBe(2);
    expect(totals(p, new Set(["sp-keep"])).learned).toBe(1);
    expect(totals(p, new Set(["sp-keep"])).total).toBe(2);
  });
  it("오늘 복습할 문제 수를 현행 문제 기준으로 센다", () => {
    const p = recordSet(
      emptyProgress(),
      [
        { id: "due-active", correct: false },
        { id: "due-retired", correct: false },
        { id: "later-active", correct: true },
      ],
      "2026-11-28",
    );
    expect(dueCount(p, "2026-11-29", new Set(["due-active", "later-active"]))).toBe(1);
  });
});

describe("buildEndlessDeck", () => {
  it("선택한 영역의 모든 문제를 중복 없이 섞어 돌려준다", () => {
    const deck = buildEndlessDeck(QUESTIONS, "spacing", () => 0.3);
    const expected = QUESTIONS.filter((q) => q.category === "spacing");
    expect(deck).toHaveLength(expected.length);
    expect(new Set(deck.map((q) => q.id)).size).toBe(expected.length);
    expect(deck.every((q) => q.category === "spacing")).toBe(true);
  });
});
