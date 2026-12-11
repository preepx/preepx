import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft, CheckCircle2, Lightbulb, BookOpen, Code2, ListChecks,
  ChevronRight, ChevronLeft, Eye, EyeOff, RotateCcw, AlertCircle, Sparkles
} from "lucide-react";
import { getCompanyBySlug } from "@/data/companyPrep/companies";
import { isQuestionSolved, markQuestionSolved } from "@/data/companyPrep/progress";
import qapi from "@/utils/qapi";
import Loader from "@/components/Loader";
import "@/styles/CompanyQuestionPractice.css";

const NOTES_STORAGE_KEY = "preepx_company_notes";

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

export default function CompanyQuestionPractice() {
  const { slug, questionId } = useParams();
  const navigate = useNavigate();
  const company = getCompanyBySlug(slug);

  const [questionsData, setQuestionsData] = useState([]);
  const [question, setQuestion] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [solved, setSolved] = useState(() => isQuestionSolved(slug, questionId));
  const [picked, setPicked] = useState(null);
  const [checked, setChecked] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);
  const [notes, setNotes] = useState(() => readNote(slug, questionId));
  const [lang, setLang] = useState("javascript");
  const [code, setCode] = useState("");

  useEffect(() => {
    setLoading(true);
    setError("");
    qapi
      .get(`/company-prep?company=${encodeURIComponent(slug)}`)
      .then((res) => {
        const list = Array.isArray(res.data) ? res.data : [];
        setQuestionsData(list);
        const match = list.find(
          (item) => String(item.id || item._id) === String(questionId)
        );
        setQuestion(match || null);
      })
      .catch((err) => {
        setError(err.response?.data?.message || "Could not load question from Qbackend.");
        setQuestion(null);
      })
      .finally(() => setLoading(false));
  }, [slug, questionId]);

  const { prev, next, currentIndex, totalCount } = useMemo(() => {
    const list = Array.isArray(questionsData) ? questionsData : [];
    const idx = list.findIndex((q) => String(q.id || q._id) === String(questionId));
    return {
      prev: idx > 0 ? list[idx - 1] : null,
      next: idx >= 0 && idx < list.length - 1 ? list[idx + 1] : null,
      currentIndex: idx >= 0 ? idx + 1 : 0,
      totalCount: list.length,
    };
  }, [questionsData, questionId]);

  useEffect(() => {
    setSolved(isQuestionSolved(slug, questionId));
    setPicked(null);
    setChecked(false);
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
    const targetId = target.id || target._id;
    if (target.type === "coding") {
      navigate(`/coding-exam/${targetId}?source=company&company=${slug}`);
    } else {
      navigate(`/company-prep/${slug}/${targetId}`);
    }
  };

  const checkMcq = () => {
    if (picked == null) return;
    setChecked(true);
    if (picked === question.answer) {
      handleMarkSolved();
    }
  };

  const resetMcq = () => {
    setPicked(null);
    setChecked(false);
  };

  if (loading) return <Loader />;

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
            <AlertCircle size={30} color="#0284c7" />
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
  const isMcqCorrect = checked && picked === question.answer;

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
          </div>
        </nav>

        {/* ── COMPACT SKY-BLUE HEADER CARD ── */}
        <header className="cqp-header-card">
          <div className="cqp-logo-box">
            <img src={company.logo} alt={company.name} />
          </div>

          <div className="cqp-header-content">
            <div className="cqp-badges">
              <span className="cqp-type-badge">
                {question.type === "coding" ? (
                  <Code2 size={13} />
                ) : question.type === "mcq" ? (
                  <ListChecks size={13} />
                ) : (
                  <BookOpen size={13} />
                )}
                {question.type === "mcq"
                  ? "Objective MCQ"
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
              {solved && (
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

        {/* ── MAIN WORKSPACE ── */}
        <div className="cqp-workspace">
          {/* LEFT: QUESTION / PROMPT */}
          <section className="cqp-card">
            {question.type === "mcq" && (
              <>
                <span className="cqp-section-label">
                  <ListChecks size={14} /> Choose the Correct Answer
                </span>
                <p className="cqp-question-text">{question.title}</p>

                <div className="cqp-options">
                  {(question.options || []).map((opt, i) => {
                    let cls = "";
                    if (checked) {
                      if (i === question.answer) cls = "correct";
                      else if (i === picked) cls = "wrong";
                    } else if (picked === i) {
                      cls = "picked";
                    }

                    return (
                      <button
                        key={i}
                        type="button"
                        className={`cqp-option ${cls}`}
                        disabled={checked}
                        onClick={() => !checked && setPicked(i)}
                      >
                        <span className="cqp-option-letter">
                          {String.fromCharCode(65 + i)}
                        </span>
                        <span className="cqp-option-text">{opt}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="cqp-action-row">
                  {!checked ? (
                    <button
                      type="button"
                      className="cqp-btn-primary"
                      disabled={picked == null}
                      onClick={checkMcq}
                    >
                      Check Answer
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="cqp-btn-secondary"
                        onClick={resetMcq}
                      >
                        <RotateCcw size={15} /> Try Again
                      </button>
                      {next && (
                        <button
                          type="button"
                          className="cqp-btn-primary"
                          onClick={() => navigateToQuestion(next)}
                        >
                          Next Question <ChevronRight size={15} />
                        </button>
                      )}
                    </>
                  )}
                </div>

                {checked && (
                  <div
                    className={`cqp-explain-box ${
                      isMcqCorrect ? "is-correct" : "is-wrong"
                    }`}
                  >
                    <div className="cqp-explain-title">
                      {isMcqCorrect ? (
                        <>
                          <CheckCircle2 size={16} /> Correct Answer!
                        </>
                      ) : (
                        <>
                          <AlertCircle size={16} /> Not quite — Option{" "}
                          {String.fromCharCode(65 + (question.answer ?? 0))} is right
                        </>
                      )}
                    </div>
                    {question.explanation && <p>{question.explanation}</p>}
                  </div>
                )}
              </>
            )}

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

          {/* RIGHT: NOTES & MARK SOLVED */}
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
                placeholder={
                  question.type === "theory"
                    ? "Write how you would structure your answer..."
                    : "Write your notes or rough work here..."
                }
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
      </div>
    </div>
  );
}
