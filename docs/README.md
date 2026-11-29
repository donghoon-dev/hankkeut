# 문서 안내

이 저장소는 코드만큼 문서를 중요하게 다룬다. 기획, 결정, 콘텐츠 규칙이 바뀌면 같은 커밋에서 문서도 고친다.

## 목록

| 문서 | 내용 |
|---|---|
| [product/concept.md](product/concept.md) | 무엇을, 누구에게, 왜. 차별점과 하지 않을 것 |
| [product/naming.md](product/naming.md) | 이름 후보와 추천 |
| [product/learning-design.md](product/learning-design.md) | 학습 1회 구성, 복습 방식, 동기부여(잔디·연속 학습) |
| [product/design.md](product/design.md) | 디자인 원칙, 색과 글꼴, 마찰 줄이기 체크리스트 |
| [content/style-guide.md](content/style-guide.md) | 문제 작성 규칙. 출처, 뜻, 예문 기준 |
| [status.md](status.md) | **지금 상태, 사람이 할 일, 다음 작업.** 새로 이어받으면 여기부터 |
| [content/batch-workflow.md](content/batch-workflow.md) | 문제 여러 개 추가: 초안 → 원문 대조 검수 → 합치기 |
| [content/pipeline.md](content/pipeline.md) | 콘텐츠를 계속 늘리고 고치는 파이프라인 설계 |
| [adr/](adr/README.md) | 의사결정 기록(Architecture Decision Record, ADR). 개발·비즈니스 결정 모두 |
| [reviews/](reviews/2026-11-29-first-review.md) | 외부 시선 리뷰 결과와 우선순위 |
| [journal.md](journal.md) | 날짜별 진행 기록 |

## 결정 필요 (열려 있는 질문)

결정하면 ADR로 옮기고 여기서 지운다.

1. ~~이름~~: 화면 이름은 **`한 끗`**(표준국어대사전 띄어쓰기 기준), 저장소 이름은 `hankkeut`로 확정. ([naming.md](product/naming.md))
2. ~~로그인·기기 간 동기화~~: 선택형 로그인으로 결정. [ADR 0008](adr/0008-optional-login-supabase.md)
3. ~~익명 사용 신호 수집~~: 로그인 기록·단어장만 `SECURITY DEFINER`로 주기 집계해 공개 통계(`question_stats`) 생성으로 결정. [ADR 0011](adr/0011-bookmarks-sync-and-question-stats.md)
4. **LLM 초안 생성 도입 여부와 비용 상한**: [pipeline.md](content/pipeline.md) 1단계
5. **콘텐츠 감수 주체**: 본인 검수로 충분한가, 국어 전공자 감수를 받을 것인가. [concept.md](product/concept.md) 위험 요소
