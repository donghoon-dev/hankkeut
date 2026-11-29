// 콘텐츠 JSON 검증. `npm run content:check` 로 실행하고, 빌드 전에도 자동으로 돈다.
// 규칙은 docs/content/style-guide.md 와 같다. 규칙을 바꾸면 둘 다 고친다.
import { readFileSync } from "node:fs";
import { join } from "node:path";

const DIR = join(import.meta.dirname, "..", "content", "questions");
const FILES = { spelling: "sp-", spacing: "sc-", vocab: "vo-" } as const;
const REF_KINDS = new Set(["rule", "standard", "dict"]);

type Raw = Record<string, unknown>;
const errors: string[] = [];
const ids = new Set<string>();
let total = 0;

const isStr = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0;

for (const [category, prefix] of Object.entries(FILES)) {
  const file = `${category}.json`;
  let items: Raw[];
  try {
    items = JSON.parse(readFileSync(join(DIR, file), "utf8"));
  } catch (e) {
    errors.push(`${file}: JSON을 읽을 수 없음 (${(e as Error).message})`);
    continue;
  }

  for (const q of items) {
    total++;
    const where = `${file} > ${String(q.id ?? "(id 없음)")}`;
    const fail = (msg: string) => errors.push(`${where}: ${msg}`);

    if (!isStr(q.id)) fail("id가 없음");
    else {
      if (!q.id.startsWith(prefix)) fail(`id는 '${prefix}'로 시작해야 함`);
      if (ids.has(q.id)) fail("id 중복");
      ids.add(q.id);
    }
    for (const key of ["prompt", "explanation", "example"]) {
      if (!isStr(q[key])) fail(`${key}가 비어 있음`);
    }

    const options = q.options;
    if (!Array.isArray(options) || options.length < 2 || options.length > 4) {
      fail("options는 2~4개");
    } else {
      if (!options.every(isStr)) fail("빈 보기가 있음");
      if (new Set(options).size !== options.length) fail("보기 중복");
      if (q.answer !== 0) fail("정답을 첫 번째 보기에 두고 answer는 0이어야 함");
      if (isStr(q.prompt)) {
        const blanks = q.prompt.split("___").length - 1;
        if (blanks >= 2) {
          for (const opt of options) {
            if (isStr(opt) && opt.split(" / ").length !== blanks) {
              fail(`빈칸이 ${blanks}개인데 보기 '${opt}'가 ' / '로 ${blanks}칸 나눠지지 않음`);
            }
          }
        }
      }
    }

    if (isStr(q.example)) {
      const lines = q.example.split(" / ");
      if (new Set(lines).size !== lines.length) fail("예문(example)에 중복 줄이 있음");
    }

    const refs = q.refs;
    if (!Array.isArray(refs) || refs.length === 0) fail("출처(refs)가 최소 1개 필요");
    else {
      const refKeys = new Set<string>();
      for (const r of refs as Raw[]) {
        if (!REF_KINDS.has(String(r.kind))) fail(`알 수 없는 출처 종류: ${String(r.kind)}`);
        if (r.kind === "dict" ? !isStr(r.word) : !isStr(r.detail)) fail("출처 내용이 비어 있음");
        if (r.kind === "dict" && /^-/.test(String(r.query ?? r.word))) {
          fail("사전 검색어가 하이픈으로 시작하면 결과가 0건. query에 하이픈 없는 검색어를 적을 것");
        }
        const key = `${String(r.kind)}:${String(r.kind === "dict" ? r.word : r.detail)}`;
        if (refKeys.has(key)) fail(`출처 중복: ${key}`);
        refKeys.add(key);
      }
    }

    if (category === "vocab") {
      const words = q.words;
      if (!Array.isArray(words) || words.length === 0) fail("어휘 문제는 words(뜻)가 필요");
      else if (!(words as Raw[]).every((w) => isStr(w.word) && isStr(w.meaning))) {
        fail("words의 word/meaning이 비어 있음");
      }
    }
  }
}

if (errors.length) {
  console.error(`콘텐츠 검증 실패 (${errors.length}건)\n` + errors.map((e) => `  - ${e}`).join("\n"));
  process.exit(1);
}
console.log(`콘텐츠 검증 통과: ${total}문제`);
