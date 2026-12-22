"use client";

import { useMemo, useState, type CSSProperties } from "react";
import {
  CYBER_TIPS,
  LESSONS,
  QUIZ,
  answerQuestion,
  createQuizProgress,
  firstAttemptScore,
  type CyberTip,
  type Lesson,
  type QuizProgress,
} from "../../lib/data/lessons";
import styles from "./learn.module.css";

/**
 * Conscious Panel: searchable lessons, cyber-safety habits and an
 * interactive practice quiz with first-attempt scoring (EDU-01..04).
 * Learning scores never influence risk scores.
 */

function LessonIcon({ kind }: { kind: string }) {
  const common = {
    width: 20,
    height: 20,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
  switch (kind) {
    case "donation":
      return (
        <svg {...common}>
          <path d="M19.5 12.6 12 20l-7.5-7.4A5 5 0 1 1 12 6.2a5 5 0 1 1 7.5 6.4z" />
        </svg>
      );
    case "news":
      return (
        <svg {...common}>
          <path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-4 0V9" />
          <path d="M18 14h-8M15 18h-5M10 6h8v4h-8z" />
        </svg>
      );
    case "social":
      return (
        <svg {...common}>
          <path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 8.6 8.6 0 0 1-3.3-.7L3 21l1.8-5.1a8.4 8.4 0 1 1 16.2-4.4z" />
        </svg>
      );
    case "links":
      return (
        <svg {...common}>
          <path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7" />
          <path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" />
        </svg>
      );
    case "apps":
      return (
        <svg {...common}>
          <rect x="5" y="2" width="14" height="20" rx="3" />
          <path d="M12 18h.01" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      );
  }
}

function TipIcon({ icon }: { icon: CyberTip["icon"] }) {
  const common = {
    width: 18,
    height: 18,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.9,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
  switch (icon) {
    case "otp":
      return (
        <svg {...common}>
          <circle cx="8" cy="15" r="4" />
          <path d="m11 12 9-9M17 6l3 3M14 9l2 2" />
        </svg>
      );
    case "link":
      return (
        <svg {...common}>
          <path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7" />
          <path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" />
        </svg>
      );
    case "channel":
      return (
        <svg {...common}>
          <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.5 2.1L8 10a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.9.6 2.9.7a2 2 0 0 1 1.7 2z" />
        </svg>
      );
    case "lock":
      return (
        <svg {...common}>
          <rect x="3" y="11" width="18" height="11" rx="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
      );
    case "pause":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="10" />
          <path d="M10 9v6M14 9v6" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <path d="M4 22V4a2 2 0 0 1 2-2h9l5 5v15a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" />
          <path d="M8 13h6M8 17h4" />
        </svg>
      );
  }
}

function LessonCard({ lesson }: { lesson: Lesson }) {
  return (
    <article className={styles.lessonCard} id={lesson.slug} data-kind={lesson.kind}>
      <div className={styles.lessonTop}>
        <span className={styles.lessonIcon}>
          <LessonIcon kind={lesson.kind} />
        </span>
        <span className={styles.lessonKind}>{lesson.kind}</span>
      </div>
      <h3 className={styles.lessonTitle}>{lesson.title}</h3>
      <p className={styles.lessonText}>{lesson.example}</p>
      <div className={styles.lessonTags}>
        {lesson.tags.length > 0 ? (
          lesson.tags.map((tag) => (
            <span key={tag} className={styles.lessonTag}>
              {tag}
            </span>
          ))
        ) : (
          <span className={styles.lessonTag}>general</span>
        )}
        <span className={styles.lessonReviewed}>reviewed {lesson.reviewedAt}</span>
      </div>
      <details className={styles.lessonDetails}>
        <summary className={styles.lessonSummary}>Warning signs &amp; action</summary>
        <div className={styles.lessonBody}>
          <strong>Warning signs</strong>
          <ul>
            {lesson.warningSigns.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
          <strong>What to do:</strong> {lesson.action}
        </div>
      </details>
    </article>
  );
}

function Quiz() {
  const [progress, setProgress] = useState<QuizProgress>(createQuizProgress);
  const [index, setIndex] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);
  const [finished, setFinished] = useState(false);

  const score = firstAttemptScore(progress);
  const question = QUIZ[index];
  const answeredCount = Object.keys(progress.firstAttempt).length;

  const choose = (choiceIndex: number) => {
    if (chosen !== null) return;
    setChosen(choiceIndex);
    setProgress((prev) =>
      answerQuestion(prev, question.id, choiceIndex, question.correctIndex),
    );
  };

  const next = () => {
    if (index + 1 < QUIZ.length) {
      setIndex(index + 1);
      setChosen(null);
    } else {
      setFinished(true);
    }
  };

  const restart = () => {
    setProgress(createQuizProgress());
    setIndex(0);
    setChosen(null);
    setFinished(false);
  };

  if (finished) {
    return (
      <div className={styles.quizCard}>
        <div className={styles.quizDone}>
          <div
            className={styles.quizRing}
            style={{ "--ring-angle": `${(score / QUIZ.length) * 360}deg` } as CSSProperties}
            role="img"
            aria-label={`Final first-attempt score: ${score} out of ${QUIZ.length}`}
          >
            <span className={styles.quizRingValue}>
              {score}/{QUIZ.length}
            </span>
            <span className={styles.quizRingLabel}>first attempt</span>
          </div>
          <h3 style={{ margin: "0 0 8px" }}>
            {score === QUIZ.length
              ? "Perfect score — you are ready!"
              : score >= QUIZ.length - 1
                ? "Almost there — one to review."
                : "Good start — practice makes it stick."}
          </h3>
          <p className={styles.quizDoneText}>
            Retries never change the first-attempt total. Revisit the lessons
            above, then restart to practice again.
          </p>
          <button type="button" className={styles.quizNext} onClick={restart}>
            Restart practice
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.quizCard}>
      <div className={styles.quizTop}>
        <span className={styles.quizProgressLabel}>
          Scenario {index + 1} of {QUIZ.length} · answered {answeredCount}/{QUIZ.length}
        </span>
        <span className={styles.quizScore}>Score {score}/{QUIZ.length}</span>
      </div>
      <div className={styles.quizTrack} aria-hidden="true">
        <div
          className={styles.quizTrackFill}
          style={{ width: `${(answeredCount / QUIZ.length) * 100}%` }}
        />
      </div>

      <p className={styles.quizScenario}>{question.scenario}</p>

      {question.choices.map((choice, i) => {
        const isCorrect = chosen !== null && i === question.correctIndex;
        const isWrong = chosen === i && i !== question.correctIndex;
        return (
          <button
            key={choice}
            type="button"
            className={`${styles.choiceBtn} ${isCorrect ? styles.choiceCorrect : ""} ${isWrong ? styles.choiceWrong : ""}`}
            onClick={() => choose(i)}
            disabled={chosen !== null}
            aria-pressed={chosen === i}
          >
            <span className={styles.choiceLetter} aria-hidden="true">
              {String.fromCharCode(65 + i)}
            </span>
            {choice}
          </button>
        );
      })}

      {chosen !== null && (
        <>
          <div className={styles.explanation} role="status">
            <strong>{chosen === question.correctIndex ? "Correct. " : "Not quite. "}</strong>
            {question.explanation}
          </div>
          <button type="button" className={styles.quizNext} onClick={next}>
            {index + 1 < QUIZ.length ? "Next scenario" : "See my score"}
          </button>
        </>
      )}
    </div>
  );
}

export function LearnPanel() {
  const [query, setQuery] = useState("");

  const lessons = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return LESSONS;
    return LESSONS.filter(
      (l) =>
        l.title.toLowerCase().includes(q) ||
        l.example.toLowerCase().includes(q) ||
        l.kind.toLowerCase().includes(q) ||
        l.tags.some((t) => t.toLowerCase() === q),
    );
  }, [query]);

  return (
    <div className={styles.learnPage}>
      <section className={styles.hero} aria-label="Conscious Panel introduction">
        <div className={styles.heroInner}>
          <div className={styles.heroCopy}>
            <span className={styles.heroBadge}>
              <span className={styles.heroBadgeDot} aria-hidden="true" />
              AWARENESS &amp; PRACTICE
            </span>
            <h1 className={styles.heroTitle}>Conscious Panel</h1>
            <p className={styles.heroText}>
              Turn a warning into understanding. Short lessons for every check,
              cyber-safety habits that protect you anywhere, and practice
              scenarios with explanations. Learning never changes a risk score.
            </p>
            <dl className={styles.heroStats} aria-label="Contents">
              <div className={styles.heroStat}>
                <dt>Lessons</dt>
                <dd>{LESSONS.length}</dd>
              </div>
              <div className={styles.heroStat}>
                <dt>Safety habits</dt>
                <dd>{CYBER_TIPS.length}</dd>
              </div>
              <div className={styles.heroStat}>
                <dt>Scenarios</dt>
                <dd>{QUIZ.length}</dd>
              </div>
            </dl>
          </div>

          <div className={styles.heroArt} aria-hidden="true">
            <span className={styles.artRing} />
            <div className={styles.artCard}>
              <span className={styles.artCardTop}>
                <span className={styles.artCardIcon}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z" />
                    <path d="m9 12 2 2 4-4" />
                  </svg>
                </span>
                <span className={styles.artCardTitle}>Think before you trust</span>
              </span>
              <span className={styles.artLine} style={{ width: "86%" }} />
              <span className={styles.artLine} style={{ width: "62%" }} />
              <span className={styles.artChips}>
                <span className={styles.artChip}>S2 · code request</span>
                <span className={styles.artChip}>L2 · lookalike host</span>
              </span>
            </div>
            <span className={styles.artDot} />
            <span className={`${styles.artDot} ${styles.artDotSmall}`} />
          </div>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="lessons-title">
        <div className={styles.sectionHead}>
          <h2 id="lessons-title" className={styles.sectionTitle}>
            Lessons
          </h2>
          <p className={styles.sectionSub}>
            One lesson per check · reviewed content
          </p>
        </div>

        <div className={styles.searchWrap}>
          <span className={styles.searchIcon} aria-hidden="true">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <circle cx="11" cy="11" r="7" />
              <path d="m21 21-4.3-4.3" />
            </svg>
          </span>
          <label htmlFor="lesson-search" className="sr-only">
            Search lessons
          </label>
          <input
            id="lesson-search"
            className={styles.searchInput}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search lessons — try “link”, “code” or a signal like S2"
          />
        </div>

        {lessons.length === 0 ? (
          <p className={styles.noResults}>
            No lessons match “{query}”. Try a check name or a signal code such as
            N1, S2 or L3.
          </p>
        ) : (
          <div className={styles.lessonGrid}>
            {lessons.map((lesson) => (
              <LessonCard key={lesson.slug} lesson={lesson} />
            ))}
          </div>
        )}
      </section>

      <section className={styles.section} aria-labelledby="tips-title">
        <div className={styles.sectionHead}>
          <h2 id="tips-title" className={styles.sectionTitle}>
            Cyber safety habits
          </h2>
          <p className={styles.sectionSub}>
            Six habits that stop most scams, anywhere
          </p>
        </div>
        <div className={styles.tipsGrid}>
          {CYBER_TIPS.map((tip) => (
            <article key={tip.title} className={styles.tipCard}>
              <span className={styles.tipIcon}>
                <TipIcon icon={tip.icon} />
              </span>
              <div>
                <h3 className={styles.tipTitle}>{tip.title}</h3>
                <p className={styles.tipText}>{tip.text}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className={styles.section} aria-labelledby="quiz-title">
        <div className={styles.sectionHead}>
          <h2 id="quiz-title" className={styles.sectionTitle}>
            Practice scenarios
          </h2>
          <p className={styles.sectionSub}>
            Five scenarios · first-attempt score out of five
          </p>
        </div>
        <Quiz />
      </section>
    </div>
  );
}
