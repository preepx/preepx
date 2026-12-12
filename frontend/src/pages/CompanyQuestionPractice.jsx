import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft, CheckCircle2, Lightbulb, BookOpen, Code2, ListChecks,
  ChevronRight, ChevronLeft, Eye, EyeOff, AlertCircle, Sparkles,
  Send, Loader2
} from "lucide-react";
import { getCompanyBySlug } from "@/data/companyPrep/companies";
import {
  isQuestionSolved,
  markQuestionSolved,
  markQuestionsSolvedBatch,
} from "@/data/companyPrep/progress";
import { submitMcqExam } from "@/services/mcqAPI";
import ObjectiveExamResult from "@/pages/Interview/ObjectiveExamResult";
import qapi from "@/utils/qapi";
import "@/styles/CompanyQuestionPractice.css";

const NOTES_STORAGE_KEY = "preepx_company_notes";
const MCQ_EXAM_STORAGE_PREFIX = "preepx_company_mcq_answers_";
const MCQ_VISITED_STORAGE_PREFIX = "preepx_company_mcq_visited_";

function readNote(slug, questionId) {
  try {
    const map = JSON.parse(localStorage.getItem(NOTES_STORAGE_KEY) || "{}");
    return map[`${slug}:${questionId}`] || "";
  } catch {
    return "";
  }
}

function saveNote(slug, questionId, text) {
  try {
    const map = JSON.parse(localStorage.getItem(NOTES_STORAGE_KEY) || "{}");
    map[`${slug}:${questionId}`] = text;
    localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota failures
  }
}

function readMcqAnswers(slug) {
  try {
    return JSON.parse(sessionStorage.getItem(`${MCQ_EXAM_STORAGE_PREFIX}${slug}`) || "{}");
  } catch {
    return {};
  }
}

function writeMcqAnswers(slug, map) {
  try {
    sessionStorage.setItem(`${MCQ_EXAM_STORAGE_PREFIX}${slug}`, JSON.stringify(map));
  } catch {
    // ignore storage quota failures
  }
}

function clearMcqAnswers(slug) {
  try {
    sessionStorage.removeItem(`${MCQ_EXAM_STORAGE_PREFIX}${slug}`);
  } catch {
    // ignore
  }
}

function readVisitedMcqs(slug) {
  try {
    const arr = JSON.parse(sessionStorage.getItem(`${MCQ_VISITED_STORAGE_PREFIX}${slug}`) || "[]");
    return Array.isArray(arr) ? arr.map(String) : [];
  } catch {
    return [];
  }
}

function writeVisitedMcqs(slug, list) {
  try {
    sessionStorage.setItem(`${MCQ_VISITED_STORAGE_PREFIX}${slug}`, JSON.stringify(list));
  } catch {
    // ignore
  }
}

function clearVisitedMcqs(slug) {
  try {
    sessionStorage.removeItem(`${MCQ_VISITED_STORAGE_PREFIX}${slug}`);
  } catch {
    // ignore
  }
}

export default function CompanyQuestionPractice() {
  const { slug, questionId } = useParams();
  const navigate = useNavigate();
  const company = getCompanyBySlug(slug);

  const [questionsData, setQuestionsData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [solved, setSolved] = useState(() => isQuestionSolved(slug, questionId));
  const [mcqAnswers, setMcqAnswers] = useState(() => readMcqAnswers(slug));
  const [visitedMcqs, setVisitedMcqs] = useState(() => readVisitedMcqs(slug));
  const [submittingExam, setSubmittingExam] = useState(false);
  const [examResult, setExamResult] = useState(null);

  const [showAnswer, setShowAnswer] = useState(false);
  const [notes, setNotes] = useState(() => readNote(slug, questionId));
  const [lang, setLang] = useState("javascript");
  const [code, setCode] = useState("");

  useEffect(() => {
    setMcqAnswers(readMcqAnswers(slug));
    setVisitedMcqs(readVisitedMcqs(slug));
  }, [slug]);

  useEffect(() => {
    setLoading(true);
    setError("");
    qapi
      .get(`/company-prep?company=${encodeURIComponent(slug)}`)
      .then((res) => {
        const list = Array.isArray(res.data) ? res.data : [];
        setQuestionsData(list);
      })
      .catch((err) => {
        setError(err.response?.data?.message || "Could not load question from Qbackend.");
        setQuestionsData([]);
      })
      .finally(() => setLoading(false));
  }, [slug]);

  const question = useMemo(
    () =>
      questionsData.find(
        (item) => String(item.id || item._id) === String(questionId)
      ) || null,
    [questionsData, questionId]
  );

  const mcqQuestions = useMemo(
    () => (Array.isArray(questionsData) ? questionsData.filter((q) => q.type === "mcq") : []),
    [questionsData]
  );

  const theoryQuestions = useMemo(
    () => (Array.isArray(questionsData) ? questionsData.filter((q) => q.type === "theory") : []),
    [questionsData]
  );

  const { prev, next, currentIndex, totalCount } = useMemo(() => {
    const activePool =
      question?.type === "mcq"
        ? mcqQuestions
        : question?.type === "theory"
          ? theoryQuestions
          : questionsData;
    const idx = activePool.findIndex((q) => String(q.id || q._id) === String(questionId));
    return {
      prev: idx > 0 ? activePool[idx - 1] : null,
      next: idx >= 0 && idx < activePool.length - 1 ? activePool[idx + 1] : null,
      currentIndex: idx >= 0 ? idx + 1 : 0,
      totalCount: activePool.length,
    };
  }, [question, mcqQuestions, theoryQuestions, questionsData, questionId]);

  useEffect(() => {
    setSolved(isQuestionSolved(slug, questionId));
    setShowAnswer(false);
    setNotes(readNote(slug, questionId));
    setCode(question?.starterCode?.[lang] || question?.starterCode?.javascript || "");
  }, [slug, questionId, question, lang]);

  const handleMarkSolved = () => {
    markQuestionSolved(slug, questionId);
    setSolved(true);
  };

  const handleNotesChange = (e) => {
    const val = e.target.value;
    setNotes(val);
    saveNote(slug, questionId, val);
  };

  const navigateToQuestion = (target) => {
    if (!target) return;
    if (question?.type === "mcq") {
      const currentKey = String(question.id || question._id || questionId);
      setVisitedMcqs((prevList) => {
        if (prevList.includes(currentKey)) return prevList;
        const nextList = [...prevList, currentKey];
        writeVisitedMcqs(slug, nextList);
        return nextList;
      });
    }
    const targetId = target.id || target._id;
    if (target.type === "coding") {
      navigate(`/coding-exam/${targetId}?source=company&company=${slug}`);
    } else {
      navigate(`/company-prep/${slug}/${targetId}`);
    }
  };

  const handleSelectMcqOption = (optIdx) => {
    const qKey = String(question?.id || question?._id || questionId);
    setMcqAnswers((prevMap) => {
      const updated = { ...prevMap, [qKey]: optIdx };
      writeMcqAnswers(slug, updated);
      return updated;
    });
  };

  const visitedSet = useMemo(() => new Set(visitedMcqs.map(String)), [visitedMcqs]);

  const { answeredMcqCount, skippedMcqCount, notAttemptedMcqCount } = useMemo(() => {
    let done = 0;
    let skipped = 0;
    let notAttempted = 0;
    for (const q of mcqQuestions) {
      const key = String(q.id || q._id);
      if (mcqAnswers[key] !== undefined && mcqAnswers[key] !== null) {
        done += 1;
      } else if (visitedSet.has(key)) {
        skipped += 1;
      } else {
        notAttempted += 1;
      }
    }
    return { answeredMcqCount: done, skippedMcqCount: skipped, notAttemptedMcqCount: notAttempted };
  }, [mcqQuestions, mcqAnswers, visitedSet]);

  const handleSubmitMcqExam = async () => {
    if (mcqQuestions.length === 0 || submittingExam) return;

    setSubmittingExam(true);
    const questionsAndAnswers = [];
    const correctQuestionIds = [];
    let localCorrectCount = 0;

    for (const q of mcqQuestions) {
      const qKey = String(q.id || q._id);
      const pickedIdx = mcqAnswers[qKey];
      const opts = Array.isArray(q.options) ? q.options : [];
      const userAnswer = pickedIdx != null && opts[pickedIdx] != null ? String(opts[pickedIdx]) : "";

      let correctAnswer = "";
      if (typeof q.answer === "number" && opts[q.answer] != null) {
        correctAnswer = String(opts[q.answer]);
      } else if (q.answer != null) {
        correctAnswer = String(q.answer);
      }

      if (userAnswer && userAnswer.trim().toLowerCase() === correctAnswer.trim().toLowerCase()) {
        localCorrectCount += 1;
        correctQuestionIds.push(qKey);
      }

      questionsAndAnswers.push({
        question: q.title,
        options: opts,
        userAnswer,
        correctAnswer,
        explanation: q.explanation || "No explanation provided for this question.",
      });
    }

    if (correctQuestionIds.length > 0) {
      markQuestionsSolvedBatch(slug, correctQuestionIds);
    }

    try {
      const saved = await submitMcqExam({
        topic: `${company?.name || slug} Company MCQ`,
        questionsAndAnswers,
      });

      clearMcqAnswers(slug);
      clearVisitedMcqs(slug);
      setExamResult({
        results: saved.result || {
          _id: saved.resultId,
          score: saved.score ?? localCorrectCount,
          totalQuestions: saved.totalQuestions ?? mcqQuestions.length,
          questionsAndAnswers: saved.questionsAndAnswers || questionsAndAnswers,
        },
        pointsEarned: saved.pointsEarned || 0,
      });
    } catch {
      // Fallback gracefully if guest or offline so user still gets full review
      clearMcqAnswers(slug);
      clearVisitedMcqs(slug);
      setExamResult({
        results: {
          score: localCorrectCount,
          totalQuestions: mcqQuestions.length,
          questionsAndAnswers,
        },
        pointsEarned: 0,
      });
    } finally {
      setSubmittingExam(false);
    }
  };

  const handleTryAgain = () => {
    clearMcqAnswers(slug);
    clearVisitedMcqs(slug);
    setMcqAnswers({});
    setVisitedMcqs([]);
    setExamResult(null);
    if (mcqQuestions[0]) {
      const firstId = mcqQuestions[0].id || mcqQuestions[0]._id;
      navigate(`/company-prep/${slug}/${firstId}`);
    }
  };

  if (loading) {
    return (
      <div className="cqp-page">
        <div className="cqp-container">
          <div className="cqp-state-card" style={{ padding: "48px 24px" }}>
            <Loader2 size={28} className="animate-spin" color="#4f46e5" />
            <h3>Loading {company?.name || "Company"} Questions...</h3>
            <p>Preparing your practice session.</p>
          </div>
        </div>
      </div>
    );
  }

  if (examResult && company) {
    return (
      <ObjectiveExamResult
        topic={company.name}
        subtitle="Company MCQ Exam"
        logoUrl={company.logo}
        backTo={`/company-prep/${slug}`}
        backLabel={company.name}
        results={examResult.results}
        pointsEarned={examResult.pointsEarned}
        warnings={0}
        practiceAgainLabel="Try Again"
        onPracticeAgain={handleTryAgain}
      />
    );
  }

  if (!company || !question) {
    return (
      <div className="cqp-page">
        <div className="cqp-container">
          <div className="cqp-nav">
            <button
              type="button"
              className="cqp-back-btn"
              onClick={() => navigate(`/company-prep/${slug}`)}
            >
              <ArrowLeft size={16} /> Back to {company?.name || "Bank"}
            </button>
          </div>
          <div className="cqp-state-card">
            <AlertCircle size={30} color="#4f46e5" />
            <h3>{error ? "Connection Error" : "Question not found"}</h3>
            <p>{error || "This question is not available in the selected company bank."}</p>
            <button
              type="button"
              className="cqp-btn-primary"
              onClick={() => navigate(`/company-prep/${slug}`)}
            >
              Return to {company?.name || "Company"} Questions
            </button>
          </div>
        </div>
      </div>
    );
  }

  const diffClass = String(question.difficulty || "Medium").toLowerCase();
  const currentMcqKey = String(question.id || question._id);
  const currentPickedIdx = mcqAnswers[currentMcqKey];
  const isMcq = question.type === "mcq";
  const isLastMcq = isMcq && currentIndex === totalCount && totalCount > 0;
  const progressPct = totalCount > 0 ? Math.round((currentIndex / totalCount) * 100) : 0;

  return (
    <div className="cqp-page">
      <div className="cqp-container">
        {/* ── TOP NAVIGATION ── */}
        <nav className="cqp-nav">
          <button
            type="button"
            className="cqp-back-btn"
            onClick={() => navigate(`/company-prep/${slug}`)}
          >
            <ArrowLeft size={16} /> Back to {company.name}
          </button>

          <div className="cqp-nav-right">
            {isMcq ? (
              <>
                <span className="cqp-counter-pill">
                  MCQ {currentIndex} / {totalCount}
                </span>
                <span className="cqp-answered-pill">
                  {answeredMcqCount} / {totalCount} Answered
                </span>
                <button
                  type="button"
                  className="cqp-btn-secondary cqp-submit-top-btn"
                  disabled={submittingExam || answeredMcqCount === 0}
                  onClick={handleSubmitMcqExam}
                >
                  {submittingExam ? (
                    <>
                      <Loader2 size={14} className="animate-spin" /> Submitting...
                    </>
                  ) : (
                    <>
                      <Send size={14} /> Submit Exam
                    </>
                  )}
                </button>
              </>
            ) : (
              <>
                {currentIndex > 0 && (
                  <span className="cqp-counter-pill">
                    {currentIndex} / {totalCount}
                  </span>
                )}
                <button
                  type="button"
                  className="cqp-nav-btn"
                  disabled={!prev}
                  onClick={() => navigateToQuestion(prev)}
                >
                  <ChevronLeft size={15} /> Prev
                </button>
                <button
                  type="button"
                  className="cqp-nav-btn"
                  disabled={!next}
                  onClick={() => navigateToQuestion(next)}
                >
                  Next <ChevronRight size={15} />
                </button>
              </>
            )}
          </div>
        </nav>

        {/* ── HEADER CARD ── */}
        <header className="cqp-header-card">
          <div className="cqp-logo-box">
            <img src={company.logo} alt={company.name} />
          </div>

          <div className="cqp-header-content">
            <div className="cqp-badges">
              <span className="cqp-type-badge">
                {question.type === "coding" ? (
                  <Code2 size={13} />
                ) : isMcq ? (
                  <ListChecks size={13} />
                ) : (
                  <BookOpen size={13} />
                )}
                {isMcq
                  ? "Company MCQ Exam"
                  : question.type === "theory"
                    ? "Theory Question"
                    : "Coding Problem"}
              </span>
              <span className={`cqp-diff-badge ${diffClass}`}>
                {question.difficulty || "Medium"}
              </span>
              {question.topic && (
                <span className="cqp-topic-badge">{question.topic}</span>
              )}
              {!isMcq && solved && (
                <span className="cqp-solved-badge">
                  <CheckCircle2 size={13} /> Solved
                </span>
              )}
            </div>

            <h1 className="cqp-title">{question.title}</h1>
            <p className="cqp-subtitle">
              {company.name} Interview Prep{question.topic ? ` · ${question.topic}` : ""}
            </p>
          </div>
        </header>

        {/* ── MCQ EXAM MODE (NO NOTES, NO INSTANT CHECK, PREV & NEXT AT BOTTOM + 1..50 QUESTION PALETTE) ── */}
        {isMcq ? (
          <div className="cqp-workspace">
            <section className="cqp-card cqp-mcq-exam-card">
              <div className="cqp-exam-progress-bar">
                <div className="cqp-exam-progress-fill" style={{ width: `${progressPct}%` }} />
              </div>

              <div className="cqp-mcq-exam-head">
                <span className="cqp-section-label">
                  <ListChecks size={14} /> Question {currentIndex} of {totalCount}
                </span>
                <span className="cqp-exam-hint">
                  Score &amp; answers will be shown after submitting the exam.
                </span>
              </div>

              <p className="cqp-question-text">{question.title}</p>

              <div className="cqp-options">
                {(question.options || []).map((opt, i) => {
                  const isPicked = currentPickedIdx === i;
                  return (
                    <button
                      key={i}
                      type="button"
                      className={`cqp-option ${isPicked ? "picked" : ""}`}
                      onClick={() => handleSelectMcqOption(i)}
                    >
                      <span className="cqp-option-letter">
                        {String.fromCharCode(65 + i)}
                      </span>
                      <span className="cqp-option-text">{opt}</span>
                    </button>
                  );
                })}
              </div>

              <div className="cqp-mcq-footer-nav">
                <button
                  type="button"
                  className="cqp-btn-secondary"
                  disabled={!prev}
                  onClick={() => navigateToQuestion(prev)}
                >
                  <ChevronLeft size={16} /> Prev
                </button>

                <div className="cqp-mcq-footer-right">
                  {!isLastMcq && (
                    <button
                      type="button"
                      className="cqp-btn-primary"
                      disabled={!next}
                      onClick={() => navigateToQuestion(next)}
                    >
                      Next <ChevronRight size={16} />
                    </button>
                  )}

                  <button
                    type="button"
                    className={isLastMcq ? "cqp-btn-primary" : "cqp-btn-secondary"}
                    disabled={submittingExam || (!isLastMcq && answeredMcqCount === 0)}
                    onClick={handleSubmitMcqExam}
                  >
                    {submittingExam ? (
                      <>
                        <Loader2 size={15} className="animate-spin" /> Submitting Exam...
                      </>
                    ) : isLastMcq ? (
                      <>
                        <Send size={15} /> Submit Exam &amp; View Result
                      </>
                    ) : (
                      <>
                        <Send size={15} /> Finish &amp; Submit ({answeredMcqCount}/{totalCount})
                      </>
                    )}
                  </button>
                </div>
              </div>
            </section>

            {/* RIGHT: 1..N MCQ QUESTION PALETTE */}
            <aside className="cqp-card cqp-palette-card">
              <div className="cqp-palette-header">
                <span className="cqp-section-label" style={{ margin: 0 }}>
                  <ListChecks size={14} /> Questions (1 – {totalCount})
                </span>
              </div>

              <div className="cqp-palette-legend">
                <span className="cqp-legend-item">
                  <span className="cqp-legend-dot done" /> Done ({answeredMcqCount})
                </span>
                <span className="cqp-legend-item">
                  <span className="cqp-legend-dot skipped" /> Pending / Skip ({skippedMcqCount})
                </span>
                <span className="cqp-legend-item">
                  <span className="cqp-legend-dot not-attempted" /> Not Attempted ({notAttemptedMcqCount})
                </span>
              </div>

              <div className="cqp-palette-grid">
                {mcqQuestions.map((mcqItem, idx) => {
                  const key = String(mcqItem.id || mcqItem._id);
                  const isDone = mcqAnswers[key] !== undefined && mcqAnswers[key] !== null;
                  const isSkipped = !isDone && visitedSet.has(key);
                  const isCurrent = key === currentMcqKey;

                  let statusCls = "not-attempted";
                  if (isDone) statusCls = "done";
                  else if (isSkipped) statusCls = "skipped";

                  return (
                    <button
                      key={key}
                      type="button"
                      className={`cqp-palette-num ${statusCls} ${isCurrent ? "current" : ""}`}
                      onClick={() => navigateToQuestion(mcqItem)}
                      title={`Question ${idx + 1}: ${isDone ? "Done" : isSkipped ? "Pending / Skipped" : "Not Attempted"}`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
            </aside>
          </div>
        ) : (
          /* ── THEORY / CODING WORKSPACE (WITH NOTES ON RIGHT) ── */
          <div className="cqp-workspace">
            <section className="cqp-card">
              {question.type === "theory" && (
                <>
                  <span className="cqp-section-label">
                    <BookOpen size={14} /> Interview Question Prompt
                  </span>
                  <div className="cqp-prompt-box">
                    <p>{question.prompt || question.title}</p>
                  </div>

                  <div className="cqp-action-row">
                    <button
                      type="button"
                      className="cqp-btn-primary"
                      onClick={() => setShowAnswer((prevState) => !prevState)}
                    >
                      {showAnswer ? <EyeOff size={15} /> : <Eye size={15} />}
                      <span>{showAnswer ? "Hide Model Answer" : "Reveal Model Answer"}</span>
                    </button>

                    {next && (
                      <button
                        type="button"
                        className="cqp-btn-secondary"
                        onClick={() => navigateToQuestion(next)}
                      >
                        Next Question <ChevronRight size={15} />
                      </button>
                    )}
                  </div>

                  {showAnswer && (
                    <div className="cqp-model-answer">
                      {Array.isArray(question.keyPoints) && question.keyPoints.length > 0 && (
                        <div className="cqp-keypoints">
                          <h4>Key Points to Cover</h4>
                          <ul>
                            {question.keyPoints.map((kp, i) => (
                              <li key={i}>{kp}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {question.modelAnswer && (
                        <div className="cqp-answer-block">
                          <h4>Model Answer</h4>
                          <p>{question.modelAnswer}</p>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}

              {question.type === "coding" && (
                <>
                  <span className="cqp-section-label">
                    <Code2 size={14} /> Coding Problem
                  </span>
                  <div className="cqp-prompt-box">
                    <p>{question.statement}</p>
                  </div>
                  {Array.isArray(question.hints) && question.hints.length > 0 && (
                    <div className="cqp-model-answer" style={{ marginTop: 0 }}>
                      <div className="cqp-keypoints">
                        <h4>
                          <Lightbulb size={13} style={{ verticalAlign: "middle", marginRight: 4 }} />
                          Hints
                        </h4>
                        <ul>
                          {question.hints.map((h, i) => (
                            <li key={i}>{h}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}
                </>
              )}
            </section>

            {/* RIGHT: NOTES & MARK SOLVED (Theory & Coding) */}
            <section className="cqp-card cqp-notes-card">
              <span className="cqp-section-label">
                <Sparkles size={14} />{" "}
                {question.type === "theory" ? "Draft Your Answer" : "Your Notes"}
              </span>
              <p className="cqp-notes-hint">
                {question.type === "theory"
                  ? "Jot down your key talking points before revealing the model answer. Notes save automatically."
                  : "Write down your approach, formulas, or key takeaways. Notes save automatically."}
              </p>

              {question.type === "coding" ? (
                <textarea
                  className="cqp-notes-textarea"
                  style={{ fontFamily: "ui-monospace, Menlo, Consolas, monospace" }}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  spellCheck={false}
                />
              ) : (
                <textarea
                  className="cqp-notes-textarea"
                  placeholder="Write how you would structure your answer..."
                  value={notes}
                  onChange={handleNotesChange}
                />
              )}

              <div className="cqp-notes-footer">
                <button
                  type="button"
                  className={`cqp-btn-primary ${solved ? "cqp-btn-solved" : ""}`}
                  onClick={handleMarkSolved}
                  disabled={solved}
                >
                  <CheckCircle2 size={15} />
                  <span>{solved ? "Marked as Solved" : "Mark as Solved"}</span>
                </button>

                {next && (
                  <button
                    type="button"
                    className="cqp-btn-secondary"
                    onClick={() => navigateToQuestion(next)}
                  >
                    Next <ChevronRight size={15} />
                  </button>
                )}
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
