import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  Home,
  ChevronRight,
  Share2,
  Download,
  ArrowLeft,
  Check,
  X,
  BarChart2,
  Sparkles,
  Briefcase,
  Code2,
  ListChecks,
  MessageSquare,
  Trophy,
  Clock,
  Send,
  Loader2,
  AlertTriangle,
  PlayCircle,
  User,
} from "lucide-react";
import API from "@/utils/api";
import { getAssessment } from "@/services/assessmentAPI";
import { getAssetUrl } from "@/utils/assetUrl";
import notify from "@/utils/notify";
import "@/styles/FeedbackPage.css";
import "@/styles/AssessmentResult.css";

const OPTION_LETTERS = ["A", "B", "C", "D", "E", "F"];

function isOptionCorrect(opt, qa, idx) {
  const optStr = (opt ?? "").toString().trim().toLowerCase();
  const corr = (qa.correctAnswer ?? "").toString().trim().toLowerCase();
  if (!corr) return false;
  if (optStr === corr) return true;

  const letterMatch = corr.match(/^(?:option\s+)?([a-f])$/i);
  if (letterMatch) {
    const targetIdx = letterMatch[1].toLowerCase().charCodeAt(0) - 97;
    if (targetIdx === idx) return true;
  }
  return false;
}

function isOptionSelected(opt, qa, idx) {
  const optStr = (opt ?? "").toString().trim().toLowerCase();
  const user = (qa.userAnswer ?? "").toString().trim().toLowerCase();
  if (!user) return false;
  if (optStr === user) return true;

  const letterMatch = user.match(/^(?:option\s+)?([a-f])$/i);
  if (letterMatch) {
    const targetIdx = letterMatch[1].toLowerCase().charCodeAt(0) - 97;
    if (targetIdx === idx) return true;
  }
  return false;
}

export default function AssessmentResult() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [assessment, setAssessment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all"); // 'all' | 'passed' | 'needs_work'

  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [feedbackForm, setFeedbackForm] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });
  const [submittingFeedback, setSubmittingFeedback] = useState(false);
  const [feedbackError, setFeedbackError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    getAssessment(id)
      .then((data) => {
        if (active) setAssessment(data);
      })
      .catch((err) => {
        if (active) {
          setError(err.response?.data?.message || "Could not load assessment result.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  const job = assessment?.jobId || {};
  const jobTitle = job.title || "Technical Assessment";
  const jobRole = job.role || "";
  const companyName = job.externalCompanyName || job.recruiterId?.companyName || "";
  const companyLogo = job.externalCompanyLogo || job.recruiterId?.profileImage || "";

  const mcqQuestions = assessment?.mcqQuestions || [];
  const codingQuestions = assessment?.codingQuestions || [];

  // Unified breakdown items in sequence (MCQ + Coding)
  const allItems = useMemo(() => {
    const mcqs = mcqQuestions.map((q, idx) => ({
      kind: "mcq",
      originalIndex: idx + 1,
      question: q.question,
      options: q.options || [],
      correctAnswer: q.correctAnswer,
      userAnswer: q.userAnswer,
      explanation: q.explanation,
      isPassed: Boolean(q.isCorrect),
    }));

    const coding = codingQuestions.map((q, idx) => ({
      kind: "coding",
      originalIndex: mcqs.length + idx + 1,
      title: q.title || `Coding Problem ${idx + 1}`,
      description: q.description || "",
      difficulty: q.difficulty || "medium",
      userCode: q.userCode || "",
      language: q.language || "javascript",
      feedback: q.feedback || "",
      isPassed: Boolean(q.passed),
    }));

    return [...mcqs, ...coding];
  }, [mcqQuestions, codingQuestions]);

  const total = allItems.length;
  const passedCount = allItems.filter((item) => item.isPassed).length;
  const needsWorkCount = Math.max(0, total - passedCount);
  const overallScore = assessment?.overallScore ?? 0;
  const mcqScore = assessment?.mcqScore ?? 0;
  const codingScore = assessment?.codingScore ?? 0;

  const durationMinutes = useMemo(() => {
    if (!assessment?.startedAt || !assessment?.completedAt) return 0;
    const ms = new Date(assessment.completedAt).getTime() - new Date(assessment.startedAt).getTime();
    return ms > 0 ? Math.max(1, Math.round(ms / 60000)) : 0;
  }, [assessment]);

  const grade = useMemo(() => {
    if (overallScore >= 80) return { label: "Excellent", color: "#10b981" };
    if (overallScore >= 60) return { label: "Good", color: "#3b82f6" };
    if (overallScore >= 40) return { label: "Fair", color: "#f59e0b" };
    return { label: "Needs Practice", color: "#ef4444" };
  }, [overallScore]);

  const filteredItems = useMemo(() => {
    if (filter === "passed") return allItems.filter((i) => i.isPassed);
    if (filter === "needs_work") return allItems.filter((i) => !i.isPassed);
    return allItems;
  }, [allItems, filter]);

  const handleShare = async () => {
    const url = window.location.href;
    const shareData = {
      title: `${jobTitle} Assessment Result - PreepX`,
      text: `I scored ${overallScore}/100 on my ${jobTitle} assessment on PreepX!`,
      url,
    };

    if (navigator.share && navigator.canShare && navigator.canShare(shareData)) {
      try {
        await navigator.share(shareData);
        return;
      } catch (err) {
        if (err.name === "AbortError") return;
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      notify.success("Assessment result link copied to clipboard!");
    } catch {
      notify.info("Please copy the URL from your address bar.");
    }
  };

  const handleDownloadReport = () => {
    window.print();
  };

  const handleOpenFeedback = () => {
    let localUser = {};
    try {
      localUser = JSON.parse(localStorage.getItem("user") || "{}");
    } catch {
      localUser = {};
    }
    setFeedbackForm({
      name: localUser.name || localUser.fullName || "",
      email: localUser.email || "",
      subject: `Feedback on ${jobTitle} Assessment Result`,
      message: "",
    });
    setFeedbackError("");
    setShowFeedbackModal(true);
  };

  const handleSendFeedback = async (e) => {
    if (e) e.preventDefault();
    setFeedbackError("");

    if (!feedbackForm.name.trim()) {
      setFeedbackError("Please enter your name.");
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!feedbackForm.email.trim() || !emailRegex.test(feedbackForm.email.trim())) {
      setFeedbackError("Please enter a valid email address.");
      return;
    }
    if (!feedbackForm.message.trim()) {
      setFeedbackError("Please enter your feedback message.");
      return;
    }

    setSubmittingFeedback(true);
    try {
      const res = await API.post("/feedback", {
        name: feedbackForm.name.trim(),
        email: feedbackForm.email.trim(),
        subject: feedbackForm.subject.trim() || `Feedback on ${jobTitle} Assessment Result`,
        message: feedbackForm.message.trim(),
        interviewRole: jobTitle,
        examTopic: jobRole || jobTitle,
        score: `${overallScore}/100`,
        accuracy: `${overallScore}%`,
        examId: assessment?._id || id,
        source: "assessment_result",
      });

      if (res.data?.success) {
        notify.success("Thank you! Your feedback has been sent to our team.");
        setShowFeedbackModal(false);
        setFeedbackForm({ name: "", email: "", subject: "", message: "" });
      } else {
        const msg = res.data?.message || "Failed to send feedback.";
        setFeedbackError(msg);
        notify.error(msg);
      }
    } catch (err) {
      const msg = err.response?.data?.message || err.message || "Failed to send feedback. Please try again.";
      setFeedbackError(msg);
      notify.error(msg);
    } finally {
      setSubmittingFeedback(false);
    }
  };

  if (loading) {
    return (
      <div className="ifp-page-wrap">
        <div className="ifp-container">
          <div className="ifp-empty-state">
            <div className="ifp-empty-icon">
              <Loader2 size={32} className="animate-spin" />
            </div>
            <h2 className="ifp-empty-title">Loading assessment results...</h2>
            <p className="ifp-empty-desc">Fetching your scores, answers, and evaluation details.</p>
          </div>
        </div>
      </div>
    );
  }

  if (error || !assessment) {
    return (
      <div className="ifp-page-wrap">
        <div className="ifp-container">
          <div className="ifp-empty-state">
            <div className="ifp-empty-icon">
              <AlertTriangle size={34} />
            </div>
            <h2 className="ifp-empty-title">Assessment result not available</h2>
            <p className="ifp-empty-desc">{error || "We could not find this assessment record."}</p>
            <button
              type="button"
              onClick={() => navigate("/apply-jobs/assessments")}
              className="ifp-btn-primary"
            >
              <ArrowLeft size={16} />
              <span>Back to Assessments</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (assessment.status !== "completed") {
    return (
      <div className="ifp-page-wrap">
        <div className="ifp-container">
          <div className="ifp-empty-state">
            <div className="ifp-empty-icon">
              <Clock size={34} />
            </div>
            <h2 className="ifp-empty-title">Assessment not completed yet</h2>
            <p className="ifp-empty-desc">
              Complete all rounds of <strong>{jobTitle}</strong> to unlock your detailed score breakdown and feedback.
            </p>
            <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
              <button
                type="button"
                onClick={() => navigate("/apply-jobs/assessments")}
                className="ifp-btn-secondary"
              >
                <ArrowLeft size={16} />
                <span>Back to Assessments</span>
              </button>
              <button
                type="button"
                onClick={() => navigate(`/assessment/${id}`)}
                className="ifp-btn-primary"
              >
                <PlayCircle size={16} />
                <span>{assessment.status === "pending" ? "Start Assessment" : "Continue Assessment"}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="ifp-page-wrap">
      <div className="ifp-container">
        {/* Breadcrumb Navigation */}
        <nav aria-label="Breadcrumb" className="ifp-breadcrumb print:hidden">
          <Link to="/apply-jobs/assessments">
            <Home size={14} />
          </Link>
          <ChevronRight size={12} className="ifp-breadcrumb-sep" />
          <Link to="/apply-jobs/assessments">Assessments</Link>
          <ChevronRight size={12} className="ifp-breadcrumb-sep" />
          <span className="ifp-breadcrumb-current">Result</span>
        </nav>

        {/* Header Row */}
        <div className="ifp-header-row">
          <div className="ifp-header-left">
            <div className="ifp-header-icon">
              {companyLogo ? (
                <img src={getAssetUrl(companyLogo)} alt={companyName || jobTitle} className="ar-company-logo" />
              ) : (
                <Briefcase size={22} />
              )}
            </div>
            <div>
              <h1 className="ifp-header-title">Assessment Results</h1>
              <p className="ifp-header-sub">
                {jobTitle}
                {jobRole ? ` · ${jobRole}` : ""}
                {companyName ? ` · ${companyName}` : ""}
              </p>
            </div>
          </div>

          <div className="ifp-header-actions print:hidden">
            <button type="button" onClick={handleShare} className="ifp-btn-secondary">
              <Share2 size={16} className="text-blue-600" />
              <span>Share Result</span>
            </button>

            <button type="button" onClick={handleDownloadReport} className="ifp-btn-secondary">
              <Download size={16} className="text-blue-600" />
              <span>Download Report</span>
            </button>

            <button type="button" onClick={handleOpenFeedback} className="ifp-btn-secondary">
              <MessageSquare size={16} className="text-blue-600" />
              <span>Feedback</span>
            </button>

            <button
              type="button"
              onClick={() => navigate("/apply-jobs/assessments")}
              className="ifp-btn-primary"
            >
              <ArrowLeft size={16} />
              <span>Back to Assessments</span>
            </button>
          </div>
        </div>

        {/* Performance Summary Banner Card — Matches Mock Interview Result 1:1 */}
        <div className="ifp-banner-card">
          {/* Section 1: Role / Company */}
          <div className="ifp-topic-section">
            <div className="ifp-topic-icon-circle" style={{ backgroundColor: "#eff6ff" }}>
              {companyLogo ? (
                <img src={getAssetUrl(companyLogo)} alt={companyName || jobTitle} className="ar-company-logo" />
              ) : (
                <Briefcase size={24} className="text-[#2563eb]" />
              )}
            </div>
            <div className="ifp-topic-info">
              <h2 className="ifp-topic-title" title={jobTitle}>
                {jobTitle}
              </h2>
              <p className="ifp-topic-sub">{jobRole || companyName || "Hiring Assessment"}</p>
            </div>
          </div>

          <div className="ifp-divider" />

          {/* Section 2: Final Score */}
          <div className="ifp-score-section">
            <div className="ifp-stat-label">FINAL SCORE</div>
            <div className="ifp-score-nums">
              <span className={`ifp-score-big ${overallScore === 0 ? "zero" : ""}`}>
                {overallScore}
              </span>
              <span className="ifp-score-denom">/100</span>
            </div>
          </div>

          <div className="ifp-divider" />

          {/* Section 3: Performance Percentage + Bar */}
          <div className="ifp-accuracy-section">
            <div className="ifp-accuracy-num">{overallScore}%</div>
            <div className="ifp-accuracy-sub">{grade.label}</div>
            <div className="ifp-progress-track">
              <div
                className="ifp-progress-fill"
                style={{ width: `${Math.min(100, Math.max(0, overallScore))}%` }}
              />
            </div>
          </div>

          <div className="ifp-divider" />

          {/* Section 4: Stat Items */}
          <div className="ifp-stats-group">
            {/* Passed */}
            <div className="ifp-stat-item">
              <div className="ifp-stat-circle correct">
                <Check size={16} strokeWidth={2.8} />
              </div>
              <div className="ifp-stat-text">
                <span className="ifp-stat-val correct">{passedCount}</span>
                <span className="ifp-stat-name">Passed</span>
              </div>
            </div>

            {/* Needs Work */}
            <div className="ifp-stat-item">
              <div className="ifp-stat-circle incorrect">
                <X size={16} strokeWidth={2.8} />
              </div>
              <div className="ifp-stat-text">
                <span className="ifp-stat-val incorrect">{needsWorkCount}</span>
                <span className="ifp-stat-name">Needs Work</span>
              </div>
            </div>

            <div className="ifp-mini-divider" />

            {/* MCQ Score */}
            <div className="ifp-stat-item">
              <div className="ifp-stat-circle accuracy">
                <BarChart2 size={16} strokeWidth={2.4} />
              </div>
              <div className="ifp-stat-text">
                <span className="ifp-stat-val accuracy">
                  {mcqQuestions.length > 0 ? `${mcqScore}%` : `${overallScore}%`}
                </span>
                <span className="ifp-stat-name">
                  {mcqQuestions.length > 0 ? "MCQ Score" : "Accuracy"}
                </span>
              </div>
            </div>

            <div className="ifp-mini-divider" />

            {/* Coding Score or Total Questions */}
            <div className="ifp-stat-item">
              <div className="ifp-stat-circle warnings">
                {codingQuestions.length > 0 ? (
                  <Code2 size={16} strokeWidth={2.4} />
                ) : (
                  <Trophy size={16} strokeWidth={2.4} />
                )}
              </div>
              <div className="ifp-stat-text">
                <span className="ifp-stat-val warnings">
                  {codingQuestions.length > 0 ? `${codingScore}%` : total}
                </span>
                <span className="ifp-stat-name">
                  {codingQuestions.length > 0
                    ? "Coding Score"
                    : durationMinutes > 0
                    ? `Questions (${durationMinutes}m)`
                    : "Questions"}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Overall AI Evaluation Banner if present */}
        {assessment.aiFeedback && (
          <div className="ar-ai-summary-card">
            <div className="ar-ai-summary-icon">
              <Sparkles size={18} />
            </div>
            <div>
              <div className="ar-ai-summary-title">Overall AI Assessment Summary</div>
              <p className="ar-ai-summary-text">{assessment.aiFeedback}</p>
            </div>
          </div>
        )}

        {/* Question Breakdown Header Row */}
        <div className="ifp-review-header-row">
          <div className="ifp-review-header-left">
            <div className="ifp-review-icon">
              <MessageSquare size={20} />
            </div>
            <div>
              <h2 className="ifp-review-title">Question Breakdown</h2>
              <p className="ifp-review-sub">
                {total} questions
                {mcqQuestions.length > 0 ? ` (${mcqQuestions.length} MCQ` : ""}
                {codingQuestions.length > 0
                  ? `${mcqQuestions.length > 0 ? " · " : " ("}${codingQuestions.length} Coding`
                  : ""}
                {mcqQuestions.length > 0 || codingQuestions.length > 0 ? ")" : ""} with answers & evaluation
              </p>
            </div>
          </div>

          {/* Filter Pills */}
          <div className="ifp-filters">
            <button
              type="button"
              onClick={() => setFilter("all")}
              className={`ifp-filter-btn ${filter === "all" ? "active-all" : ""}`}
            >
              All Questions ({total})
            </button>

            <button
              type="button"
              onClick={() => setFilter("passed")}
              className={`ifp-filter-btn ${filter === "passed" ? "active-correct" : ""}`}
            >
              <span className="ifp-filter-dot correct">
                <Check size={10} strokeWidth={3} />
              </span>
              <span>Passed ({passedCount})</span>
            </button>

            <button
              type="button"
              onClick={() => setFilter("needs_work")}
              className={`ifp-filter-btn ${filter === "needs_work" ? "active-incorrect" : ""}`}
            >
              <span className="ifp-filter-dot incorrect">
                <X size={10} strokeWidth={3} />
              </span>
              <span>Needs Work ({needsWorkCount})</span>
            </button>
          </div>
        </div>

        {/* Question Cards List */}
        {filteredItems.length === 0 ? (
          <div className="ifp-empty-state">
            <p style={{ fontSize: "15px", color: "#64748b", margin: 0 }}>
              No questions found for the selected filter.
            </p>
            <button
              type="button"
              onClick={() => setFilter("all")}
              style={{
                marginTop: "12px",
                background: "transparent",
                border: "none",
                color: "#2563eb",
                fontWeight: "600",
                cursor: "pointer",
                fontSize: "14px",
              }}
            >
              Show all questions
            </button>
          </div>
        ) : (
          <div className="ifp-questions-list">
            {filteredItems.map((item) => {
              const isPassed = item.isPassed;

              if (item.kind === "mcq") {
                const hasAnswer = item.userAnswer !== null && item.userAnswer !== undefined && String(item.userAnswer).trim() !== "";

                return (
                  <article key={`mcq-${item.originalIndex}`} className="ifp-question-card">
                    <div className="ifp-question-header">
                      <div className="ifp-qh-left">
                        <div className={`ifp-q-number ${isPassed ? "correct" : "incorrect"}`}>
                          Q{item.originalIndex}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4, flexWrap: "wrap" }}>
                            <span className="ar-type-badge mcq">
                              <ListChecks size={11} /> MCQ
                            </span>
                          </div>
                          <h3 className="ifp-q-text">{item.question}</h3>
                        </div>
                      </div>

                      <div className="ifp-qh-right">
                        <div className={`ifp-status-pill ${isPassed ? "pass" : "fail"}`}>
                          {isPassed ? "Passed" : hasAnswer ? "Needs Work" : "Skipped"}
                        </div>
                      </div>
                    </div>

                    {!hasAnswer && (
                      <div className="ifp-user-answer-box">
                        <div className="ifp-ua-label">
                          <User size={13} />
                          <span>YOUR ANSWER</span>
                        </div>
                        <div className="ifp-ua-text">(skipped)</div>
                      </div>
                    )}

                    {item.options?.length > 0 && (
                      <div className="ar-options-list">
                        {item.options.map((opt, oIdx) => {
                          const optIsCorrect = isOptionCorrect(opt, item, oIdx);
                          const optIsUser = isOptionSelected(opt, item, oIdx);

                          let rowCls = "ar-opt-neutral";
                          if (optIsCorrect) {
                            rowCls = "ar-opt-correct";
                          } else if (optIsUser && !optIsCorrect) {
                            rowCls = "ar-opt-incorrect";
                          }

                          return (
                            <div key={oIdx} className={`ar-option-row ${rowCls}`}>
                              <div className="ar-opt-left">
                                <span className="ar-letter-box">
                                  {OPTION_LETTERS[oIdx] || oIdx + 1}
                                </span>
                                <span className="ar-opt-text">{opt}</span>
                              </div>

                              {(optIsCorrect || (optIsUser && !optIsCorrect)) && (
                                <div className="ar-opt-badge-group">
                                  {optIsCorrect && (
                                    <>
                                      <div className="ar-status-circle correct">
                                        <Check size={12} strokeWidth={3} />
                                      </div>
                                      <span className="ar-status-badge correct">
                                        {optIsUser ? "Your Answer ✓" : "Correct Answer"}
                                      </span>
                                    </>
                                  )}

                                  {optIsUser && !optIsCorrect && (
                                    <>
                                      <div className="ar-status-circle incorrect">
                                        <X size={12} strokeWidth={3} />
                                      </div>
                                      <span className="ar-status-badge incorrect">Your Answer</span>
                                    </>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {item.explanation && (
                      <div className="ifp-feedback-box">
                        <Sparkles size={18} className="ifp-expl-icon" />
                        <div className="ifp-feedback-content">
                          <div className="ifp-expl-title">EXPLANATION & EVALUATION</div>
                          <p className="ifp-expl-text">{item.explanation}</p>
                        </div>
                      </div>
                    )}
                  </article>
                );
              }

              // Coding Question Card
              return (
                <article key={`coding-${item.originalIndex}`} className="ifp-question-card">
                  <div className="ifp-question-header">
                    <div className="ifp-qh-left">
                      <div className={`ifp-q-number ${isPassed ? "correct" : "incorrect"}`}>
                        Q{item.originalIndex}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4, flexWrap: "wrap" }}>
                          <span className="ar-type-badge coding">
                            <Code2 size={11} /> Coding
                          </span>
                          <span className="ar-diff-badge">{item.difficulty}</span>
                        </div>
                        <h3 className="ifp-q-text">{item.title}</h3>
                      </div>
                    </div>

                    <div className="ifp-qh-right">
                      <div className={`ifp-status-pill ${isPassed ? "pass" : "fail"}`}>
                        {isPassed ? "Passed" : "Needs Work"}
                      </div>
                    </div>
                  </div>

                  {item.description && <p className="ar-coding-desc">{item.description}</p>}

                  <div className="ifp-user-answer-box">
                    <div className="ifp-ua-label">
                      <Code2 size={13} />
                      <span>YOUR SUBMITTED CODE ({item.language || "javascript"})</span>
                    </div>
                    {item.userCode?.trim() ? (
                      <pre className="ar-code-pre">
                        <code>{item.userCode}</code>
                      </pre>
                    ) : (
                      <div className="ifp-ua-text">(no code submitted)</div>
                    )}
                  </div>

                  {item.feedback && (
                    <div className="ifp-feedback-box">
                      <Sparkles size={18} className="ifp-expl-icon" />
                      <div className="ifp-feedback-content">
                        <div className="ifp-expl-title">AI FEEDBACK & EVALUATION</div>
                        <p className="ifp-expl-text">{item.feedback}</p>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}

        {/* Bottom Actions */}
        <div className="ifp-bottom-actions print:hidden">
          <button
            type="button"
            onClick={() => navigate("/apply-jobs/assessments")}
            className="ifp-btn-secondary"
            style={{ padding: "12px 24px", fontSize: "14px" }}
          >
            <ArrowLeft size={16} />
            <span>Back to Assessments</span>
          </button>

          <button
            type="button"
            onClick={() => navigate("/apply-jobs/jobs")}
            className="ifp-btn-primary"
            style={{ padding: "12px 28px", fontSize: "14px" }}
          >
            <Briefcase size={16} />
            <span>Browse More Jobs</span>
          </button>
        </div>
      </div>

      {/* Feedback Modal */}
      {showFeedbackModal && (
        <div
          className="ifp-modal-overlay print:hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget && !submittingFeedback) {
              setShowFeedbackModal(false);
            }
          }}
        >
          <div className="ifp-modal-card" role="dialog" aria-modal="true" aria-labelledby="ar-feedback-dialog-title">
            <div className="ifp-modal-header">
              <div className="ifp-modal-header-content">
                <div className="ifp-modal-header-icon">
                  <MessageSquare size={20} />
                </div>
                <div>
                  <h3 id="ar-feedback-dialog-title" className="ifp-modal-title">Share Your Feedback</h3>
                  <p className="ifp-modal-subtitle">
                    Help us improve assessment questions, coding evaluation, or scoring.
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="ifp-modal-close"
                onClick={() => !submittingFeedback && setShowFeedbackModal(false)}
                disabled={submittingFeedback}
                aria-label="Close dialog"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSendFeedback}>
              <div className="ifp-modal-body">
                <div className="ifp-modal-meta-pill">
                  <span>Assessment: <strong>{jobTitle}</strong></span>
                  <span>Score: <strong>{overallScore}/100</strong></span>
                </div>

                {feedbackError && (
                  <div className="ifp-modal-error-alert">
                    <AlertTriangle size={16} />
                    <span>{feedbackError}</span>
                  </div>
                )}

                <div className="ifp-modal-form-group">
                  <label className="ifp-modal-label">
                    Candidate Name <span className="ifp-modal-label-req">*</span>
                  </label>
                  <input
                    type="text"
                    className="ifp-modal-input"
                    value={feedbackForm.name}
                    onChange={(e) => setFeedbackForm((prev) => ({ ...prev, name: e.target.value }))}
                    placeholder="Enter your full name"
                    required
                    disabled={submittingFeedback}
                  />
                </div>

                <div className="ifp-modal-form-group">
                  <label className="ifp-modal-label">
                    Candidate Email <span className="ifp-modal-label-req">*</span>
                  </label>
                  <input
                    type="email"
                    className="ifp-modal-input"
                    value={feedbackForm.email}
                    onChange={(e) => setFeedbackForm((prev) => ({ ...prev, email: e.target.value }))}
                    placeholder="Enter your email address"
                    required
                    disabled={submittingFeedback}
                  />
                </div>

                <div className="ifp-modal-form-group">
                  <label className="ifp-modal-label">
                    Subject <span className="ifp-modal-label-req">*</span>
                  </label>
                  <input
                    type="text"
                    className="ifp-modal-input"
                    value={feedbackForm.subject}
                    onChange={(e) => setFeedbackForm((prev) => ({ ...prev, subject: e.target.value }))}
                    placeholder="e.g., Feedback on assessment questions or evaluation"
                    required
                    disabled={submittingFeedback}
                  />
                </div>

                <div className="ifp-modal-form-group">
                  <label className="ifp-modal-label">
                    Your Feedback <span className="ifp-modal-label-req">*</span>
                  </label>
                  <textarea
                    rows={4}
                    className="ifp-modal-textarea"
                    value={feedbackForm.message}
                    onChange={(e) => setFeedbackForm((prev) => ({ ...prev, message: e.target.value }))}
                    placeholder="What did you think of the assessment questions or evaluation? Let us know..."
                    required
                    disabled={submittingFeedback}
                  />
                </div>
              </div>

              <div className="ifp-modal-footer">
                <button
                  type="button"
                  className="ifp-modal-btn-cancel"
                  onClick={() => setShowFeedbackModal(false)}
                  disabled={submittingFeedback}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="ifp-modal-btn-submit"
                  disabled={submittingFeedback}
                >
                  {submittingFeedback ? (
                    <>
                      <Loader2 size={15} className="animate-spin" />
                      <span>Sending...</span>
                    </>
                  ) : (
                    <>
                      <Send size={15} />
                      <span>Send Feedback</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
