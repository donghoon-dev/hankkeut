// 검수한 초안을 문제 은행에 합친다. 흐름은 docs/content/batch-workflow.md.
//
//   npm run content:merge -- spacing [vocab ...]
//
// 읽는 파일: content/drafts/<영역>.json (초안 배열), content/drafts/<영역>-review.json (검수 결과 배열)
// 검수 결과: { id, verdict: "ok" | "fix" | "drop", reason, patch? }
//   ok   → 그대로 추가
//   fix  → patch의 필드를 덮어쓴 뒤 추가 (patch에 id가 있으면 새 id로 바뀐다)
//   drop → 넣지 않음
// 검수 결과가 없는 초안은 넣지 않는다. 이미 있는 id는 넣지 않는다.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const CATEGORIES = new Set(["spelling", "spacing", "vocab"]);

type Q = Record<string, unknown> & { id: string };
type Review = { id: string; verdict: "ok" | "fix" | "drop"; reason?: string; patch?: Record<string, unknown> };

const read = <T,>(path: string): T => JSON.parse(readFileSync(path, "utf8"));

const cats = process.argv.slice(2);
if (cats.length === 0 || cats.some((c) => !CATEGORIES.has(c))) {
  console.error("사용법: npm run content:merge -- <spelling|spacing|vocab> ...");
  process.exit(1);
}

const summary: Record<string, unknown> = {};
for (const cat of cats) {
  const draftPath = join(ROOT, "content/drafts", `${cat}.json`);
  const reviewPath = join(ROOT, "content/drafts", `${cat}-review.json`);
  const bankPath = join(ROOT, "content/questions", `${cat}.json`);
  if (!existsSync(draftPath) || !existsSync(reviewPath)) {
    console.error(`${cat}: ${draftPath} 또는 ${reviewPath}가 없어요.`);
    process.exit(1);
  }

  const drafts = read<Q[]>(draftPath);
  const reviews = new Map(read<Review[]>(reviewPath).map((r) => [r.id, r]));
  const bank = read<Q[]>(bankPath);
  const existing = new Set(bank.map((q) => q.id));

  const added: string[] = [];
  const dropped: string[] = [];
  const unreviewed: string[] = [];
  const duplicate: string[] = [];
  for (const draft of drafts) {
    const r = reviews.get(draft.id);
    if (!r) {
      unreviewed.push(draft.id);
      continue;
    }
    if (r.verdict === "drop") {
      dropped.push(draft.id);
      continue;
    }
    const q = r.verdict === "fix" ? ({ ...draft, ...r.patch } as Q) : draft;
    if (existing.has(q.id)) {
      duplicate.push(q.id);
      continue;
    }
    existing.add(q.id);
    bank.push(q);
    added.push(q.id);
  }

  writeFileSync(bankPath, JSON.stringify(bank, null, 2) + "\n");
  summary[cat] = { added: added.length, dropped, unreviewed, duplicate };
}

console.log(JSON.stringify(summary, null, 1));
console.log("다음: npm run content:check, 검수 파일을 docs/reviews/content/<날짜>-<영역>.json로 옮기기");
