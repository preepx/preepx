import React, { useEffect, useState, useMemo, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Zap, Eye, Clock, Star, Bookmark, X
} from "lucide-react";
import SidebarApplicationAnalytics from "../components/SidebarApplicationAnalytics";
import SidebarImproveProfile from "../components/SidebarImproveProfile";
import {
  getApplicationStats,
  getMyApplications,
  getPublishedJobs,
  applyToJob,
  toggleSaveJob,
  getSavedJobs,
  getEvents,
  toggleEventRegistration
} from "../services/candidateJobsAPI";
import Loader from "@/components/Loader";
import notify from "@/utils/notify";
import { getProfile } from "@/services/userAPI";
import { getStoredUser } from "@/utils/authUtils";
import {
  calcCompletion, timeAgo, jobCompany, formatSalary, loadList,
  buildAppliedJobSet, buildAppliedJobsList
} from "../utils/jobHelpers";
import JobLogo from "../components/JobLogo";
import {
  CATEGORIES,
  EXP_OPTIONS,
  EVENTS,
  SKILL_DEMAND
} from "../constants/dashboardConstants";
import {
  JobSearchHero,
  DashboardStatsRow,
  FeaturedJobsSection,
  HiringEventsSection,
  MarketInsightsSection,
  EcosystemSection,
  JobAlertModal
} from "../components/dashboard";
import "../styles/ApplyJobsDashboard.css";

export default function ApplyJobsDashboard() {
  const navigate = useNavigate();
  const user = getStoredUser() || {};
  const firstName = (user.fullName || "there").split(" ")[0];
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [applications, setApplications] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [profileData, setProfileData] = useState(null);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [experience, setExperience] = useState("");
  const [debouncedExp, setDebouncedExp] = useState("");
  const [locationSearch, setLocationSearch] = useState("");
  const [debouncedLoc, setDebouncedLoc] = useState("");
  const [serverSearchJobs, setServerSearchJobs] = useState([]);
  const [serverSearchTotal, setServerSearchTotal] = useState(0);
  const [isSearching, setIsSearching] = useState(false);
  const [expOpen, setExpOpen] = useState(false);
  const expRef = useRef(null);
  const [applying, setApplying] = useState(null);
  const [jobFilter, setJobFilter] = useState("open");
  const [savedIds, setSavedIds] = useState(() => loadList("ajd_saved"));
  const [followed] = useState(() => loadList("ajd_followed"));
  const [eventsList, setEventsList] = useState([]);
  const [registeredEvents, setRegisteredEvents] = useState([]);
  const [livePulse, setLivePulse] = useState(0);
  const [alertOpen, setAlertOpen] = useState(false);
  const [alertEmail, setAlertEmail] = useState("");
  const [alertFreq, setAlertFreq] = useState("daily");
  const [boostHidden, setBoostHidden] = useState(false);

  // Close exp dropdown on outside click
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (expRef.current && !expRef.current.contains(e.target)) {
        setExpOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  // Debounce search filters
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setDebouncedExp(experience);
      setDebouncedLoc(locationSearch);
    }, 300);
    return () => clearTimeout(timer);
  }, [search, experience, locationSearch]);

  const isSearchActive = Boolean(
    debouncedSearch.trim() || debouncedExp !== "" || debouncedLoc.trim()
  );

  useEffect(() => {
    if (!isSearchActive) {
      setServerSearchJobs([]);
      setServerSearchTotal(0);
      return;
    }
    setIsSearching(true);
    getPublishedJobs({
      search: debouncedSearch.trim() || undefined,
      experience: debouncedExp !== "" ? Number(debouncedExp) : undefined,
      location: debouncedLoc.trim() || undefined,
      limit: 10,
    })
      .then((res) => {
        setServerSearchJobs(res.jobs || []);
        setServerSearchTotal(res.total || (res.jobs || []).length);
      })
      .catch(console.error)
      .finally(() => {
        setIsSearching(false);
      });
  }, [debouncedSearch, debouncedExp, debouncedLoc, isSearchActive]);

  const greeting = useMemo(() => {
    const h = new Date().getHours();
    if (h < 12) return "Good morning";
    if (h < 17) return "Good afternoon";
    return "Good evening";
  }, []);

  useEffect(() => {
    Promise.all([
      getApplicationStats().catch(() => ({})),
      getMyApplications().catch(() => []),
      getPublishedJobs({ limit: 50 }).catch(() => ({ jobs: [] })),
      getProfile().catch(() => null),
      getSavedJobs().catch(() => []),
      getEvents().catch(() => null),
    ]).then(([s, myApps, j, p, saved, evs]) => {
      setStats(s);
      if (Array.isArray(evs)) {
        setEventsList(evs.slice(0, 3));
        setRegisteredEvents(evs.filter((e) => e.registered).map((e) => e._id || e.id));
      }
      const appList = Array.isArray(myApps) ? myApps : [];
      setApplications(appList);
      const appJobIds = new Set(
        appList.map((a) => (a.jobId?._id || a.jobId || a.job || a._id)?.toString()).filter(Boolean)
      );
      setJobs((j.jobs || []).map((job) => ({
        ...job,
        applied: appJobIds.has(job._id?.toString()) || Boolean(job.applied)
      })));
      setProfileData(p);
      const ids = (saved || [])
        .filter(Boolean)
        .map((sj) => (sj?._id || sj)?.toString())
        .filter(Boolean);
      setSavedIds(ids);
      localStorage.setItem("ajd_saved", JSON.stringify(ids));
      window.dispatchEvent(new CustomEvent("saved-jobs-updated", { detail: { count: ids.length } }));
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    const id = setInterval(() => setLivePulse((n) => (n + 1) % 9), 4200);
    return () => clearInterval(id);
  }, []);

  const handleApply = async (job) => {
    if (job.isThirdParty) {
      window.open(job.applyLink, "_blank");
      return;
    }
    setApplying(job._id);
    try {
      const res = await applyToJob(job._id);
      notify.success(res.message || "Application submitted!");
      setJobs((prev) => prev.map((j) => (j._id === job._id ? { ...j, applied: true } : j)));
      getMyApplications().then((res) => setApplications(Array.isArray(res) ? res : [])).catch(() => {});
      getApplicationStats().then((res) => setStats(res)).catch(() => {});
    } catch (e) {
      notify.error(e.response?.data?.message || "Apply failed");
    } finally {
      setApplying(null);
    }
  };

  const toggleSave = async (jobId, e) => {
    e.stopPropagation();
    const idStr = jobId?.toString();
    if (!idStr) return;
    try {
      const res = await toggleSaveJob(idStr);
      const isSaved = res?.data?.saved ?? res?.saved ?? !savedIds.includes(idStr);
      const backendCount = res?.data?.savedCount;
      const next = isSaved
        ? (savedIds.includes(idStr) ? savedIds : [...savedIds, idStr])
        : savedIds.filter((id) => id !== idStr);
      setSavedIds(next);
      localStorage.setItem("ajd_saved", JSON.stringify(next));
      window.dispatchEvent(
        new CustomEvent("saved-jobs-updated", {
          detail: { count: typeof backendCount === "number" ? backendCount : next.length },
        })
      );
    } catch {
      notify.error("Could not update saved job");
    }
  };

  const registerEvent = async (evId, evObj) => {
    const rawUrl = evObj?.meetingOrPassUrl?.trim();
    const externalUrl = rawUrl
      ? (/^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`)
      : "";
    if (externalUrl) {
      window.open(externalUrl, "_blank", "noopener,noreferrer");
      if (evObj?.registered) return;
    }

    try {
      const res = await toggleEventRegistration(
        evId,
        externalUrl ? { action: "register" } : {}
      );
      const isReg = Boolean(res?.registered);
      setRegisteredEvents((prev) =>
        isReg ? (prev.includes(evId) ? prev : [...prev, evId]) : prev.filter((id) => id !== evId)
      );
      setEventsList((prev) =>
        prev.map((ev) => ((ev._id || ev.id) === evId ? { ...ev, registered: isReg } : ev))
      );
    } catch {
      if (!externalUrl) {
        notify.error("Could not update event registration");
      }
    }
  };

  const submitAlert = (e) => {
    e.preventDefault();
    if (!alertEmail.trim()) return;
    notify.success(`Alerts active for ${alertEmail} (${alertFreq})`);
    setAlertOpen(false);
    setAlertEmail("");
  };

  const liveOpenings = useMemo(() => 2400 + livePulse * 37, [livePulse]);
  const recruiterViews = useMemo(() => 14 + (stats?.inProgress || 0) * 3, [stats]);
  const completion = useMemo(() => calcCompletion(profileData), [profileData]);

  const appliedJobIdSet = useMemo(
    () => buildAppliedJobSet(applications, jobs),
    [applications, jobs]
  );

  const appliedJobsList = useMemo(
    () => buildAppliedJobsList(applications, jobs),
    [applications, jobs]
  );

  const openJobs = useMemo(
    () => jobs.filter((j) => !j.applied && !appliedJobIdSet.has(j._id?.toString())),
    [jobs, appliedJobIdSet]
  );

  const recommendedJobs = useMemo(() => {
    return [...openJobs].sort((a, b) => (b.matchScore || 70) - (a.matchScore || 70)).slice(0, 4);
  }, [openJobs]);

  const filteredAppliedJobs = useMemo(() => {
    if (!isSearchActive) return appliedJobsList;
    const q = debouncedSearch.trim().toLowerCase();
    const loc = debouncedLoc.trim().toLowerCase();
    return appliedJobsList.filter((job) => {
      const matchSearch = !q ||
        job.title?.toLowerCase().includes(q) ||
        job.role?.toLowerCase().includes(q) ||
        jobCompany(job)?.toLowerCase().includes(q);
      const matchLoc = !loc || (job.location || "").toLowerCase().includes(loc);
      return matchSearch && matchLoc;
    });
  }, [appliedJobsList, isSearchActive, debouncedSearch, debouncedLoc]);

  const openSearchJobs = useMemo(
    () => serverSearchJobs.filter((j) => !j.applied && !appliedJobIdSet.has(j._id?.toString())),
    [serverSearchJobs, appliedJobIdSet]
  );

  const displayJobs = useMemo(() => {
    if (jobFilter === "applied") return filteredAppliedJobs;
    if (isSearchActive) return openSearchJobs;
    return openJobs.slice(0, 7);
  }, [jobFilter, filteredAppliedJobs, isSearchActive, openSearchJobs, openJobs]);

  const totalFound = useMemo(() => {
    if (jobFilter === "applied") return filteredAppliedJobs.length;
    if (isSearchActive) return openSearchJobs.length;
    return openJobs.length;
  }, [jobFilter, filteredAppliedJobs.length, isSearchActive, openSearchJobs.length, openJobs.length]);

  const getViewAllLink = () => {
    const p = new URLSearchParams();
    if (search.trim()) p.set("search", search.trim());
    if (experience !== "") p.set("experience", experience);
    if (locationSearch.trim()) p.set("location", locationSearch.trim());
    const qs = p.toString();
    return `/apply-jobs/browse${qs ? `?${qs}` : ""}`;
  };

  const analytics = useMemo(() => {
    const total = applications.length || stats?.total || 0;
    const applied = applications.length
      ? applications.filter((a) => ["applied", "matched"].includes(a.status)).length
      : (stats?.applied || 0);
    const shortlisted = applications.length
      ? applications.filter((a) => a.status === "shortlisted").length
      : (stats?.shortlisted || 0);
    const inProgress = applications.length
      ? applications.filter((a) =>
          ["assessment_sent", "assessment_in_progress", "assessment_completed", "ai_interview", "interview"].includes(a.status)
        ).length
      : (stats?.inProgress || 0);
    const offered = applications.length
      ? applications.filter((a) => ["offered", "hired", "selected"].includes(a.status)).length
      : (stats?.offered || stats?.hired || 0);
    const rejected = applications.length
      ? applications.filter((a) => a.status === "rejected").length
      : (stats?.rejected || 0);
    const pct = (n) => (total ? Math.round((n / total) * 100) : 0);
    return { total, applied, inProgress, shortlisted, offered, rejected, pct };
  }, [applications, stats]);

  const tickerItems = useMemo(() => {
    const names = [...new Set(jobs.map(jobCompany).filter(Boolean))].slice(0, 8);
    const base = names.length
      ? names.map((n) => `${n} is hiring now`)
      : ["Google is hiring 120+ engineers", "Amazon posted 18 new roles", "Walk-in: Infosys Bengaluru this Saturday"];
    return [...base, "Virtual Tech Fair · 28 Aug · 2,400+ roles", "Freshers 2026 campus drives are live"];
  }, [jobs]);

  useEffect(() => {
    if (loading) return;
    if (window.location.hash === "#ajd-events") {
      document.getElementById("ajd-events")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [loading]);

  if (loading) return <Loader />;

  const ringOffset = 301.6 - (301.6 * completion) / 100;

  return (
    <div className="ajd-page-wrapper ajd-premium">
      {/* ── HERO ── */}
      <JobSearchHero
        greeting={greeting}
        firstName={firstName}
        liveOpenings={liveOpenings}
        search={search}
        setSearch={setSearch}
        experience={experience}
        setExperience={setExperience}
        expOpen={expOpen}
        setExpOpen={setExpOpen}
        expRef={expRef}
        expOptions={EXP_OPTIONS}
        locationSearch={locationSearch}
        setLocationSearch={setLocationSearch}
        onSearchSubmit={() => navigate(getViewAllLink())}
        user={user}
        completion={completion}
        ringOffset={ringOffset}
      />

      {/* ── LIVE TICKER ── */}
      <div className="ajd-ticker" aria-hidden="true">
        <div className="ajd-ticker-label"><Zap size={13} /> Hiring now</div>
        <div className="ajd-ticker-track">
          <div className="ajd-ticker-inner">
            {[...tickerItems, ...tickerItems].map((item, i) => (
              <span key={i} className="ajd-ticker-item">{item}</span>
            ))}
          </div>
        </div>
      </div>

      {/* ── CATEGORIES ── */}
      <div className="ajd-cats">
        {CATEGORIES.map(({ label, q, icon: Icon }) => (
          <button
            type="button"
            key={label}
            className="ajd-cat"
            onClick={() => navigate(`/apply-jobs/browse?search=${encodeURIComponent(q)}`)}
          >
            <Icon size={16} />
            {label}
          </button>
        ))}
      </div>

      <div className="ajd-root">
        <div className="ajd-left-col">
          {/* STATS ROW */}
          <DashboardStatsRow
            savedCount={savedIds.length || stats?.savedJobs || 0}
            companiesCount={stats?.totalCompanies || followed.length || jobs.length}
            applicationsCount={applications.length || stats?.total || 0}
            inProgressCount={stats?.inProgress || 0}
            interviewsCount={stats?.interviews || 0}
            onNavigate={(to) => navigate(to)}
          />

          {/* FEATURED / SEARCH RESULTS */}
          <FeaturedJobsSection
            isSearchActive={isSearchActive}
            isSearching={isSearching}
            totalFound={totalFound}
            viewAllLink={getViewAllLink()}
            displayJobs={displayJobs}
            savedIds={savedIds}
            toggleSave={toggleSave}
            handleApply={handleApply}
            applying={applying}
            jobFilter={jobFilter}
            onFilterChange={setJobFilter}
            appliedCount={appliedJobsList.length}
            onJobClick={() =>
              navigate(jobFilter === "applied" ? "/apply-jobs/browse?filter=applied" : "/apply-jobs/browse")
            }
          />

          {/* HIRING EVENTS */}
          <HiringEventsSection
            events={eventsList}
            registeredEvents={registeredEvents}
            onRegister={registerEvent}
          />

          {/* MARKET INSIGHTS */}
          <MarketInsightsSection
            skillDemand={SKILL_DEMAND}
            onSkillClick={(name) => navigate(`/apply-jobs/browse?search=${encodeURIComponent(name)}`)}
          />
        </div>

        {/* RIGHT SIDEBAR */}
        <aside className="ajd-right-sidebar">
          <SidebarApplicationAnalytics
            applications={applications}
            analytics={analytics}
            stats={stats}
            prefix="ajd"
            containerClass="ajd-rcard"
          />

          <div className="ajd-rcard ajd-views">
            <div className="ajd-views-icon"><Eye size={18} /></div>
            <div>
              <strong>{recruiterViews}</strong>
              <p>Recruiter profile views this week</p>
            </div>
          </div>

          <SidebarImproveProfile
            profileData={profileData}
            completion={completion}
            prefix="ajd"
            containerClass="ajd-rcard"
          />

          <div className="ajd-rcard">
            <div className="ajd-rcard-head">
              <h3>Upcoming interviews</h3>
              <Link to="/apply-jobs/assessments" className="ajd-view-link">Prep</Link>
            </div>
            {(stats?.interviews || 0) > 0 ? (
              <div className="ajd-iv-row">
                <Clock size={16} />
                <div>
                  <strong>{stats.interviews} round{stats.interviews > 1 ? "s" : ""} scheduled</strong>
                  <p>Keep your assessments ready.</p>
                </div>
              </div>
            ) : (
              <div className="ajd-iv-empty">
                <Star size={16} />
                <p>No interviews yet. Apply to featured roles to get shortlisted faster.</p>
              </div>
            )}
          </div>

          <div className="ajd-rcard">
            <div className="ajd-rcard-head">
              <h3>Recommended for you</h3>
              <Link to="/apply-jobs/browse" className="ajd-view-link">View all</Link>
            </div>
            <div className="ajd-rec-list">
              {recommendedJobs.length > 0 ? recommendedJobs.map((job) => (
                <div key={job._id} className="ajd-rec-item" onClick={() => navigate("/apply-jobs/browse")}>
                  <JobLogo job={job} className="ajd-rec-logo" style={{ objectFit: "contain" }} />
                  <div className="ajd-rec-info">
                    <h4>{job.title}</h4>
                    <p>{jobCompany(job)} · {job.location || "Remote"}</p>
                    <strong>{formatSalary(job)}</strong>
                  </div>
                  <div className="ajd-rec-meta">
                    <button type="button" className="ajd-bm-btn" onClick={(e) => toggleSave(job._id, e)}>
                      <Bookmark size={14} fill={savedIds.includes(job._id) ? "currentColor" : "none"} />
                    </button>
                    <span className="ajd-time">{timeAgo(job.createdAt || job.postedAt)}</span>
                  </div>
                </div>
              )) : (
                <p className="ajd-empty">No recommendations yet</p>
              )}
            </div>
            <Link to="/apply-jobs/browse" className="ajd-see-more">View more recommendations →</Link>
          </div>

          {!boostHidden && (
            <div className="ajd-boost-card">
              <button type="button" className="ajd-boost-close" onClick={() => setBoostHidden(true)} aria-label="Dismiss">
                <X size={16} />
              </button>
              <div className="ajd-boost-text">
                <h3>Stand out to recruiters</h3>
                <p>Priority applicant visibility can 3× your shortlist rate on featured roles.</p>
                <div className="ajd-boost-progress">
                  <span>Profile completion</span>
                  <span className="ajd-bp-pct">{completion}%</span>
                </div>
                <div className="ajd-bp-bar"><div className="ajd-bp-fill" style={{ width: `${completion}%` }} /></div>
                <Link to="/apply-jobs/profile" className="ajd-boost-btn">Boost profile →</Link>
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* ECOSYSTEM */}
      <EcosystemSection onNavigate={(to) => navigate(to)} />

      {/* JOB ALERT MODAL */}
      <JobAlertModal
        isOpen={alertOpen}
        onClose={() => setAlertOpen(false)}
        alertEmail={alertEmail}
        setAlertEmail={setAlertEmail}
        alertFreq={alertFreq}
        setAlertFreq={setAlertFreq}
        onSubmit={submitAlert}
      />
    </div>
  );
}
