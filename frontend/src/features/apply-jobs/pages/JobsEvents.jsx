import React, { useEffect, useMemo, useState } from "react";
import {
  CalendarDays, MapPin, Building2, Briefcase, Clock, Search,
  Users, Sparkles, CheckCircle2, ArrowRight, Loader2, ExternalLink,
  ChevronLeft, ChevronRight
} from "lucide-react";
import { getEvents, toggleEventRegistration } from "../services/candidateJobsAPI";
import Loader from "@/components/Loader";
import EmptyState from "@/components/EmptyState";
import notify from "@/utils/notify";
import "../styles/JobsEvents.css";

const ITEMS_PER_PAGE = 10;

const TYPE_TABS = [
  { key: "all", label: "All Events" },
  { key: "Virtual Fair", label: "Virtual Fair" },
  { key: "Walk-in", label: "Walk-in" },
  { key: "Campus", label: "Campus" },
  { key: "Hackathon", label: "Hackathon" },
  { key: "Webinar", label: "Webinar" },
  { key: "Workshop", label: "Workshop" },
  { key: "registered", label: "Registered" },
];

const normalizeExternalUrl = (url) => {
  if (!url) return "";
  const trimmed = String(url).trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
};

export default function JobsEvents() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState("all");
  const [modeFilter, setModeFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [togglingId, setTogglingId] = useState(null);

  useEffect(() => {
    setLoading(true);
    getEvents()
      .then((data) => {
        setEvents(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        notify.error("Could not load hiring events");
        setEvents([]);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleRegisterClick = async (ev, e) => {
    e?.stopPropagation();
    const eventId = ev?._id || ev?.id;
    if (!eventId) return;

    const externalUrl = normalizeExternalUrl(ev.meetingOrPassUrl);
    const isAlreadyRegistered = Boolean(ev.registered);

    if (externalUrl) {
      window.open(externalUrl, "_blank", "noopener,noreferrer");
      if (isAlreadyRegistered) return;
    }

    setTogglingId(eventId);
    try {
      const res = await toggleEventRegistration(
        eventId,
        externalUrl ? { action: "register" } : {}
      );
      const isReg = Boolean(res?.registered);
      const count = res?.registrationsCount;

      setEvents((prev) =>
        prev.map((item) =>
          (item._id || item.id) === eventId
            ? {
                ...item,
                registered: isReg,
                registrationsCount: typeof count === "number" ? count : item.registrationsCount,
              }
            : item
        )
      );
    } catch (err) {
      if (!externalUrl) {
        notify.error(err.response?.data?.message || "Could not update registration");
      }
    } finally {
      setTogglingId(null);
    }
  };

  const liveCount = useMemo(() => events.filter((e) => e.isLive).length, [events]);
  const registeredCount = useMemo(() => events.filter((e) => e.registered).length, [events]);

  const filteredEvents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return events.filter((ev) => {
      if (typeFilter === "registered" && !ev.registered) return false;
      if (typeFilter !== "all" && typeFilter !== "registered" && ev.type !== typeFilter) return false;
      if (modeFilter !== "all" && ev.mode !== modeFilter) return false;
      if (q) {
        const inTitle = ev.title?.toLowerCase().includes(q);
        const inLoc = (ev.location || ev.loc || "").toLowerCase().includes(q);
        const inOrg = ev.organizer?.toLowerCase().includes(q);
        const inDesc = ev.description?.toLowerCase().includes(q);
        const inTags = (ev.tags || []).some((t) => t.toLowerCase().includes(q));
        if (!inTitle && !inLoc && !inOrg && !inDesc && !inTags) return false;
      }
      return true;
    });
  }, [events, typeFilter, modeFilter, search]);

  useEffect(() => {
    setCurrentPage(1);
  }, [typeFilter, modeFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filteredEvents.length / ITEMS_PER_PAGE));

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedEvents = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredEvents.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredEvents, currentPage]);

  const handlePageChange = (page) => {
    if (page < 1 || page > totalPages || page === currentPage) return;
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (loading) return <Loader />;

  const startIndex = filteredEvents.length === 0 ? 0 : (currentPage - 1) * ITEMS_PER_PAGE + 1;
  const endIndex = Math.min(currentPage * ITEMS_PER_PAGE, filteredEvents.length);

  return (
    <div className="jev-root">
      {/* ── HERO BANNER (Matches Interviews page layout) ── */}
      <section className="jev-hero">
        <div className="jev-hero-left">
          <div className="jev-hero-icon">
            <CalendarDays size={22} />
          </div>
          <div className="jev-hero-text">
            <h1>Hiring Events &amp; Drives</h1>
            <p>
              Discover live virtual job fairs, campus placement drives, walk-ins, and skill hackathons.
            </p>
          </div>
        </div>

        <div className="jev-hero-stats">
          <div className="jev-stat-card jev-stat--blue">
            <div className="jev-stat-icon"><CalendarDays size={22} /></div>
            <div className="jev-stat-info">
              <span className="jev-stat-val">{events.length}</span>
              <span className="jev-stat-lbl">Total Events</span>
            </div>
          </div>
          <div className="jev-stat-card jev-stat--emerald">
            <div className="jev-stat-icon"><Sparkles size={22} /></div>
            <div className="jev-stat-info">
              <span className="jev-stat-val">{liveCount}</span>
              <span className="jev-stat-lbl">Live Now</span>
            </div>
          </div>
          <div className="jev-stat-card jev-stat--violet">
            <div className="jev-stat-icon"><CheckCircle2 size={22} /></div>
            <div className="jev-stat-info">
              <span className="jev-stat-val">{registeredCount}</span>
              <span className="jev-stat-lbl">Registered</span>
            </div>
          </div>
        </div>
      </section>

      {/* ── FILTERS & SEARCH ── */}
      <div className="jev-controls">
        <div className="jev-tabs" role="tablist" aria-label="Event categories">
          {TYPE_TABS.map((tab) => {
            const count =
              tab.key === "all"
                ? events.length
                : tab.key === "registered"
                  ? registeredCount
                  : events.filter((e) => e.type === tab.key).length;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={typeFilter === tab.key}
                className={`jev-tab ${typeFilter === tab.key ? "active" : ""}`}
                onClick={() => setTypeFilter(tab.key)}
              >
                {tab.label} ({count})
              </button>
            );
          })}
        </div>

        <div className="jev-controls-right">
          <select
            className="jev-mode-select"
            value={modeFilter}
            onChange={(e) => setModeFilter(e.target.value)}
            aria-label="Filter by event mode"
          >
            <option value="all">All Modes</option>
            <option value="Online">Online</option>
            <option value="Offline">Offline</option>
            <option value="Hybrid">Hybrid</option>
          </select>

          <div className="jev-search-box">
            <Search size={16} />
            <input
              type="text"
              placeholder="Search events, cities, skills..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* ── EVENTS GRID ── */}
      {paginatedEvents.length === 0 ? (
        <div className="jev-empty-wrap">
          <EmptyState
            icon={CalendarDays}
            title="No matching events found"
            description={
              typeFilter === "registered"
                ? "You haven't registered for any hiring events yet. Explore open drives and register with one click."
                : events.length === 0
                  ? "No hiring events or hackathons have been published yet. Please check back soon."
                  : "Try clearing your search or choosing another event category."
            }
            actionLabel={events.length > 0 ? "Show All Events" : undefined}
            onAction={
              events.length > 0
                ? () => {
                    setTypeFilter("all");
                    setModeFilter("all");
                    setSearch("");
                  }
                : undefined
            }
          />
        </div>
      ) : (
        <>
          <div className="jev-grid">
            {paginatedEvents.map((ev) => {
              const eventId = ev._id || ev.id;
              const isReg = Boolean(ev.registered);
              const isBusy = togglingId === eventId;
              const externalUrl = normalizeExternalUrl(ev.meetingOrPassUrl);

              return (
                <article key={eventId} className="jev-card">
                  {ev.imageUrl && (
                    <div className="jev-card-cover-wrap">
                      <img
                        src={ev.imageUrl}
                        alt={ev.title}
                        className="jev-card-cover"
                        loading="lazy"
                      />
                    </div>
                  )}

                  <div className="jev-card-inner">
                    <div className="jev-card-top">
                      <div className="jev-date-badge">
                        <strong>{ev.dateLabel || ev.date}</strong>
                        <span>{ev.type}</span>
                      </div>

                      <div className="jev-card-badges">
                        {ev.isLive && (
                          <span className="jev-live-badge">
                            <span className="jev-live-dot" /> Live
                          </span>
                        )}
                        <span className="jev-mode-pill">{ev.mode || "Online"}</span>
                      </div>
                    </div>

                    <div className="jev-card-body">
                      <h3>{ev.title}</h3>
                      {ev.organizer && <p className="jev-organizer">{ev.organizer}</p>}
                      {ev.description && <p className="jev-desc">{ev.description}</p>}

                      <div className="jev-meta-list">
                        <span><MapPin size={14} /> {ev.location || ev.loc}</span>
                        <span><Clock size={14} /> {ev.time}</span>
                        {(Number(ev.companiesCount ?? ev.companies) > 0 || (ev.rolesLabel || ev.roles)) && (
                          <span>
                            {Number(ev.companiesCount ?? ev.companies) > 0 && (
                              <>
                                <Building2 size={14} /> {ev.companiesCount ?? ev.companies} companies
                              </>
                            )}
                            {Number(ev.companiesCount ?? ev.companies) > 0 && (ev.rolesLabel || ev.roles) ? " · " : ""}
                            {(ev.rolesLabel || ev.roles) && (
                              <>
                                <Briefcase size={14} /> {ev.rolesLabel || ev.roles} roles
                              </>
                            )}
                          </span>
                        )}
                      </div>

                      {Array.isArray(ev.tags) && ev.tags.length > 0 && (
                        <div className="jev-tags">
                          {ev.tags.map((tag) => (
                            <span key={tag} className="jev-tag">{tag}</span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="jev-card-footer">
                      <span className="jev-reg-count">
                        <Users size={14} /> {ev.registrationsCount || 0} registered
                      </span>
                      <div className="jev-card-actions">
                        <button
                          type="button"
                          className={`jev-cta-btn ${isReg ? "registered" : ""}`}
                          disabled={isBusy}
                          onClick={(e) => handleRegisterClick(ev, e)}
                        >
                          {isBusy ? (
                            <Loader2 size={15} className="jev-spin" />
                          ) : isReg ? (
                            <>
                              <CheckCircle2 size={15} />
                              <span>{externalUrl ? "Registered · Open Link" : "Registered"}</span>
                              {externalUrl && <ExternalLink size={13} />}
                            </>
                          ) : (
                            <>
                              <span>{ev.cta || "Register"}</span>
                              {externalUrl ? <ExternalLink size={14} /> : <ArrowRight size={14} />}
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {totalPages > 1 && (
            <div className="jev-pagination-wrap">
              <span className="jev-pagination-summary">
                Showing {startIndex}–{endIndex} of {filteredEvents.length} events
              </span>
              <div className="jev-pagination" role="navigation" aria-label="Events pagination">
                <button
                  type="button"
                  className="jev-page-btn"
                  disabled={currentPage === 1}
                  onClick={() => handlePageChange(currentPage - 1)}
                  aria-label="Previous page"
                >
                  <ChevronLeft size={16} />
                  <span>Prev</span>
                </button>

                <div className="jev-page-numbers">
                  {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((page) => (
                    <button
                      key={page}
                      type="button"
                      className={`jev-page-num ${currentPage === page ? "active" : ""}`}
                      onClick={() => handlePageChange(page)}
                      aria-current={currentPage === page ? "page" : undefined}
                    >
                      {page}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  className="jev-page-btn"
                  disabled={currentPage === totalPages}
                  onClick={() => handlePageChange(currentPage + 1)}
                  aria-label="Next page"
                >
                  <span>Next</span>
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
