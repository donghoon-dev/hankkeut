import { describe, expect, it } from "vitest";
import { freshWeight, MIN_ATTEMPTS_DISPLAY, MIN_ATTEMPTS_PRIORITY, wrongRate } from "./stats";

describe("stats", () => {
  it("표본이 최소 기준 미만이면 오답률을 숨기고 이상이면 백분율을 돌려준다", () => {
    expect(wrongRate(undefined)).toBeNull();
    expect(wrongRate({ attempts: MIN_ATTEMPTS_DISPLAY - 1, wrongCount: 5, bookmarkCount: 0 })).toBeNull();
    expect(wrongRate({ attempts: 10, wrongCount: 4, bookmarkCount: 1 })).toBe(40);
    expect(wrongRate({ attempts: 30, wrongCount: 19, bookmarkCount: 3 })).toBe(63);
  });

  it("표본이 충분할 때 쉬운 문제는 가중치를 낮추고 즐겨찾기 많은 문제는 높인다", () => {
    // 표본 부족 → 중립 1.0
    expect(freshWeight({ attempts: MIN_ATTEMPTS_PRIORITY - 1, wrongCount: 0, bookmarkCount: 0 })).toBe(1);

    // 매우 쉬운 문제 (정답률 95%, 담기 0) → 0.35
    const easy = freshWeight({ attempts: 40, wrongCount: 2, bookmarkCount: 0 });
    expect(easy).toBeCloseTo(0.35, 2);

    // 헷갈리는 문제 (정답률 60%, 담기 0) → 1.25
    const tricky = freshWeight({ attempts: 40, wrongCount: 16, bookmarkCount: 0 });
    expect(tricky).toBeCloseTo(1.25, 2);

    // 헷갈리고 담기도 많은 문제 → 더 높고 상한 2.5 이내
    const popular = freshWeight({ attempts: 40, wrongCount: 16, bookmarkCount: 8 });
    expect(popular).toBeGreaterThan(tricky);
    expect(popular).toBeLessThanOrEqual(2.5);
  });

  it("헷갈렸어요로 맞힌 답은 정답률에서 빼서 쉬운 문제로 잡히지 않게 한다", () => {
    // 틀림 2 + 찍어서 맞힘 14 → 실제 정답률 60% → 1.25
    expect(freshWeight({ attempts: 40, wrongCount: 2, unsureCount: 14, bookmarkCount: 0 })).toBeCloseTo(1.25, 2);
    // 화면 오답률은 틀린 답만 센다
    expect(wrongRate({ attempts: 40, wrongCount: 2, unsureCount: 14, bookmarkCount: 0 })).toBe(5);
  });
});
