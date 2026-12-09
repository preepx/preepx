import React, { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  Bot, Clock, Video, Calendar, ExternalLink,
  Search, MoreVertical, Building2, Trophy, Star, Sparkles, BarChart2,
  ArrowRight, Phone, MapPin
} from "lucide-react";
import { getMyInterviews } from "../services/candidateJobsAPI";
import Loader from "@/components/Loader";
import EmptyState from "@/components/EmptyState";
import '../styles/JobsAssessments.css';

// Tech mapping for devicons (same mapping as JobsAssessments)
const techMap = [
  { keys: ['react', 'frontend', 'front-end', 'mern'], icon: 'react/react-original.svg', bg: '#e0f2fe' },
  { keys: ['node', 'backend', 'back-end', 'express'], icon: 'nodejs/nodejs-original.svg', bg: '#dcfce3' },
  { keys: ['java', 'spring'], icon: 'java/java-original.svg', bg: '#fce7f3' },
  { keys: ['python', 'django', 'flask'], icon: 'python/python-original.svg', bg: '#fef3c7' },
  { keys: ['js', 'javascript'], icon: 'javascript/javascript-original.svg', bg: '#fef08a' },
  { keys: ['angular'], icon: 'angularjs/angularjs-original.svg', bg: '#fee2e2' },
  { keys: ['vue'], icon: 'vuejs/vuejs-original.svg', bg: '#dcfce3' },
  { keys: ['php', 'laravel'], icon: 'php/php-original.svg', bg: '#e0e7ff' },
  { keys: ['go', 'golang'], icon: 'go/go-original.svg', bg: '#e0f2fe' },
  { keys: ['ruby', 'rails'], icon: 'ruby/ruby-original.svg', bg: '#fee2e2' },
  { keys: ['c++', 'cpp'], icon: 'cplusplus/cplusplus-original.svg', bg: '#e0e7ff' },
  { keys: ['c#', '.net'], icon: 'csharp/csharp-original.svg', bg: '#f3e8ff' },
  { keys: ['sql', 'database', 'data'], icon: 'mysql/mysql-original.svg', bg: '#e0f2fe' },
  { keys: ['aws', 'cloud', 'devops'], icon: 'amazonwebservices/amazonwebservices-original-wordmark.svg', bg: '#fef3c7' },
  { keys: ['docker'], icon: 'docker/docker-original.svg', bg: '#e0f2fe' },
  { keys: ['android', 'mobile'], icon: 'android/android-original.svg', bg: '#dcfce3' },
  { keys: ['ios', 'swift'], icon: 'swift/swift-original.svg', bg: '#ffedd5' },
  { keys: ['figma', 'ui', 'ux', 'design'], icon: 'figma/figma-original.svg', bg: '#f3e8ff' },
  { keys: ['tester', 'qa', 'testing', 'selenium'], icon: 'selenium/selenium-original.svg', bg: '#f3e8ff' },
];

const getTechIcon = (title) => {
  const t = (title || "").toLowerCase();

  for (const tech of techMap) {
    if (tech.keys.some(k => t.includes(k))) {
      return {
        img: `https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/${tech.icon}`,
        bg: tech.bg
      };
    }
  }

  return {
    img: `https://ui-avatars.com/api/?name=${encodeURIComponent(title || "AI")}&background=random&color=fff&size=64&bold=true`,
    bg: '#f8fafc'
  };
};

const formatScheduledDate = (iso) => {
  if (!iso) return "TBA";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "TBA";
  return d.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
};

const formatInterviewType = (type) => {
  if (type === "video") return "Video Call";
  if (type === "phone") return "Phone Call";
  if (type === "in_person") return "In-Person";
  if (type === "ai") return "AI Round";
  return "Interview";
};

const normalizeExternalUrl = (url) => {
  if (!url) return "";
  const trimmed = url.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
};

export default function JobsAiInterviews() {
  const [aiInterviews, setAiInterviews] = useState([]);
  const [manualInterviews, setManualInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("ai");
  const [search, setSearch] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    getMyInterviews()
      .then((data) => {
        const rawAi = Array.isArray(data?.aiInterviews) ? data.aiInterviews : [];
        const rawManual = Array.isArray(data?.manualInterviews) ? data.manualInterviews : [];

        const normalizedAi = rawAi.map((a) => {
          const interviewDoc = typeof a.aiInterviewId === "object" ? a.aiInterviewId : null;
          const isCompleted =
            (a.aiInterviewScore && a.aiInterviewScore > 0) ||
            interviewDoc?.status === "completed" ||
            a.status === "hired" ||
            a.status === "selected";
          const isAIInterviewReady = Boolean(a.aiInterviewId) && !isCompleted;
          return {
            id: a._id,
            kind: "ai",
            applicationId: a._id,
            interviewId: interviewDoc?._id || a.aiInterviewId,
            isAIInterviewReady,
            jobTitle: a.jobId?.title || interviewDoc?.jobTitle || "AI Interview",
            jobRole: a.jobId?.role || interviewDoc?.jobTopic || "Technical Role",
            companyName: a.recruiterId?.companyName || a.jobId?.companyName || "Preepx",
            location: a.jobId?.location || "Remote",
            status: isCompleted ? "completed" : "pending",
            score: a.aiInterviewScore || a.aiInterviewReport?.overallScore || interviewDoc?.totalScore || 0,
            matchScore: a.matchScore || 0,
            questionsCount: interviewDoc?.questions?.length || 10,
            interviewData: interviewDoc,
            application: a,
            createdAt: a.createdAt || interviewDoc?.createdAt || new Date().toISOString(),
            isFromApplication: true,
          };
        });

        const normalizedManual = rawManual.map((m) => ({
          id: m._id,
          kind: "manual",
          applicationId: m.applicationId?._id || m.applicationId,
          jobTitle: m.jobId?.title || "Manual Interview",
          jobRole: m.jobId?.role || "Recruiter Interview",
          companyName: m.companyId?.name || m.recruiterId?.companyName || m.jobId?.companyName || "Company",
          location: m.jobId?.location || "Remote",
          scheduledAt: m.scheduledAt,
          interviewType: m.interviewType || "video",
          meetingLink: m.meetingLink || "",
          notes: m.notes || "",
          status: (m.status || "SCHEDULED").toUpperCase(),
          recruiterFeedback: m.recruiterFeedback || "",
          rating: m.rating || null,
          matchScore: m.applicationId?.matchScore || 0,
          createdAt: m.createdAt || m.scheduledAt || new Date().toISOString(),
        }));

        setAiInterviews(normalizedAi);
        setManualInterviews(normalizedManual);
      })
      .catch(() => {
        setAiInterviews([]);
        setManualInterviews([]);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const totalCount = aiInterviews.length + manualInterviews.length;

  const activeList = filter === "manual" ? manualInterviews : aiInterviews;

  const filtered = activeList.filter((item) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      item.jobTitle?.toLowerCase().includes(q) ||
      item.jobRole?.toLowerCase().includes(q) ||
      item.companyName?.toLowerCase().includes(q) ||
      item.notes?.toLowerCase().includes(q) ||
      item.interviewType?.toLowerCase().includes(q)
    );
  });

  const handleStartAIInterview = (item) => {
    if (item.isFromApplication && item.application) {
      const app = item.application;
      const interview = app.aiInterviewId;
      navigate("/interview-mode", {
        state: {
          interviewId: interview?._id || interview || item.interviewId,
          jobTitle: app.jobId?.title || item.jobTitle || "Role Interview",
          jobTopic: app.jobId?.role || item.jobRole || "Technical",
          questions: interview?.questions || item.interviewData?.questions || [],
        },
      });
    } else {
      navigate("/interview-mode", {
        state: {
          interviewId: item.interviewId,
          jobTitle: item.jobTitle,
          jobTopic: item.jobRole,
          questions: item.interviewData?.questions || [],
        },
      });
    }
  };

  const handleViewResult = (item) => {
    navigate("/feedback", {
      state: {
        interview: item.interviewData || {
          jobTitle: item.jobTitle,
          jobTopic: item.jobRole,
          totalScore: item.score,
          answers: item.interviewData?.answers || []
        },
        jobTitle: item.jobTitle,
        jobTopic: item.jobRole,
        totalScore: item.score
      }
    });
  };

  if (loading) return <Loader />;

  return (
    <div className="jas-root">
      {/* ── HERO BANNER ── */}
      <section className="jas-hero">
        <div className="jas-hero-left">
          <div className="jas-hero-icon" style={{ background: '#f5f3ff', color: '#7c3aed' }}>
            <Video size={22} />
          </div>
          <div className="jas-hero-text">
            <h1>Interviews</h1>
            <p>Attend your AI interviews and recruiter-scheduled manual interviews in one place.</p>
          </div>
        </div>

        <div className="jas-hero-stats">
          <div className="jas-hstat-card" style={{ background: '#f0f9ff', borderColor: '#e0f2fe' }}>
            <div className="jas-hstat-icon" style={{ background: '#e0f2fe', color: '#0284c7' }}>
              <Video size={24} />
            </div>
            <div className="jas-hstat-info">
              <span className="jas-hstat-val">{totalCount}</span>
              <span className="jas-hstat-lbl">Total Interviews</span>
            </div>
          </div>
          <div className="jas-hstat-card" style={{ background: '#f5f3ff', borderColor: '#ede9fe' }}>
            <div className="jas-hstat-icon" style={{ background: '#ede9fe', color: '#7c3aed' }}>
              <Bot size={24} />
            </div>
            <div className="jas-hstat-info">
              <span className="jas-hstat-val">{aiInterviews.length}</span>
              <span className="jas-hstat-lbl">AI Interview</span>
            </div>
          </div>
          <div className="jas-hstat-card" style={{ background: '#fffbeb', borderColor: '#fef3c7' }}>
            <div className="jas-hstat-icon" style={{ background: '#fef3c7', color: '#d97706' }}>
              <Calendar size={24} />
            </div>
            <div className="jas-hstat-info">
              <span className="jas-hstat-val">{manualInterviews.length}</span>
              <span className="jas-hstat-lbl">Manual Interview</span>
            </div>
          </div>
        </div>
      </section>

      {/* ── FILTERS BAR ── */}
      <div className="jas-filters-bar">
        <div className="jas-tabs">
          <button
            className={`jas-tab ${filter === "ai" ? "active" : ""}`}
            onClick={() => setFilter("ai")}
          >
            AI Interview ({aiInterviews.length})
          </button>
          <button
            className={`jas-tab ${filter === "manual" ? "active" : ""}`}
            onClick={() => setFilter("manual")}
          >
            Manual Interview ({manualInterviews.length})
          </button>
        </div>
        <div className="jas-filters-right">
          <div className="jas-search-box">
            <Search size={16} color="#94a3b8" />
            <input
              placeholder="Search interviews..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* ── CARDS GRID OR EMPTY STATE ── */}
      {filtered.length === 0 ? (
        <div className="jas-empty-card">
          <EmptyState
            icon={filter === "manual" ? Calendar : Bot}
            title={filter === "manual" ? "No manual interviews scheduled" : "No AI interviews found"}
            description={
              filter === "manual"
                ? "You don't have any recruiter-scheduled manual interviews right now."
                : "You don't have any AI interviews matching your search. When recruiters invite you to an AI interview, it will appear here."
            }
          />
        </div>
      ) : (
        <div className="jas-grid">
          {filtered.map((item) => {
            const techIcon = getTechIcon(item.jobTitle || "");

            if (item.kind === "manual") {
              const statusUpper = item.status || "SCHEDULED";
              let pillBg = "#eff6ff";
              let pillColor = "#2563eb";
              let pillLabel = "Scheduled";
              if (statusUpper === "COMPLETED") {
                pillBg = "#dcfce3";
                pillColor = "#059669";
                pillLabel = "Completed";
              } else if (statusUpper === "RESCHEDULED") {
                pillBg = "#fef3c7";
                pillColor = "#d97706";
                pillLabel = "Rescheduled";
              } else if (statusUpper === "CANCELLED") {
                pillBg = "#fee2e2";
                pillColor = "#dc2626";
                pillLabel = "Cancelled";
              }

              const ModeIcon = item.interviewType === "phone" ? Phone : item.interviewType === "in_person" ? MapPin : Video;
              const joinUrl = normalizeExternalUrl(item.meetingLink);

              return (
                <article key={item.id} className="jas-card">
                  <div className="jas-card-top">
                    <div
                      className="jas-card-icon-box"
                      style={{ background: techIcon.bg }}
                    >
                      <img
                        src={techIcon.img}
                        alt={item.jobTitle}
                        style={{ width: '22px', height: '22px', objectFit: 'contain' }}
                      />
                    </div>
                    <div className="jas-status-wrap">
                      <span className="jas-status-pill" style={{ background: pillBg, color: pillColor }}>
                        {pillLabel}
                      </span>
                      <button className="jas-menu-btn" title="Options">
                        <MoreVertical size={18} />
                      </button>
                    </div>
                  </div>

                  <div className="jas-card-body">
                    <h3 className="jas-job-title">{item.jobTitle}</h3>
                    <p className="jas-job-role">{item.jobRole}</p>
                    <p className="jas-job-co">
                      <Building2 size={14} /> {item.companyName}
                    </p>
                    {item.notes && (
                      <p style={{ fontSize: '12.5px', color: '#64748b', marginTop: '6px', lineHeight: 1.4 }}>
                        {item.notes}
                      </p>
                    )}
                  </div>

                  <div className="jas-scores">
                    <div className="jas-score-col">
                      <span className="jas-score-lbl"><Calendar size={14} color="#2563eb" /> Schedule</span>
                      <span className="jas-score-val" style={{ fontSize: '12.5px' }}>{formatScheduledDate(item.scheduledAt)}</span>
                    </div>
                    <div className="jas-score-col">
                      <span className="jas-score-lbl"><ModeIcon size={14} color="#7c3aed" /> Mode</span>
                      <span className="jas-score-val" style={{ fontSize: '12.5px' }}>{formatInterviewType(item.interviewType)}</span>
                    </div>
                    <div className="jas-score-col">
                      <span className="jas-score-lbl"><Star size={14} color="#10b981" /> {item.recruiterFeedback ? "Outcome" : "Match"}</span>
                      <span className="jas-score-val" style={{ fontSize: '12.5px' }}>
                        {item.recruiterFeedback || `${item.matchScore}%`}
                      </span>
                    </div>
                  </div>

                  <div className="jas-card-footer">
                    {joinUrl && !["CANCELLED", "COMPLETED"].includes(statusUpper) ? (
                      <a
                        href={joinUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="jas-action-btn"
                        style={{ background: "linear-gradient(90deg, #2563eb 0%, #4f46e5 100%)", color: "#ffffff", textDecoration: "none" }}
                      >
                        <Video size={16} /> Join Interview <ExternalLink size={14} />
                      </a>
                    ) : (
                      <Link
                        to="/apply-jobs/my-applications"
                        className="jas-action-btn"
                        style={{
                          background: "#ffffff",
                          border: "1px solid #cbd5e1",
                          color: "#334155",
                          textDecoration: "none"
                        }}
                      >
                        View Application <ArrowRight size={14} />
                      </Link>
                    )}
                  </div>
                </article>
              );
            }

            const isCompleted = item.status === "completed";

            // Status pill styling
            let pillBg = "#fef3c7";
            let pillColor = "#d97706";
            let pillLabel = "Pending";

            if (isCompleted) {
              pillBg = "#dcfce3";
              pillColor = "#059669";
              pillLabel = "Completed";
            }

            return (
              <article key={item.id} className="jas-card">
                {/* TOP */}
                <div className="jas-card-top">
                  <div
                    className="jas-card-icon-box"
                    style={{ background: techIcon.bg }}
                  >
                    {techIcon.img ? (
                      <img
                        src={techIcon.img}
                        alt={item.jobTitle}
                        style={{ width: '22px', height: '22px', objectFit: 'contain' }}
                      />
                    ) : (
                      techIcon.text
                    )}
                  </div>
                  <div className="jas-status-wrap">
                    <span className="jas-status-pill" style={{ background: pillBg, color: pillColor }}>
                      {pillLabel}
                    </span>
                    <button className="jas-menu-btn" title="Options">
                      <MoreVertical size={18} />
                    </button>
                  </div>
                </div>

                {/* BODY */}
                <div className="jas-card-body">
                  <h3 className="jas-job-title">{item.jobTitle}</h3>
                  <p className="jas-job-role">{item.jobRole}</p>
                  <p className="jas-job-co">
                    <Building2 size={14} /> {item.companyName}
                  </p>
                </div>

                {/* SCORES OR STATS */}
                {isCompleted ? (
                  <div className="jas-scores">
                    <div className="jas-score-col">
                      <span className="jas-score-lbl"><Trophy size={14} color="#eab308" /> Overall</span>
                      <span className="jas-score-val">{item.score}%</span>
                    </div>
                    <div className="jas-score-col">
                      <span className="jas-score-lbl"><Star size={14} color="#8b5cf6" /> Match</span>
                      <span className="jas-score-val">{item.matchScore}%</span>
                    </div>
                    <div className="jas-score-col">
                      <span className="jas-score-lbl"><Sparkles size={14} color="#10b981" /> Questions</span>
                      <span className="jas-score-val">{item.questionsCount} Qs</span>
                    </div>
                  </div>
                ) : item.isAIInterviewReady ? (
                  <div className="jas-scores">
                    <div className="jas-score-col">
                      <span className="jas-score-lbl"><Star size={14} color="#8b5cf6" /> Match</span>
                      <span className="jas-score-val">{item.matchScore}%</span>
                    </div>
                    <div className="jas-score-col">
                      <span className="jas-score-lbl"><Sparkles size={14} color="#10b981" /> Questions</span>
                      <span className="jas-score-val">{item.questionsCount} Qs</span>
                    </div>
                    <div className="jas-score-col">
                      <span className="jas-score-lbl"><Clock size={14} color="#0284c7" /> Format</span>
                      <span className="jas-score-val">AI Voice</span>
                    </div>
                  </div>
                ) : (
                  <div className="jas-scores">
                    <div className="jas-score-col">
                      <span className="jas-score-lbl"><Star size={14} color="#8b5cf6" /> Match</span>
                      <span className="jas-score-val">{item.matchScore}%</span>
                    </div>
                    <div className="jas-score-col">
                      <span className="jas-score-lbl"><Clock size={14} color="#0284c7" /> Stage</span>
                      <span className="jas-score-val">Interview</span>
                    </div>
                    <div className="jas-score-col">
                      <span className="jas-score-lbl"><Sparkles size={14} color="#10b981" /> Mode</span>
                      <span className="jas-score-val">Scheduled</span>
                    </div>
                  </div>
                )}

                {/* FOOTER CTA */}
                <div className="jas-card-footer">
                  {isCompleted ? (
                    <button
                      type="button"
                      className="jas-action-btn jas-btn-result"
                      onClick={() => handleViewResult(item)}
                    >
                      <BarChart2 size={16} /> View Result
                    </button>
                  ) : item.isAIInterviewReady ? (
                    <button
                      type="button"
                      className="jas-action-btn"
                      style={{ background: "linear-gradient(90deg, #7c3aed 0%, #6366f1 100%)", color: "#ffffff" }}
                      onClick={() => handleStartAIInterview(item)}
                    >
                      <Bot size={16} /> Start AI Interview <ArrowRight size={14} />
                    </button>
                  ) : (
                    <Link
                      to="/apply-jobs/browse"
                      className="jas-action-btn"
                      style={{
                        background: "#ffffff",
                        border: "1px solid #cbd5e1",
                        color: "#334155"
                      }}
                    >
                      View Job Details <ArrowRight size={14} />
                    </Link>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}