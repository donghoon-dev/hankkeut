import { CATEGORY_LABEL, type Question } from "@/data/types";
import { REPO_URL } from "./brand";

/** 신고 이슈에 붙는 라벨. 처리할 때 `gh issue list --label report`로 모은다. */
export const REPORT_LABEL = "report";

/** 배포된 커밋. Vercel이 빌드 때 넣어 준다. 로컬에서는 비어 있다. */
const BUILD = process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA?.slice(0, 7);

/**
 * 문제 내용을 미리 채운 GitHub 이슈 작성 화면 주소.
 * 서버 없이 신고를 받는다. 본문 형식을 바꾸면 docs/content/pipeline.md의 신고 처리 절차도 고친다.
 */
export function reportUrl(q: Question, chosen: string | null): string {
  const body = [
    "## 어떤 문제인가요?",
    "- [ ] 정답이 틀렸어요",
    "- [ ] 다른 보기도 맞을 수 있어요",
    "- [ ] 해설이나 뜻풀이가 이상해요",
    "- [ ] 출처 링크가 맞지 않아요",
    "- [ ] 기타",
    "",
    "## 메모",
    "",
    "",
    "---",
    `- id: \`${q.id}\` (${CATEGORY_LABEL[q.category]})`,
    `- 문제: ${q.prompt}`,
    `- 보기: ${q.options.join(" / ")}`,
    `- 정답: ${q.options[q.answer]}`,
    chosen !== null ? `- 내가 고른 답: ${chosen}` : null,
    `- 근거: ${q.refs.map((r) => `${r.source} ${r.detail}`).join(", ")}`,
    BUILD ? `- 빌드: ${BUILD}` : null,
  ]
    .filter((line) => line !== null)
    .join("\n");

  const params = new URLSearchParams({
    title: `[신고] ${q.id}`,
    body,
    labels: REPORT_LABEL,
  });
  return `${REPO_URL}/issues/new?${params}`;
}
