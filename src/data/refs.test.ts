import { describe, expect, it } from "vitest";
import { QUESTIONS } from "./questions";
import { resolveRef, SPELLING_RULES_URL, STANDARD_RULES_URL } from "./refs";

describe("resolveRef", () => {
  it("한글 맞춤법 조항과 붙임 표기에 원문 앵커를 붙인다", () => {
    expect(resolveRef({ kind: "rule", detail: "제42항" }).url).toBe(`${SPELLING_RULES_URL}#a262`);
    expect(resolveRef({ kind: "rule", detail: "제35항 [붙임 2]" }).url).toBe(`${SPELLING_RULES_URL}#a255`);
    expect(resolveRef({ kind: "rule", detail: "제6항" }).url).toBe(`${SPELLING_RULES_URL}#a278`);
  });

  it("표준어 규정 조항에 원문 앵커를 붙인다", () => {
    expect(resolveRef({ kind: "standard", detail: "제25항" }).url).toBe(`${STANDARD_RULES_URL}#a385`);
  });

  it("전체 문제의 모든 규정 출처가 조항 앵커를 가진다", () => {
    for (const q of QUESTIONS) {
      for (const r of q.refs) {
        if (r.source === "한글 맞춤법" || r.source === "표준어 규정") {
          expect(r.url, `${q.id} ${r.source} ${r.detail}`).toMatch(/#a\d+$/);
        }
      }
    }
  });
});
