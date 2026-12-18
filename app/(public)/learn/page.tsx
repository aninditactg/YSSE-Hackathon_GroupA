"use client";

import { useMemo, useState } from "react";
import {
  LESSONS,
  QUIZ,
  answerQuestion,
  createQuizProgress,
  firstAttemptScore,
  type QuizProgress,
} from "../../../lib/data/lessons";

export default function LearnPage() {
  const [query, setQuery] = useState("");
  const [progress, setProgress] = useState<QuizProgress>(createQuizProgress);
  const [answers, setAnswers] = useState<Record<string, number>>({});

  const lessons = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return LESSONS;
    return LESSONS.filter(
      (l) =>
        l.title.toLowerCase().includes(q) ||
        l.example.toLowerCase().includes(q) ||
        l.tags.some((t) => t.toLowerCase() === q),
    );
  }, [query]);

  const score = firstAttemptScore(progress);

  const choose = (questionId: string, correctIndex: number, choiceIndex: number) => {
    setAnswers((prev) => ({ ...prev, [questionId]: choiceIndex }));
    setProgress((prev) => answerQuestion(prev, questionId, choiceIndex, correctIndex));
  };

  const restart = () => {
    setProgress(createQuizProgress());
    setAnswers({});
  };

  return (
    <main className="container">
      <h1>Conscious Panel</h1>
      <p className="lede">
        Turn a specific warning into practice. Learning scores never influence
        risk scores, and guest progress is kept only in memory for this visit.
      </p>

      <h2>Lessons</h2>
      <div className="field">
        <label htmlFor="lesson-search">Search lessons</label>
        <input
          id="lesson-search"
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Try “link”, “code” or a signal like S2"
        />
      </div>
      {lessons.length === 0 && <p className="meta">No lessons match that search.</p>}
      {lessons.map((lesson) => (
        <article key={lesson.slug} id={lesson.slug} className="card">
          <h3 style={{ marginTop: 0 }}>{lesson.title}</h3>
          <p>
            <strong>Example:</strong> {lesson.example}
          </p>
          <p>
            <strong>Warning signs:</strong>
          </p>
          <ul>
            {lesson.warningSigns.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
          <p>
            <strong>Action:</strong> {lesson.action}
          </p>
          <p className="meta">Reviewed {lesson.reviewedAt}</p>
        </article>
      ))}

      <h2>Practice scenarios</h2>
      <p>
        First-attempt score: <strong>{score} / {QUIZ.length}</strong> (retries do
        not change your first-attempt total).{" "}
        <button type="button" className="btn-secondary" onClick={restart}>
          Restart practice
        </button>
      </p>
      {QUIZ.map((q) => {
        const chosen = answers[q.id];
        const answered = chosen !== undefined;
        return (
          <article key={q.id} className="card">
            <h3 style={{ marginTop: 0 }}>{q.scenario}</h3>
            {q.choices.map((choice, idx) => {
              const state =
                answered && idx === q.correctIndex
                  ? "correct"
                  : answered && idx === chosen
                    ? "wrong"
                    : "";
              return (
                <button
                  key={choice}
                  type="button"
                  className={`choice-btn ${state}`}
                  onClick={() => choose(q.id, q.correctIndex, idx)}
                  aria-pressed={chosen === idx}
                >
                  {choice}
                </button>
              );
            })}
            {answered && (
              <p className="explanation" role="status">
                {chosen === q.correctIndex ? "Correct. " : "Not quite. "}
                {q.explanation} You can try the choices again — your first-attempt
                score stays {score}/{QUIZ.length} until you restart.
              </p>
            )}
          </article>
        );
      })}
    </main>
  );
}
