"use client";

import { useState } from "react";
import { QUESTIONS } from "@/data/questions";
import type { Question } from "@/data/types";
import { today } from "@/lib/date";
import type { Answer } from "@/lib/progress";
import { pickSet, shuffleOptions } from "@/lib/session";
import { recordAnswers, useProgress } from "@/lib/store";
import { syncNow } from "@/lib/sync";
import { Home } from "./Home";
import { Quiz } from "./Quiz";
import { Result } from "./Result";

type View =
  | { name: "home" }
  | { name: "quiz"; set: Question[] }
  | { name: "result"; set: Question[]; answers: Answer[]; day: string };

export function App() {
  const progress = useProgress();
  const [view, setView] = useState<View>({ name: "home" });

  if (!progress) return <div className="min-h-dvh" />;

  const start = () => {
    const set = pickSet(QUESTIONS, progress, today()).map((q) => shuffleOptions(q));
    setView({ name: "quiz", set });
    window.scrollTo(0, 0);
  };

  const finish = (answers: Answer[]) => {
    const day = today();
    recordAnswers(answers, day);
    void syncNow();
    if (view.name === "quiz") setView({ name: "result", set: view.set, answers, day });
    window.scrollTo(0, 0);
  };

  switch (view.name) {
    case "home":
      return <Home progress={progress} onStart={start} />;
    case "quiz":
      return <Quiz set={view.set} onFinish={finish} onQuit={() => setView({ name: "home" })} />;
    case "result":
      return (
        <Result
          progress={progress}
          set={view.set}
          answers={view.answers}
          day={view.day}
          onHome={() => setView({ name: "home" })}
          onAgain={start}
        />
      );
  }
}
