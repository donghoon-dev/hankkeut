import { describe, expect, it } from "vitest";
import { QUESTIONS } from "@/data/questions";
import { reportUrl } from "./report";

describe("reportUrl", () => {
  const q = QUESTIONS[0];

  it("저장소의 새 이슈 화면으로 가고 제목에 문제 id가 들어간다", () => {
    const url = new URL(reportUrl(q, q.options[1]));
    expect(url.origin + url.pathname).toBe("https://github.com/donghoon-dev/hankkeut/issues/new");
    expect(url.searchParams.get("title")).toBe(`[신고] ${q.id}`);
    expect(url.searchParams.get("labels")).toBe("report");
  });

  it("본문에 문제, 정답, 내가 고른 답, 근거가 들어간다", () => {
    const body = new URL(reportUrl(q, q.options[1])).searchParams.get("body")!;
    expect(body).toContain(`id: \`${q.id}\``);
    expect(body).toContain(`정답: ${q.options[q.answer]}`);
    expect(body).toContain(`내가 고른 답: ${q.options[1]}`);
    expect(body).toContain(q.refs[0].source);
  });

  it("고른 답이 없으면 그 줄을 뺀다", () => {
    const body = new URL(reportUrl(q, null)).searchParams.get("body")!;
    expect(body).not.toContain("내가 고른 답");
  });

  it("가장 긴 문제도 주소가 너무 길지 않다", () => {
    const longest = Math.max(...QUESTIONS.map((x) => reportUrl(x, x.options[0]).length));
    expect(longest).toBeLessThan(6000);
  });
});
