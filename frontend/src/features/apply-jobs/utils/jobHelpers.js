/**
 * Shared utility functions for job calculation and formatting
 */

export function calcCompletion(user) {
  if (!user) return 0;
  const checks = [
    !!(user.fullName && user.fullName.trim() !== "" && user.fullName !== "Your Name"),
    !!user.email,
    !!(user.phone || user.mobile),
    !!(user.city || user.location || user.address),
    !!(user.headline || user.preferredRole),
    !!(user.summary || user.bio),
    (user.skills || []).length > 0,
    (user.experience || []).length > 0,
    (user.education || []).length > 0,
    !!user.resumeUrl,
    !!user.profilePic,
  ];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}

export function timeAgo(iso) {
  if (!iso) return "Recently";
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export function jobCompany(job) {
  if (!job) return "Company";
  return job.isThirdParty ? job.externalCompanyName : job.companyName;
}

export function formatSalary(job) {
  if (!job) return "Not disclosed";
  if (job.salaryMin > 0 || job.salaryMax > 0) return `₹${job.salaryMin} – ${job.salaryMax} LPA`;
  return "Not disclosed";
}

export function workModeLabel(job) {
  if (!job) return "On-site";
  const m = (job.workMode || "").toLowerCase();
  const loc = (job.location || "").toLowerCase();
  if (m === "remote" || loc.includes("remote")) return "Remote";
  if (m === "hybrid") return "Hybrid";
  return "On-site";
}

export function empType(job) {
  if (!job) return "Full Time";
  const t = (job.employmentType || "full_time").replace(/_/g, " ");
  return t.replace(/\b\w/g, (c) => c.toUpperCase());
}

export function loadList(key) {
  try {
    return JSON.parse(localStorage.getItem(key) || "[]");
  } catch {
    return [];
  }
}

export function extractAppJobId(app) {
  if (!app) return "";
  return (app.jobId?._id || app.jobId || app.job || "").toString();
}

export function buildAppliedJobSet(applications = [], jobs = []) {
  const set = new Set();
  applications.forEach((app) => {
    const id = extractAppJobId(app);
    if (id) set.add(id);
  });
  jobs.forEach((job) => {
    if (job?.applied && job?._id) set.add(job._id.toString());
  });
  return set;
}

export function buildAppliedJobsList(applications = [], jobs = []) {
  const jobsById = new Map();
  jobs.forEach((job) => {
    if (job?._id) jobsById.set(job._id.toString(), job);
  });

  const result = [];
  const seen = new Set();

  applications.forEach((app) => {
    const id = extractAppJobId(app);
    if (!id || seen.has(id)) return;
    seen.add(id);

    const matchedJob = jobsById.get(id);
    if (matchedJob) {
      result.push({ ...matchedJob, applied: true, applicationStatus: app.status });
      return;
    }

    const pop = app.jobId && typeof app.jobId === "object" ? app.jobId : null;
    if (!pop) return;
    result.push({
      _id: id,
      title: pop.title || pop.role || "Role",
      role: pop.role,
      location: pop.location || "Remote",
      workMode: pop.workMode || "remote",
      employmentType: pop.employmentType || "full_time",
      experienceMin: pop.experienceMin ?? 0,
      experienceMax: pop.experienceMax ?? 0,
      skills: pop.skills || pop.requiredSkills || [],
      companyName: app.recruiterId?.companyName || "Company",
      createdAt: app.createdAt || pop.createdAt,
      applied: true,
      applicationStatus: app.status,
      matchScore: app.matchScore,
    });
  });

  jobs.forEach((job) => {
    const id = job?._id?.toString();
    if (job?.applied && id && !seen.has(id)) {
      seen.add(id);
      result.push(job);
    }
  });

  return result;
}
