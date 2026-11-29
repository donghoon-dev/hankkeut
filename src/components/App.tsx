"use client";

import { useCallback, useEffect, useRef, useState } from "react";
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

type HistoryMarker = { hankkeut?: "quiz" | "result" } | null;

export function App() {
  const progress = useProgress();
  const [view, setView] = useState<View>({ name: "home" });
  const [confirmQuit, setConfirmQuit] = useState(false);
  const quizDirtyRef = useRef(false);
  const skipConfirmRef = useRef(false);

  const leaveToHome = useCallback(() => {
    setConfirmQuit(false);
    quizDirtyRef.current = false;
    const state = window.history.state as HistoryMarker;
    if (state?.hankkeut === "quiz" || state?.hankkeut === "result") {
      skipConfirmRef.current = true;
      window.history.back();
      return;
    }
    setView({ name: "home" });
  }, []);

  const requestQuit = useCallback(() => {
    if (quizDirtyRef.current) setConfirmQuit(true);
    else leaveToHome();
  }, [leaveToHome]);

  useEffect(() => {
    const onPopState = () => {
      if (skipConfirmRef.current) {
        skipConfirmRef.current = false;
        setConfirmQuit(false);
        quizDirtyRef.current = false;
        setView({ name: "home" });
        return;
      }
      if (view.name === "result") {
        setView({ name: "home" });
        return;
      }
      if (view.name === "quiz") {
        if (quizDirtyRef.current) {
          // 진행 중인 학습이 있으면 뒤로 가기를 막고 확인 배너를 띄운다.
          window.history.pushState({ hankkeut: "quiz" }, "");
          setConfirmQuit(true);
        } else {
          setView({ name: "home" });
        }
      }
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [view.name]);

  if (!progress) return <div className="min-h-dvh" />;

  const start = () => {
    const set = pickSet(QUESTIONS, progress, today()).map((q) => shuffleOptions(q));
    quizDirtyRef.current = false;
    setConfirmQuit(false);
    const state = window.history.state as HistoryMarker;
    if (state?.hankkeut === "result") {
      window.history.replaceState({ hankkeut: "quiz" }, "");
    } else if (state?.hankkeut !== "quiz") {
      window.history.pushState({ hankkeut: "quiz" }, "");
    }
    setView({ name: "quiz", set });
    window.scrollTo(0, 0);
  };

  const finish = (answers: Answer[]) => {
    const day = today();
    recordAnswers(answers, day);
    void syncNow();
    quizDirtyRef.current = false;
    setConfirmQuit(false);
    if (view.name === "quiz") {
      const state = window.history.state as HistoryMarker;
      if (state?.hankkeut === "quiz") {
        window.history.replaceState({ hankkeut: "result" }, "");
      }
      setView({ name: "result", set: view.set, answers, day });
    }
    window.scrollTo(0, 0);
  };

  switch (view.name) {
    case "home":
      return <Home progress={progress} onStart={start} />;
    case "quiz":
      return (
        <Quiz
          set={view.set}
          confirmQuit={confirmQuit}
          onMarkDirty={() => {
            quizDirtyRef.current = true;
          }}
          onFinish={finish}
          onRequestQuit={requestQuit}
          onCancelQuit={() => setConfirmQuit(false)}
          onConfirmQuit={leaveToHome}
        />
      );
    case "result":
      return (
        <Result
          progress={progress}
          set={view.set}
          answers={view.answers}
          day={view.day}
          onHome={leaveToHome}
          onAgain={start}
        />
      );
  }
}
