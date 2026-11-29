import { describe, expect, it } from "vitest";
import { GLOSSARY, splitGlossary } from "./glossary";
import { QUESTIONS } from "./questions";

describe("glossary", () => {
  it("모든 용어에 뜻과 예시가 비어 있지 않고 중복이 없다", () => {
    const seen = new Set<string>();
    for (const g of GLOSSARY) {
      expect(g.term.trim().length).toBeGreaterThan(0);
      expect(g.meaning.trim().length).toBeGreaterThan(0);
      expect(g.example.trim().length).toBeGreaterThan(0);
      expect(seen.has(g.term)).toBe(false);
      seen.add(g.term);
    }
  });

  it("긴 용어를 우선 매칭하고 작은따옴표 안의 예시 단어는 건너뛴다", () => {
    const parts = splitGlossary("관형사형 뒤에 오는 '조사'가 아니라 체언 뒤의 조사예요.");
    const terms = parts.filter((p) => p.kind === "term").map((p) => p.entry.term);
    expect(terms).toEqual(["관형사형", "체언", "조사"]);
  });

  it("실제 문제 해설에서 체언·의존 명사·보조 용언을 찾아낸다", () => {
    const found = new Set<string>();
    for (const q of QUESTIONS) {
      for (const p of splitGlossary(q.explanation)) {
        if (p.kind === "term") found.add(p.entry.term);
      }
    }
    expect(found.has("체언")).toBe(true);
    expect(found.has("의존 명사")).toBe(true);
    expect(found.has("보조 용언")).toBe(true);
  });
});
