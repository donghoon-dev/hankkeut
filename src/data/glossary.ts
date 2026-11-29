export interface GlossaryEntry {
  term: string;
  meaning: string;
  example: string;
}

/**
 * 해설에 등장하는 국어 문법 용어 풀이.
 * 비전공자도 바로 이해할 수 있게 전문 용어를 피하고 쉬운 말과 예시로 적는다.
 */
export const GLOSSARY: GlossaryEntry[] = [
  {
    term: "의존 명사",
    meaning: "혼자서는 쓰이지 못하고 앞에 꾸며 주는 말이 있어야 쓰이는 명사예요. 단어이므로 앞말과 띄어 써요.",
    example: "할 수 있다, 먹을 것, 아는 데",
  },
  {
    term: "보조 용언",
    meaning: "앞의 본뜻을 가진 말 뒤에 붙어 진행·완료·추측 같은 뜻을 덧붙이는 말이에요. 띄어 쓰는 게 원칙이에요.",
    example: "읽어 보다, 해 버리다, 올 듯하다",
  },
  {
    term: "단위 명사",
    meaning: "사물이나 횟수·길이를 세는 단위를 나타내는 명사예요. 앞말과 띄어 쓰는 게 원칙이에요.",
    example: "사과 한 개, 차 두 대, 세 번",
  },
  {
    term: "관형사형",
    meaning: "동사나 형용사가 뒤의 명사를 꾸미도록 모양이 바뀐 형태예요. 주로 '-ㄴ, -는, -ㄹ, -던'이 붙어요.",
    example: "먹을(밥), 아는(사람), 예쁜(꽃)",
  },
  {
    term: "체언",
    meaning: "문장에서 주로 주어·목적어 자리에 놓이며 모양이 변하지 않는 말(명사·대명사·수사)을 통틀어 일컬어요.",
    example: "사람, 너, 하나, 약속",
  },
  {
    term: "용언",
    meaning: "문장에서 동작이나 상태를 풀이하며 상황에 따라 끝모양이 변하는 말(동사·형용사)을 통틀어 일컬어요.",
    example: "먹다(먹고·먹어), 크다(크고·커)",
  },
  {
    term: "관형사",
    meaning: "모양이 변하지 않으면서 바로 뒤의 명사를 꾸며 주는 말이에요.",
    example: "새(옷), 헌(책), 웬(일), 어느(날)",
  },
  {
    term: "관형어",
    meaning: "문장 안에서 뒤의 명사(체언)를 꾸며 주는 역할을 하는 말이에요.",
    example: "아는(대로), 예쁜(꽃), 나의(집)",
  },
  {
    term: "부사",
    meaning: "주로 동사·형용사나 문장 전체를 꾸며 뜻이나 정도를 더 분명하게 해 주는 말이에요.",
    example: "안(가다), 왠지, 곰곰이, 이따가",
  },
  {
    term: "조사",
    meaning: "체언 뒤에 붙어 문장 속 역할이나 뜻을 더해 주는 말이에요. 앞말에 꼭 붙여 써요.",
    example: "나도, 너만큼, 약속대로, 너뿐",
  },
  {
    term: "어간",
    meaning: "동사·형용사가 여러 형태로 변할 때 바뀌지 않고 남는 앞부분이에요.",
    example: "'먹다·먹고·먹어'의 '먹-'",
  },
  {
    term: "어미",
    meaning: "동사·형용사의 어간 뒤에 붙어 시제·존대·연결 같은 문법 뜻을 나타내는 끝부분이에요. 붙여 써요.",
    example: "-(으)ㄹ게, -는지, -ㄹ수록, -건대",
  },
  {
    term: "명사형",
    meaning: "동사나 형용사에 '-(으)ㅁ, -기'가 붙어 명사처럼 쓰이게 된 형태예요.",
    example: "바라다 → 바람, 웃다 → 웃음",
  },
  {
    term: "접두사",
    meaning: "단어 맨 앞에 붙어 뜻을 더해 주는 말이에요. 뒤의 말과 붙여 한 단어가 돼요.",
    example: "맨손의 '맨-', 헛수고의 '헛-'",
  },
  {
    term: "사이시옷",
    meaning: "두 명사가 합쳐질 때 뒤 소리가 세지거나 [ㄴ] 소리가 덧나면 사이에 받쳐 적는 'ㅅ'이에요.",
    example: "나뭇잎, 햇살, 촛불, 귓병",
  },
  {
    term: "구개음화",
    meaning: "받침 'ㄷ, ㅌ'이 '이' 소리를 만나 [ㅈ, ㅊ]으로 바뀌어 소리 나는 현상이에요.",
    example: "같이 → [가치], 굳이 → [구지]",
  },
  {
    term: "예사소리",
    meaning: "힘을 빼고 평범하게 내는 자음 소리(ㄱ·ㄷ·ㅂ·ㅅ·ㅈ)예요.",
    example: "가, 다, 바, 사, 자",
  },
  {
    term: "된소리",
    meaning: "목에 힘을 주어 강하고 단단하게 내는 자음 소리(ㄲ·ㄸ·ㅃ·ㅆ·ㅉ)예요.",
    example: "까, 따, 빠, 싸, 짜",
  },
  {
    term: "거센소리",
    meaning: "숨을 강하게 내쉬며 내는 자음 소리(ㅋ·ㅌ·ㅍ·ㅊ)예요.",
    example: "카, 타, 파, 차",
  },
  {
    term: "피동사",
    meaning: "남의 힘이나 자연스러운 작용에 의해 어떤 동작을 당하거나 이루어짐을 나타내는 동사예요.",
    example: "안개가 걷히다, 문이 열리다",
  },
  {
    term: "활용",
    meaning: "동사나 형용사가 문장에 맞게 끝모양(어미)을 여러 가지로 바꾸어 쓰이는 일이에요.",
    example: "치르다 → 치르고, 치러, 치렀다",
  },
  {
    term: "음절",
    meaning: "한 번에 소리 내는 글자 한 덩어리예요. 한글에서는 보통 한 글자가 한 음절이에요.",
    example: "'몇 개'는 각각 한 음절씩",
  },
  {
    term: "준말",
    meaning: "원래 말이 발음이나 표기에서 짧게 줄어든 말이에요.",
    example: "'아니'의 준말 '안', '어떠하게'의 준말 '어떡해'",
  },
  {
    term: "어원",
    meaning: "어떤 단어가 처음에 어디서 생겨나 어떤 뜻으로 쓰이기 시작했는지에 대한 뿌리예요.",
    example: "'되뇌다'에서 '되-'는 '다시'라는 뜻",
  },
];

const BY_TERM = new Map(GLOSSARY.map((g) => [g.term, g]));
const ESCAPE = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// 긴 용어('관형사형', '의존 명사' 등)가 짧은 용어보다 먼저 잡히게 길이 내림차순으로 정렬한다.
const TERM_PATTERN = [...GLOSSARY]
  .sort((a, b) => b.term.length - a.term.length)
  .map((g) => ESCAPE(g.term))
  .join("|");
const MATCHER = new RegExp(`'[^']*'|(${TERM_PATTERN})`, "g");

export type GlossaryPart =
  | { kind: "text"; text: string }
  | { kind: "term"; entry: GlossaryEntry };

/**
 * 해설 문장에서 문법 용어를 찾아 조각으로 나눈다.
 * 작은따옴표('...') 안의 예시 단어는 건드리지 않는다.
 */
export function splitGlossary(text: string): GlossaryPart[] {
  const parts: GlossaryPart[] = [];
  let cursor = 0;

  for (const m of text.matchAll(MATCHER)) {
    const term = m[1];
    if (!term) continue; // 작은따옴표 안의 문자열은 건너뛴다.
    const entry = BY_TERM.get(term);
    if (!entry) continue;
    const index = m.index ?? 0;
    if (index > cursor) parts.push({ kind: "text", text: text.slice(cursor, index) });
    parts.push({ kind: "term", entry });
    cursor = index + term.length;
  }

  if (cursor < text.length) parts.push({ kind: "text", text: text.slice(cursor) });
  return parts.length > 0 ? parts : [{ kind: "text", text }];
}
