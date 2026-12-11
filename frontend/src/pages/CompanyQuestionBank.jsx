import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft, Search, Code2, ListChecks, BookOpen, CheckCircle2,
  Bookmark, ArrowRight, LayoutGrid, RefreshCcw, Filter, Play,
  ChevronLeft, ChevronRight, X, AlertCircle, Sparkles
} from "lucide-react";
import { getCompanyBySlug } from "@/data/companyPrep/companies";
import {
  computeBankStats,
  getBookmarkedIds,
  getSolvedIds,
  toggleBookmarkQuestion,
} from "@/data/companyPrep/progress";
import qapi from "@/utils/qapi";
import Loader from "@/components/Loader";
import "@/styles/CompanyPrep.css";
import "@/styles/CompanyQuestionBankNew.css";

const ITEMS_PER_PAGE = 15;

const TYPE_META = {
  coding: { label: "Coding", cta: "Solve Coding", icon: Code2, className: "cp-chip-coding" },
  mcq: { label: "MCQ", cta: "Attempt MCQ", icon: ListChecks, className: "cp-chip-mcq" },
  theory: { label: "Theory", cta: "Read Answer", icon: BookOpen, className: "cp-chip-theory" },
};

const DIFF_ORDER = { Easy: 1, Medium: 2, Hard: 3 };

function getQuestionPreview(item) {
  if (!item) return "";
  if (item.type === "coding" && item.statement) {
    return item.statement;
  }
  if (item.type === "theory" && item.prompt) {
    return item.prompt;
  }
  if (item.type === "mcq") {
    const count = Array.isArray(item.options) ? item.options.length : 4;
    return `${count} multiple-choice options${item.topic ? ` · Topic: ${item.topic}` : ""}`;
  }
  return item.description || "";
}

function buildPageRange(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages = [1];
  if (current > 3) pages.push("...");
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let i = start; i <= end; i += 1) pages.push(i);
  if (current < total - 2) pages.push("...");
  pages.push(total);
  return pages;
}

export default function CompanyQuestionBank() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const company = getCompanyBySlug(slug);

  const [questionsData, setQuestionsData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState("");
  const [solvedIds] = useState(() => getSolvedIds(slug));
  const [bookmarkedIds, setBookmarkedIds] = useState(() => getBookmarkedIds(slug));

  const [type, setType] = useState("all");
  const [difficulty, setDifficulty] = useState("all");
  const [status, setStatus] = useState("all");
  const [selectedTopic, setSelectedTopic] = useState("all");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("default");
  const [currentPage, setCurrentPage] = useState(1);
  const [showAllTopics, setShowAllTopics] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const loadQuestions = useCallback(async () => {
    if (!slug) return;
    setLoading(true);
    setFetchError("");
    try {
      const res = await qapi.get(`/company-prep?company=${encodeURIComponent(slug)}`);
      const list = Array.isArray(res.data) ? res.data : [];
      setQuestionsData(list);
    } catch (err) {
      setFetchError(
        err.response?.data?.message ||
          "Could not load questions from Qbackend. Please ensure Qbackend server is running."
      );
      setQuestionsData([]);
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    setBookmarkedIds(getBookmarkedIds(slug));
    setType("all");
    setDifficulty("all");
    setStatus("all");
    setSelectedTopic("all");
    setSearch("");
    setSortBy("default");
    setCurrentPage(1);
    loadQuestions();
  }, [slug, loadQuestions]);

  const solvedSet = useMemo(() => new Set(solvedIds.map(String)), [solvedIds]);
  const bookmarkedSet = useMemo(() => new Set(bookmarkedIds.map(String)), [bookmarkedIds]);

  const stats = useMemo(
    () => computeBankStats(questionsData, solvedIds),
    [questionsData, solvedIds]
  );

  const topicOptions = useMemo(() => {
    const map = new Map();
    for (const q of questionsData) {
      const t = (q.topic || "").trim();
      if (!t) continue;
      map.set(t, (map.get(t) || 0) + 1);
    }
    return Array.from(map.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [questionsData]);

  const filteredQuestions = useMemo(() => {
    const query = search.trim().toLowerCase();
    const list = questionsData.filter((item) => {
      if (type !== "all" && item.type !== type) return false;
      if (
        difficulty !== "all" &&
        String(item.difficulty || "").toLowerCase() !== difficulty.toLowerCase()
      ) {
        return false;
      }
      if (selectedTopic !== "all" && (item.topic || "").trim() !== selectedTopic) {
        return false;
      }

      const qId = String(item.id || item._id);
      const isSolved = solvedSet.has(qId);
      const isSaved = bookmarkedSet.has(qId);

      if (status === "solved" && !isSolved) return false;
      if (status === "unsolved" && isSolved) return false;
      if (status === "saved" && !isSaved) return false;

      if (query) {
        const haystack = `${item.title || ""} ${item.topic || ""} ${item.statement || ""} ${item.prompt || ""}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });

    if (sortBy === "easy-first") {
      return [...list].sort(
        (a, b) => (DIFF_ORDER[a.difficulty] || 9) - (DIFF_ORDER[b.difficulty] || 9)
      );
    }
    if (sortBy === "hard-first") {
      return [...list].sort(
        (a, b) => (DIFF_ORDER[b.difficulty] || 0) - (DIFF_ORDER[a.difficulty] || 0)
      );
    }
    if (sortBy === "unsolved-first") {
      return [...list].sort((a, b) => {
        const aSolved = solvedSet.has(String(a.id || a._id)) ? 1 : 0;
        const bSolved = solvedSet.has(String(b.id || b._id)) ? 1 : 0;
        return aSolved - bSolved;
      });
    }
    return list;
  }, [
    questionsData,
    type,
    difficulty,
    selectedTopic,
    status,
    search,
    sortBy,
    solvedSet,
    bookmarkedSet,
  ]);

  useEffect(() => {
    setCurrentPage(1);
  }, [type, difficulty, selectedTopic, status, search, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredQuestions.length / ITEMS_PER_PAGE));

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  const paginatedQuestions = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredQuestions.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredQuestions, currentPage]);

  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (type !== "all") count += 1;
    if (difficulty !== "all") count += 1;
    if (status !== "all") count += 1;
    if (selectedTopic !== "all") count += 1;
    if (search.trim()) count += 1;
    return count;
  }, [type, difficulty, status, selectedTopic, search]);

  const resetFilters = () => {
    setType("all");
    setDifficulty("all");
    setStatus("all");
    setSelectedTopic("all");
    setSearch("");
    setSortBy("default");
  };

  const openQuestion = (item) => {
    const qId = item.id || item._id;
    if (item.type === "coding") {
      navigate(`/coding-exam/${qId}?source=company&company=${slug}`);
    } else {
      navigate(`/company-prep/${slug}/${qId}`);
    }
  };

  const handleContinuePractice = () => {
    const pool = filteredQuestions.length > 0 ? filteredQuestions : questionsData;
    const nextUnsolved = pool.find((q) => !solvedSet.has(String(q.id || q._id)));
    const target = nextUnsolved || pool[0];
    if (target) openQuestion(target);
  };

  const handleToggleBookmark = (e, qId) => {
    e.stopPropagation();
    const updated = toggleBookmarkQuestion(slug, qId);
    setBookmarkedIds(updated);
  };

  const handlePageChange = (page) => {
    if (page < 1 || page > totalPages || page === currentPage) return;
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (!company) {
    return (
      <div className="cp-page cp-new-design">
        <div className="cp-top-bar">
          <button type="button" className="cp-back-btn-light" onClick={() => navigate("/company-prep")}>
            <ArrowLeft size={16} /> Back to Companies
          </button>
        </div>
        <div className="cpq-error-box">
          <AlertCircle size={28} />
          <h3>Company not found</h3>
          <p>The requested company interview bank does not exist.</p>
        </div>
      </div>
    );
  }

  if (loading) return <Loader />;

  const startItem = filteredQuestions.length === 0 ? 0 : (currentPage - 1) * ITEMS_PER_PAGE + 1;
  const endItem = Math.min(currentPage * ITEMS_PER_PAGE, filteredQuestions.length);
  const visibleTopics = showAllTopics ? topicOptions : topicOptions.slice(0, 8);

  return (
    <div className="cp-page cp-new-design">
      {/* ── TOP NAVIGATION BAR ── */}
      <div className="cp-top-bar cpq-topbar">
        <div className="cpq-topbar-left">
          <button type="button" className="cp-back-btn-light" onClick={() => navigate("/company-prep")}>
            <ArrowLeft size={16} /> All Companies
          </button>
          <span className="cpq-breadcrumb">
            Company Prep / <strong>{company.name}</strong>
          </span>
        </div>
        <div className="cpq-solved-pill">
          <CheckCircle2 size={15} />
          <span>{stats.solved} / {stats.total} Solved</span>
        </div>
      </div>

      {/* ── HERO + PROGRESS SUMMARY BANNER ── */}
      <section className="cpq-banner">
        <div className="cpq-banner-main">
          <div className="cpq-banner-title-row">
            <div className="cp-logo-float-new">
              <img src={company.logo} alt={company.name} />
            </div>
            <div>
              <span className="cpq-banner-kicker">
                <Sparkles size={12} /> Dynamic QBank · {stats.total} Questions
              </span>
              <h1 className="cp-hero-title">
                <span className="cp-hero-company-name">{company.name}</span> Interview Prep
              </h1>
            </div>
          </div>

          <p className="cpq-banner-desc">
            Practice real {company.name} coding challenges, objective MCQs, and theory questions organized by difficulty and topic.
          </p>

          <div className="cpq-category-pills">
            <button
              type="button"
              className={`cpq-cat-pill coding ${type === "coding" ? "active" : ""}`}
              onClick={() => setType(type === "coding" ? "all" : "coding")}
            >
              <Code2 size={15} />
              <span>Coding</span>
              <strong>{stats.solvedByType.coding}/{stats.byType.coding}</strong>
            </button>
            <button
              type="button"
              className={`cpq-cat-pill mcq ${type === "mcq" ? "active" : ""}`}
              onClick={() => setType(type === "mcq" ? "all" : "mcq")}
            >
              <ListChecks size={15} />
              <span>Objective MCQ</span>
              <strong>{stats.solvedByType.mcq}/{stats.byType.mcq}</strong>
            </button>
            <button
              type="button"
              className={`cpq-cat-pill theory ${type === "theory" ? "active" : ""}`}
              onClick={() => setType(type === "theory" ? "all" : "theory")}
            >
              <BookOpen size={15} />
              <span>Theory</span>
              <strong>{stats.solvedByType.theory}/{stats.byType.theory}</strong>
            </button>
          </div>
        </div>

        <div className="cpq-banner-progress">
          <div className="cpq-progress-top">
            <div className="cp-radial-chart-new">
              <svg viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="40" className="cp-radial-bg" />
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  className="cp-radial-fill"
                  style={{ strokeDashoffset: 251 - (251 * stats.progress) / 100 }}
                />
              </svg>
              <div className="cp-radial-text-new">
                <strong>{stats.progress}%</strong>
                <span>Solved</span>
              </div>
            </div>

            <div className="cpq-progress-breakdown">
              <div className="cpq-breakdown-row">
                <span className="cp-dot cp-dot-coding" />
                <span>Coding</span>
                <strong>{stats.solvedByType.coding}/{stats.byType.coding}</strong>
              </div>
              <div className="cpq-breakdown-row">
                <span className="cp-dot cp-dot-mcq" />
                <span>MCQ</span>
                <strong>{stats.solvedByType.mcq}/{stats.byType.mcq}</strong>
              </div>
              <div className="cpq-breakdown-row">
                <span className="cp-dot cp-dot-theory" />
                <span>Theory</span>
                <strong>{stats.solvedByType.theory}/{stats.byType.theory}</strong>
              </div>
            </div>
          </div>

          <div className="cpq-banner-actions">
            <button
              type="button"
              className="cp-btn-continue-main"
              onClick={handleContinuePractice}
              disabled={questionsData.length === 0}
            >
              <Play size={15} />
              <span>{stats.solved > 0 ? "Continue Practice" : "Start Practicing"}</span>
            </button>
            <button
              type="button"
              className="cpq-btn-mock"
              onClick={() => navigate("/interview")}
            >
              Mock Interview
            </button>
          </div>
        </div>
      </section>

      {fetchError ? (
        <div className="cpq-error-box">
          <AlertCircle size={28} />
          <h3>Unable to load {company.name} questions</h3>
          <p>{fetchError}</p>
          <button type="button" className="cp-btn-solve" onClick={loadQuestions}>
            <RefreshCcw size={15} /> Retry Connection
          </button>
        </div>
      ) : (
        <div className="cpq-layout-2col">
          {/* ── LEFT FILTERS SIDEBAR ── */}
          <aside className={`cp-sidebar cpq-sidebar ${mobileFiltersOpen ? "open" : ""}`}>
            <div className="cp-sidebar-header cpq-sidebar-head">
              <h3>Filters</h3>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                {activeFiltersCount > 0 && (
                  <button type="button" className="cp-btn-reset" onClick={resetFilters}>
                    <RefreshCcw size={13} /> Reset ({activeFiltersCount})
                  </button>
                )}
                <button
                  type="button"
                  className="cpq-close-filters"
                  onClick={() => setMobileFiltersOpen(false)}
                  aria-label="Close filters"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            <div className="cp-filter-section">
              <h4>Question Type</h4>
              <div className="cp-radio-list">
                <label className={`cp-type-radio ${type === "all" ? "active" : ""}`}>
                  <input type="radio" name="type" checked={type === "all"} onChange={() => setType("all")} />
                  <span className="cp-type-icon all-icon"><LayoutGrid size={14} /></span>
                  All Questions
                  <span className="cp-count">{stats.total}</span>
                </label>
                <label className={`cp-type-radio ${type === "coding" ? "active" : ""}`}>
                  <input type="radio" name="type" checked={type === "coding"} onChange={() => setType("coding")} />
                  <span className="cp-type-icon coding-icon"><Code2 size={14} /></span>
                  Coding
                  <span className="cp-count">{stats.byType.coding}</span>
                </label>
                <label className={`cp-type-radio ${type === "mcq" ? "active" : ""}`}>
                  <input type="radio" name="type" checked={type === "mcq"} onChange={() => setType("mcq")} />
                  <span className="cp-type-icon mcq-icon"><ListChecks size={14} /></span>
                  Objective (MCQ)
                  <span className="cp-count">{stats.byType.mcq}</span>
                </label>
                <label className={`cp-type-radio ${type === "theory" ? "active" : ""}`}>
                  <input type="radio" name="type" checked={type === "theory"} onChange={() => setType("theory")} />
                  <span className="cp-type-icon theory-icon"><BookOpen size={14} /></span>
                  Theory
                  <span className="cp-count">{stats.byType.theory}</span>
                </label>
              </div>
            </div>

            <div className="cp-filter-section">
              <h4>Difficulty</h4>
              <div className="cpq-pill-group">
                {["all", "Easy", "Medium", "Hard"].map((d) => (
                  <button
                    key={d}
                    type="button"
                    className={`cpq-filter-pill ${difficulty === d ? "active" : ""}`}
                    onClick={() => setDifficulty(d)}
                  >
                    <span>{d === "all" ? "All" : d}</span>
                    <small>{d === "all" ? stats.total : stats.byDiff[d] || 0}</small>
                  </button>
                ))}
              </div>
            </div>

            <div className="cp-filter-section">
              <h4>Progress Status</h4>
              <div className="cpq-pill-group">
                {[
                  { key: "all", label: "All", count: stats.total },
                  { key: "unsolved", label: "Unsolved", count: Math.max(0, stats.total - stats.solved) },
                  { key: "solved", label: "Solved", count: stats.solved },
                  { key: "saved", label: "Saved", count: bookmarkedIds.length },
                ].map((s) => (
                  <button
                    key={s.key}
                    type="button"
                    className={`cpq-filter-pill ${status === s.key ? "active" : ""}`}
                    onClick={() => setStatus(s.key)}
                  >
                    <span>{s.label}</span>
                    <small>{s.count}</small>
                  </button>
                ))}
              </div>
            </div>

            {topicOptions.length > 0 && (
              <div className="cp-filter-section">
                <h4>Topics ({topicOptions.length})</h4>
                <div className="cpq-topic-chips">
                  <button
                    type="button"
                    className={`cpq-topic-chip ${selectedTopic === "all" ? "active" : ""}`}
                    onClick={() => setSelectedTopic("all")}
                  >
                    All Topics
                  </button>
                  {visibleTopics.map((topicItem) => (
                    <button
                      key={topicItem.name}
                      type="button"
                      className={`cpq-topic-chip ${selectedTopic === topicItem.name ? "active" : ""}`}
                      onClick={() =>
                        setSelectedTopic(selectedTopic === topicItem.name ? "all" : topicItem.name)
                      }
                    >
                      <span>{topicItem.name}</span>
                      <small>{topicItem.count}</small>
                    </button>
                  ))}
                </div>
                {topicOptions.length > 8 && (
                  <button
                    type="button"
                    className="cpq-show-more-topics"
                    onClick={() => setShowAllTopics((prev) => !prev)}
                  >
                    {showAllTopics ? "Show fewer topics" : `Show all ${topicOptions.length} topics`}
                  </button>
                )}
              </div>
            )}
          </aside>

          {/* ── MAIN QUESTIONS AREA ── */}
          <main className="cp-content cpq-main">
            {/* Search + Mobile Filter Trigger */}
            <div className="cpq-search-row">
              <div className="cpq-search-box">
                <Search size={16} className="cpq-search-ico" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={`Search ${company.name} questions, topics, keywords...`}
                />
                {search && (
                  <button
                    type="button"
                    className="cpq-search-clear"
                    onClick={() => setSearch("")}
                    aria-label="Clear search"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              <button
                type="button"
                className={`cpq-mobile-filter-btn ${mobileFiltersOpen ? "active" : ""}`}
                onClick={() => setMobileFiltersOpen((prev) => !prev)}
              >
                <Filter size={15} />
                <span>Filters{activeFiltersCount > 0 ? ` (${activeFiltersCount})` : ""}</span>
              </button>
            </div>

            {/* Tabs & Sort Toolbar */}
            <div className="cp-tabs-toolbar cpq-toolbar">
              <div className="cp-q-tabs cpq-tabs-scroll">
                <button type="button" className={type === "all" ? "active" : ""} onClick={() => setType("all")}>
                  <LayoutGrid size={14} /> All ({stats.total})
                </button>
                <button type="button" className={type === "coding" ? "active" : ""} onClick={() => setType("coding")}>
                  <Code2 size={14} /> Coding ({stats.byType.coding})
                </button>
                <button type="button" className={type === "mcq" ? "active" : ""} onClick={() => setType("mcq")}>
                  <ListChecks size={14} /> MCQ ({stats.byType.mcq})
                </button>
                <button type="button" className={type === "theory" ? "active" : ""} onClick={() => setType("theory")}>
                  <BookOpen size={14} /> Theory ({stats.byType.theory})
                </button>
              </div>

              <div className="cpq-toolbar-right">
                <span className="cpq-results-count">
                  {filteredQuestions.length === 0
                    ? "0 questions"
                    : `${startItem}–${endItem} of ${filteredQuestions.length}`}
                </span>
                <select
                  className="cpq-sort-select"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  aria-label="Sort questions"
                >
                  <option value="default">Sort: Default Order</option>
                  <option value="easy-first">Difficulty: Easy → Hard</option>
                  <option value="hard-first">Difficulty: Hard → Easy</option>
                  <option value="unsolved-first">Status: Unsolved First</option>
                </select>
              </div>
            </div>

            {/* Question List */}
            {paginatedQuestions.length === 0 ? (
              <div className="cpq-empty-state">
                <Search size={28} />
                <h4>No matching questions</h4>
                <p>Try clearing some filters or searching with a different keyword.</p>
                {activeFiltersCount > 0 && (
                  <button type="button" className="cp-btn-solve" onClick={resetFilters}>
                    Reset Filters
                  </button>
                )}
              </div>
            ) : (
              <div className="cpq-list">
                {paginatedQuestions.map((item, idx) => {
                  const meta = TYPE_META[item.type] || TYPE_META.theory;
                  const Icon = meta.icon;
                  const qId = String(item.id || item._id);
                  const isSolved = solvedSet.has(qId);
                  const isSaved = bookmarkedSet.has(qId);
                  const diffClass = String(item.difficulty || "Medium").toLowerCase();
                  const preview = getQuestionPreview(item);
                  const rowNum = (currentPage - 1) * ITEMS_PER_PAGE + idx + 1;

                  return (
                    <article
                      key={qId}
                      className={`cpq-card ${isSolved ? "solved" : ""}`}
                      onClick={() => openQuestion(item)}
                    >
                      <div className={`cp-q-icon-col ${meta.className}`}>
                        <Icon size={20} />
                      </div>

                      <div className="cpq-card-body">
                        <div className="cpq-card-meta-top">
                          <span className="cpq-num">#{rowNum}</span>
                          <span className={`cpq-type-badge ${item.type}`}>{meta.label}</span>
                          <span className={`cpq-diff-badge ${diffClass}`}>
                            {item.difficulty || "Medium"}
                          </span>
                          {item.topic && <span className="cpq-topic-pill">{item.topic}</span>}
                          {isSolved && (
                            <span className="cpq-solved-badge">
                              <CheckCircle2 size={12} /> Solved
                            </span>
                          )}
                        </div>

                        <h4 className="cpq-card-title">{item.title}</h4>
                        {preview && <p className="cpq-card-preview">{preview}</p>}
                      </div>

                      <div className="cpq-card-actions">
                        <button
                          type="button"
                          className={`cp-btn-bookmark ${isSaved ? "saved" : ""}`}
                          onClick={(e) => handleToggleBookmark(e, qId)}
                          title={isSaved ? "Remove bookmark" : "Save question"}
                          aria-label={isSaved ? "Remove bookmark" : "Save question"}
                        >
                          <Bookmark size={17} fill={isSaved ? "currentColor" : "none"} />
                        </button>
                        <button
                          type="button"
                          className={`cp-btn-solve ${
                            item.type === "mcq"
                              ? "btn-mcq"
                              : item.type === "theory"
                                ? "btn-theory"
                                : ""
                          }`}
                          onClick={(e) => {
                            e.stopPropagation();
                            openQuestion(item);
                          }}
                        >
                          <span>{isSolved ? "Review" : meta.cta}</span>
                          <ArrowRight size={14} />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="cpq-pagination-wrap">
                <span className="cpq-pagination-info">
                  Showing {startItem}–{endItem} of {filteredQuestions.length} questions
                </span>
                <div className="cpq-pagination" role="navigation" aria-label="Questions pagination">
                  <button
                    type="button"
                    className="cpq-page-btn"
                    disabled={currentPage === 1}
                    onClick={() => handlePageChange(currentPage - 1)}
                  >
                    <ChevronLeft size={16} /> Prev
                  </button>
                  {buildPageRange(currentPage, totalPages).map((entry, idx) =>
                    entry === "..." ? (
                      <span key={`dots-${idx}`} className="cpq-page-dots">…</span>
                    ) : (
                      <button
                        key={entry}
                        type="button"
                        className={`cpq-page-num ${currentPage === entry ? "active" : ""}`}
                        onClick={() => handlePageChange(entry)}
                      >
                        {entry}
                      </button>
                    )
                  )}
                  <button
                    type="button"
                    className="cpq-page-btn"
                    disabled={currentPage === totalPages}
                    onClick={() => handlePageChange(currentPage + 1)}
                  >
                    Next <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            )}
          </main>
        </div>
      )}
    </div>
  );
}
