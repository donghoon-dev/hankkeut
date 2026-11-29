# 문제 여러 개 한꺼번에 추가하기

어떤 AI 도구로도, 사람이 직접 해도 되는 순서다. 2026-11-29에 이 순서로 120개 초안 중 119개를 넣었다. 검수 기록은 [docs/reviews/content/](../reviews/content/)에 있다.

```
① 주제 고르기 → ② 초안 쓰기 → ③ 원문 대조 검수 → ④ 합치기 → ⑤ 확인·커밋
```

**핵심은 쓰는 쪽과 검수하는 쪽을 나누는 것이다.** 초안을 쓴 대화(또는 사람)가 스스로 검수하면 자기 실수를 못 본다. 검수는 새 대화나 다른 사람이 맡고, 초안이 아니라 **국립국어원 원문**과 대조한다.

## ① 주제 고르기

- 이미 있는 문제와 겹치지 않게 `content/questions/<영역>.json`의 id와 해설을 훑는다.
- 흔한 실수 우선([style-guide.md](style-guide.md) "무엇을 넣는가"). 국립국어원 「온라인 가나다」에 자주 나오는 질문이 좋은 후보다.
- 한 번에 영역당 40개 안팎이 검수하기 알맞다.

## ② 초안 쓰기

`content/drafts/<영역>.json`에 문제 배열을 쓴다. 형식은 기존 문제와 같다(정답이 첫 번째, `answer: 0`). 이 폴더는 Git에 올라가지 않는다.

초안 작성 프롬프트(AI에게 맡길 때):

> `AGENTS.md`, `docs/content/style-guide.md`를 읽고, `content/questions/<영역>.json`의 기존 문제와 겹치지 않는 <영역> 문제 40개를 `content/drafts/<영역>.json`에 써 줘. 형식은 기존 파일과 같게, 정답은 첫 번째 보기, id 접두사는 <sp-/sc-/vo->. 출처는 「한글 맞춤법」·「표준어 규정」 조항이나 표준국어대사전 표제어만. 확신이 없는 조항 번호나 뜻풀이는 지어내지 말고 그 문제를 빼.

## ③ 원문 대조 검수

**새 대화**에서 맡긴다. 결과는 `content/drafts/<영역>-review.json`에 배열로 쓴다.

```json
[
  { "id": "sc-jinanju", "verdict": "ok", "reason": "표준국어대사전에 '지난주'(명사) 등재 확인" },
  { "id": "sc-geo", "verdict": "fix", "reason": "제46항 때문에 오답도 허용됨", "patch": { "options": ["내일 출발할 거야.", "내일 출발할거야."] } },
  { "id": "vo-bannajeol", "verdict": "drop", "reason": "오답 보기의 뜻도 사전에 있음" }
]
```

검수 프롬프트:

> `content/drafts/<영역>.json`의 문제를 하나씩 국립국어원 원문과 대조해 검수해 줘. 기억에 의존하지 말고 실제로 찾아봐.
> - 「한글 맞춤법」·「표준어 규정」 원문: `src/data/refs.ts`의 `SPELLING_RULES_URL`, `STANDARD_RULES_URL` (조항 원문과 해설)
> - 표준국어대사전 검색: `src/data/refs.ts`의 dict URL에 표제어를 넣는다 (등재 여부와 풀이)
> - 상세 화면이 안 열리면 우리말샘(https://opendict.korean.go.kr)의 표준국어대사전 항목으로 확인해.
>
> 확인할 것:
> 1. 조항 번호가 내용과 맞는가([붙임], 다만 포함).
> 2. **답이 정말 하나인가.** 오답 보기도 규범상 허용되거나(예: 제46항 단음절 붙여 쓰기, 제47항 보조 용언) 사전의 다른 뜻으로 맞으면 안 된다.
> 3. 해설·뜻풀이가 현재 사전 풀이와 맞는가.
> 4. "흔히 틀리는 방향"이 맞는가(오답이 실제로 자주 쓰는 형태인가).
> 5. 대조한 단어가 사전에 있는가(붙여 쓴 형태가 0건이면 한 단어가 아니다).
>
> 결과는 `content/drafts/<영역>-review.json`에 `{id, verdict: ok|fix|drop, reason, patch?}` 배열로. fix는 바꿀 필드만 patch에. 고쳐도 답이 둘이면 drop. 프로젝트의 다른 파일은 고치지 마. 끝나면 확인하지 못한 것을 따로 알려 줘.

2026-11-29 검수에서 실제로 걸린 것: 제46항 때문에 답이 둘이 되는 문제 4개, 옛 사전 풀이 8개, 다른 뜻으로 오답도 맞는 문제 2개, 조항 하위 항목 오류 1개.

## ④ 합치기

```bash
npm run content:merge -- spelling spacing vocab
```

ok는 그대로, fix는 patch를 덮어써서, drop과 검수 안 된 초안은 빼고 `content/questions/`에 붙인다. 이미 있는 id는 넣지 않는다.

그다음 검수 파일을 기록으로 옮긴다: `content/drafts/<영역>-review.json` → `docs/reviews/content/<날짜>-<영역>.json`.

## ⑤ 확인·커밋

```bash
npm run content:check
```

- 고친 문제 몇 개를 열어 patch가 제대로 들어갔는지 눈으로 본다.
- `npm test`, `npm run lint`, `npm run build`.
- `docs/journal.md`에 한 줄, `docs/status.md`의 문제 수 갱신. 커밋 한 번.
