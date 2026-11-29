/**
 * 모바일 줄바꿈 보정.
 * - '-던지', '-ㄹ수록', '-(으)ㄹ게' 같은 어미 표기에서 하이픈 뒤로 줄이 끊기지 않게 줄바꿈 없는 하이픈(U+2011)으로 바꾼다.
 * - '제35항 [붙임 2]'처럼 조항 번호 안에서 끊기지 않게 공백을 줄바꿈 없는 공백(U+00A0)으로 바꾼다.
 */
export function tidy(text: string): string {
  return text
    .replace(/-(?=[(가-힣ㄱ-ㅎㅏ-ㅣ])/g, "‑")
    .replace(/(제\d+항) (\[붙임 \d\])/g, "$1 $2")
    .replace(/\[붙임 (\d)\]/g, "[붙임 $1]");
}

export type SpacingPart = { kind: "text"; text: string } | { kind: "space" } | { kind: "join" };

/**
 * 띄어쓰기 보기들에서 글자는 같고 띄어쓰기 위치만 다를 때,
 * 보기마다 달라지는 경계에 띄기(space)·붙이기(join) 표시 조각을 만들어 돌려준다.
 * 글자 자체가 다른 보기("된다" / "안 된다" 등)면 null을 돌려준다.
 */
export function spacingDiff(option: string, allOptions: string[]): SpacingPart[] | null {
  if (allOptions.length < 2) return null;
  const parse = (s: string) => {
    const chars: string[] = [];
    const spaces = new Set<number>();
    for (const ch of s) {
      if (/\s/.test(ch)) {
        if (chars.length > 0) spaces.add(chars.length);
      } else {
        chars.push(ch);
      }
    }
    return { base: chars.join(""), chars, spaces };
  };
  const parsed = allOptions.map(parse);
  const base = parsed[0].base;
  if (!parsed.every((p) => p.base === base)) return null;

  const mine = parse(option);
  const diffBoundaries = new Set<number>();
  for (let i = 1; i < mine.chars.length; i++) {
    const has = parsed.some((p) => p.spaces.has(i));
    const lacks = parsed.some((p) => !p.spaces.has(i));
    if (has && lacks) diffBoundaries.add(i);
  }
  if (diffBoundaries.size === 0) return null;

  const parts: SpacingPart[] = [];
  let buf = "";
  const flush = () => {
    if (buf) {
      parts.push({ kind: "text", text: buf });
      buf = "";
    }
  };
  for (let i = 0; i < mine.chars.length; i++) {
    if (i > 0) {
      if (diffBoundaries.has(i)) {
        flush();
        parts.push({ kind: mine.spaces.has(i) ? "space" : "join" });
      } else if (mine.spaces.has(i)) {
        buf += " ";
      }
    }
    buf += mine.chars[i];
  }
  flush();
  return parts;
}
