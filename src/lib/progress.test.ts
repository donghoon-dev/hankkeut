import { describe, expect, it } from "vitest";
import { QUESTIONS } from "@/data/questions";
import { emptyProgress, grass, longestStreak, recordSet, streak, type Progress } from "./progress";
import { pickSet, shuffleOptions } from "./session";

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
  it("틀린 문제는 내일, 맞힌 문제는 이틀 뒤에 다시 나온다", () => {
    const p = recordSet(emptyProgress(), [
      { id: "a", correct: false },
      { id: "b", correct: true },
    ], "2026-11-29");
    expect(p.cards.a).toMatchObject({ box: 0, due: "2026-11-30" });
    expect(p.cards.b).toMatchObject({ box: 1, due: "2026-12-01" });
    expect(p.days["2026-11-29"]).toEqual({ sets: 1, correct: 1, total: 2 });
  });
  it("같은 날 두 번 학습하면 횟수가 쌓인다", () => {
    let p = recordSet(emptyProgress(), [{ id: "a", correct: true }], "2026-11-29");
    p = recordSet(p, [{ id: "a", correct: true }], "2026-11-29");
    expect(p.days["2026-11-29"].sets).toBe(2);
    expect(p.cards.a.box).toBe(2);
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
  it("영역별 2문제씩 6문제", () => {
    const set = pickSet(QUESTIONS, emptyProgress(), "2026-11-29");
    expect(set).toHaveLength(6);
    expect(set.map((q) => q.category)).toEqual([
      "spelling", "spelling", "spacing", "spacing", "vocab", "vocab",
    ]);
  });
  it("복습할 때가 된 문제를 먼저 낸다", () => {
    const target = QUESTIONS.find((q) => q.category === "vocab")!;
    const p = recordSet(emptyProgress(), [{ id: target.id, correct: false }], "2026-11-28");
    const set = pickSet(QUESTIONS, p, "2026-11-29");
    expect(set.filter((q) => q.category === "vocab")[0].id).toBe(target.id);
  });
  it("보기를 섞어도 정답은 그대로다", () => {
    const q = QUESTIONS[0];
    const s = shuffleOptions(q, () => 0);
    expect(s.options[s.answer]).toBe(q.options[q.answer]);
  });
});
