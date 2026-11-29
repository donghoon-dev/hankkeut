import spelling from "../../content/questions/spelling.json";
import spacing from "../../content/questions/spacing.json";
import vocab from "../../content/questions/vocab.json";
import { tidy } from "../lib/text";
import { resolveRef, type RawRef } from "./refs";
import type { Category, Question, WordNote } from "./types";

interface RawQuestion {
  id: string;
  prompt: string;
  options: string[];
  answer: number;
  explanation: string;
  example: string;
  words?: WordNote[];
  refs: RawRef[];
}

function load(category: Category, items: RawQuestion[]): Question[] {
  return items.map((q) => ({
    ...q,
    category,
    explanation: tidy(q.explanation),
    example: tidy(q.example),
    words: q.words?.map((w) => ({ ...w, meaning: tidy(w.meaning) })),
    refs: q.refs.map(resolveRef),
  }));
}

export const QUESTIONS: Question[] = [
  ...load("spelling", spelling as RawQuestion[]),
  ...load("spacing", spacing as RawQuestion[]),
  ...load("vocab", vocab as RawQuestion[]),
];

export const QUESTION_BY_ID = new Map(QUESTIONS.map((q) => [q.id, q]));
