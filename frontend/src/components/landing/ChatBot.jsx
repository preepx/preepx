import React, { useState, useRef, useEffect } from "react";
import ReactDOM from "react-dom";
import { useNavigate } from "react-router-dom";
import {
  X, Send, Bot, RefreshCw, Sparkles,
  Mic, Code2, FileText, Target, BookOpen, Building2, Trophy, IndianRupee,
  ClipboardList, BarChart2, Users, Phone, Briefcase, Mail, AlertTriangle, Loader2
} from "lucide-react";
import API from "@/utils/api";
import notify from "@/utils/notify";
import "@/styles/landing/ChatBot.css";

const BOT_NAME = "PreepX AI Concierge";
const BOT_TAGLINE = "Interview Prep Assistant";
const BOT_VERSION = "v1.0 Agent";

// ── QUICK CHIPS BY MODE ──
const CANDIDATE_CHIPS = [
  { label: "Apply for Jobs", icon: <Briefcase size={14} /> },
  { label: "Take Assessments", icon: <ClipboardList size={14} /> },
  { label: "Mock Interview", icon: <Mic size={14} /> },
  { label: "Coding Hub", icon: <Code2 size={14} /> },
  { label: "ATS Score", icon: <FileText size={14} /> },
  { label: "Objective Exam", icon: <Target size={14} /> },
  { label: "BTech Notes", icon: <BookOpen size={14} /> },
  { label: "Company Prep", icon: <Building2 size={14} /> },
  { label: "Leaderboard", icon: <Trophy size={14} /> },
  { label: "Pricing", icon: <IndianRupee size={14} /> },
  { label: "Contact Us", icon: <Mail size={14} /> },
];

const RECRUITER_CHIPS = [
  { label: "Post a Job", icon: <Briefcase size={14} /> },
  { label: "Assessments & Presets", icon: <ClipboardList size={14} /> },
  { label: "Find Candidates", icon: <Users size={14} /> },
  { label: "Send AI Interview", icon: <Mic size={14} /> },
  { label: "Hiring Pipeline", icon: <BarChart2 size={14} /> },
  { label: "Company Profile", icon: <Building2 size={14} /> },
  { label: "Recruiter Analytics", icon: <Target size={14} /> },
  { label: "Recruiter Pricing", icon: <IndianRupee size={14} /> },
  { label: "Contact Sales", icon: <Phone size={14} /> },
];

// ── COMPLETE KNOWLEDGE BASE ──
const KB = {
  greeting: `🤖 Welcome to **PreepX AI Concierge**!\n\nI can guide you step-by-step across every PreepX workflow:\n\n💼 Apply for Jobs • 📋 Assessments & Exams\n🎤 Mock Interviews • 💻 Coding Hub\n📄 ATS Score • 🎯 Objective Exams\n📚 BTech Notes • 🏢 Company Prep\n🏆 Leaderboard • 💰 Pricing & Wallet\n\nClick a topic below or ask *"How do I..."*!`,

  jobs: `💼 **Apply for Jobs & Start Your Exam**\n\n**Step-by-Step Hiring Flow:**\n1. **Update Profile:** Open [Apply Jobs](/apply-jobs), keep profile visibility **ON**, & update your resume/skills in [Profile](/apply-jobs/profile)\n2. **Apply to Roles:** Go to [Browse Jobs](/apply-jobs/browse), filter by skills/location, & click **Apply** *(calculates your AI match score)*\n3. **Track Status:** View progress in [My Applications](/apply-jobs/my-applications)\n4. **Start Exam / Assessment:** When a recruiter sends your test, open [Assessments](/apply-jobs/assessments) & click **Start Assessment**\n5. **Interviews:** Shortlisted candidates unlock AI & Manual rounds in [Interviews](/apply-jobs/interviews)\n\n💡 **Note:** Clicking *Apply* submits your application first — your exam appears in **Assessments** once assigned!`,

  assessments: `📋 **How to Take Assessments**\n\nRecruiter-sent assessments combine timed **MCQs** & **Coding** rounds.\n\n**Step-by-Step Flow:**\n1. Open [Assessments](/apply-jobs/assessments) *(or [My Assessments](/my-assessments))* & filter **Pending**\n2. Click **Start Assessment** *(or **Continue** if already started)*\n3. Allow **Webcam access** & enter **Fullscreen**, then click **Begin Assessment**\n4. Complete the timed **MCQ Round** followed by the **Coding Round** *(if enabled)*\n5. Submit to view your score & breakdown in **View Result**\n\n⚠️ **Important:** Do not switch tabs or exit fullscreen — tab switching auto-submits your test!`,

  mock: `🎤 **AI Mock Interview Flow**\n\nPractice live voice + camera technical interviews with real-time AI feedback.\n\n**How to Start:**\n1. Open [Mock Interview](/interview) & click **Create Session** *(₹5/session via Wallet or free with Pro)*\n2. Select a **Job Role** (or custom title), skills, difficulty & question count\n3. Complete the quick **Camera & Mic check** in setup & lobby\n4. Speak your answers live while the AI evaluates clarity & technical depth\n5. View question-by-question scores, model answers & feedback after finishing\n\n→ **Start Practicing:** [Mock Interview](/interview)`,

  coding: `💻 **Coding Hub — 100 Days Challenge**\n\nBuild daily DSA consistency with guided challenges and a live IDE!\n\n**What to Do in Coding Hub:**\n1. Open [Coding Hub](/100-days-challenge) — track 4 phases: **Foundation** (Days 1–25), **Core DSA** (26–50), **Advanced** (51–75), & **Mastery** (76–100)\n2. Click **Start** on your active unlocked day *(days unlock sequentially as you finish)*\n3. Confirm setup → code inside the **Monaco Editor** (C++, Python, JS, Java, etc.) with a **30-min proctored timer**\n4. Click **Run** for custom test inputs, then **Submit & Evaluate** for AI grading\n5. Earn **XP Coins** (+5 to +15 XP + bonus), build streaks & unlock **Phase Certificates** every 25 days!`,

  ats: `📄 **ATS Resume Score Checker**\n\nCheck how well your resume passes recruiter ATS filters before applying.\n\n**How to Use:**\n1. Open [ATS Score](/ats-score) & upload your **PDF/DOCX resume**\n2. Optionally paste a **Target Job Description** for role-specific matching\n3. Review your **ATS Score**, missing keywords & structure suggestions\n\n💡 **Tip:** Optimize your resume here before applying on [Browse Jobs](/apply-jobs/browse) to boost shortlisting!`,

  pricing: `💰 **PreepX Pricing Plans**\n\n━━━ **FOR CANDIDATES** ━━━\n📅 **7 Days — ₹79** ~~₹99~~\n• Unlimited AI Mock Interviews, Objective Exams, ATS Scans & Top Companies Prep\n\n🔥 **1 Month — ₹299** ~~₹349~~ *(Most Popular)*\n• Everything in 7 Days + Full Coding Hub, Analytics & Certificates\n\n━━━ **FOR RECRUITERS** ━━━\n🏢 **Starter — ₹999/month** • 5 Job Posts/mo, AI Scoring & Pipeline\n⭐ **Growth — ₹3,999/month** • 20 Job Posts/mo, AI Insights & Screening\n🏗️ **Enterprise — Custom** • Unlimited posts, SSO & API access\n\n**Pay-per-session** (₹5 Mock / Objective Exam) is also available via [Wallet](/wallet) • [BTech Notes](/btech-notes) are **100% Free**!`,

  leaderboard: `🏆 **Leaderboard & Rewards**\n\nCompete with peers, maintain streaks & stand out to recruiters!\n\n**How to Climb & Earn:**\n• Earn **XP** from [Coding Hub](/100-days-challenge), [Mock Interviews](/interview), & [Objective Exams](/objective-exam)\n• Keep your daily streak active for bonus XP\n• Track your global rank on [Leaderboard](/leaderboard)\n• Unlock milestones & perks under [Achievements](/achievements) & [Rewards](/rewards)`,

  notes: `📚 **BTech Notes — 100% FREE**\n\nExam-ready & placement-ready CS study material at zero cost.\n\n**How to Access:**\n1. Open [BTech Notes](/btech-notes) *(no subscription needed)*\n2. Pick your semester or subject (**DSA, OS, DBMS, CN, COA, TOC, Compiler Design** & more)\n3. Read directly in the built-in PDF viewer or download for offline revision`,

  company: `🏢 **Top Companies Preparation**\n\nPractice real company-tagged questions for Google, Amazon, Microsoft, TCS & 40+ companies.\n\n**What You Can Do:**\n1. Open [Top Companies](/company-prep) & select a target company\n2. Filter by **Coding**, **Objective (MCQ)**, or **Theory** and interview round\n3. Solve problems in the built-in coding editor, take MCQs, or revise Theory notes\n4. Track solved counts (*Coding / MCQ / Theory*) right on the bank`,

  mcq: `🎯 **Objective Exam (MCQ) Flow**\n\nTest core CS subjects with timed MCQs and earn verified certificates.\n\n**How It Works:**\n1. Open [Objective Exam](/objective-exam) & pick a **Subject / Topic**\n2. Start the timed MCQ exam *(₹5/session via Wallet or free with Pro)*\n3. Submit to view instant **score, accuracy % & answer explanations**\n4. Download your **Verified Certificate** and review history anytime\n\n💡 Looking for a recruiter-assigned job test instead? Go to [Assessments](/apply-jobs/assessments)!`,

  wallet: `💳 **Wallet & Pay-Per-Session**\n\nFlexible pay-as-you-go balance or unlimited Pro plans.\n\n**How It Works:**\n• Open [Wallet](/wallet) to view your ₹ balance & transactions\n• Top up any custom amount (starting at **₹1 minimum**)\n• Pay per session: **₹5** per Mock Interview or Objective Exam\n• Or activate **7 Days (₹79)** / **1 Month (₹299)** for unlimited practice`,

  certificate: `🏅 **Verified Certificates**\n\nEarn shareable credentials with unique verification IDs!\n\n**Where You Earn Certificates:**\n• **Coding Hub** ([100 Days Challenge](/100-days-challenge)) — unlock phase certificates every 25 days\n• **Objective Exams** ([Objective Exam](/objective-exam)) — downloadable score certificate after completion\n\nAdd your certificate ID directly to your LinkedIn profile and resume!`,

  recruiter: `🏢 **PreepX Hiring Platform — For Recruiters**\n\nHire faster with AI matching, custom tests & structured AI interviews!\n\n**End-to-End Flow:**\n1. **Company Setup:** Complete your [Company Profile](/recruiter/company) *(verified \`https://\` website)*\n2. **Post Jobs:** Publish roles via [Post a Job](/recruiter/jobs/new)\n3. **Setup Assessments:** Configure MCQ, Coding & AI Interview Question Presets in [Assessments](/recruiter/assessments)\n4. **Screen & Invite:** Review ranked applicants in [Candidates](/recruiter/candidates) & send Assessments or AI Interviews\n5. **Track & Hire:** Manage stages in [Pipeline](/recruiter/pipeline) & [Shortlisted](/recruiter/shortlisted)\n\n→ **Open Dashboard:** [Recruiter Dashboard](/recruiter-dashboard)`,

  recruiterAssessments: `📋 **Assessments & AI Interview Presets**\n\nConfigure tests & reusable AI interview questions per job role.\n\n**How to Set Up:**\n1. Open [Assessments](/recruiter/assessments) & pick a **Job Role**\n2. Set duration, passing %, & type (*MCQ Only*, *Coding Only*, or *Combined*)\n3. Generate, edit & save **MCQ** & **Coding Challenges**\n4. Scroll to **AI Interview Questions** to generate (10), edit & save reusable role presets\n5. Reuse saved presets anytime when inviting candidates!`,

  recruiterCandidates: `👥 **Find Candidates & AI Match Scoring**\n\nDiscover top talent & review AI-evaluated profiles in one place.\n\n**What You Can Do:**\n1. Open [Candidates](/recruiter/candidates) to view matched & applied candidates\n2. Check **AI Match Score**, skills, resume & past assessment/interview scores\n3. Click a candidate profile to **Send Assessment** or **Send AI Interview** directly\n\n→ **Browse Talent:** [Candidates](/recruiter/candidates)`,

  recruiterCompany: `🏢 **Company Profile Setup**\n\nComplete your company details before publishing open jobs.\n\n**What's Required:**\n1. Open [Company Profile](/recruiter/company)\n2. Fill your company name, description, industry & valid **\`https://\`** website URL\n3. Save profile — this unlocks [Post a Job](/recruiter/jobs/new) immediately!`,

  recruiterAnalytics: `📈 **Recruiter Analytics**\n\nTrack hiring efficiency & candidate performance metrics.\n\n**What You Can Monitor:**\n• Active jobs, total applicants & stage conversion rates\n• Assessment pass rates & AI interview completion stats\n• Shortlist-to-hire funnel trends\n\n→ **View Analytics:** [Analytics](/recruiter/analytics)`,

  recruiterScoring: `🤖 **AI Candidate Scoring**\n\nAutomated candidate evaluation across applications, tests & interviews.\n\n**What AI Evaluates:**\n• **Job Match Score:** Resume & skill fit computed on application\n• **Assessment Score:** Auto-graded MCQ + Coding evaluation\n• **AI Interview Score:** Question-by-question answer scoring & feedback\n• **Proctoring Alerts:** Tab-switch & camera monitoring flags\n\n→ **View Candidates:** [Candidates](/recruiter/candidates)`,

  recruiterJobs: `💼 **Post a Job (Recruiter)**\n\nPublish openings and reach matched PreepX candidates quickly.\n\n**How to Post:**\n1. Ensure your [Company Profile](/recruiter/company) is complete\n2. Open [Jobs](/recruiter/jobs) → click **Post New Job** ([Create Job](/recruiter/jobs/new))\n3. Add role title, skills, experience, location & salary/stipend\n4. Publish — PreepX automatically computes candidate match scores!`,

  recruiterScreening: `📄 **AI Resume & Candidate Screening**\n\nSkip manual shortlisting with automatic skill & profile scoring.\n\n**How It Works:**\n• Applicants are auto-scored by our matching engine when they apply\n• View ranked applicants, match %, skills & resumes in [Candidates](/recruiter/candidates)\n• Send **Assessments** or **AI Interviews** directly from any candidate profile`,

  recruiterScheduling: `🎤 **Send & Review AI Interviews**\n\nAssign structured AI voice interviews without manual scheduling overhead.\n\n**How It Works:**\n1. Save role-based question presets in [Assessments](/recruiter/assessments)\n2. Open any candidate in [Candidates](/recruiter/candidates) & click **Send AI Interview**\n3. Use the saved role preset *(or optionally click Generate New Questions)* & send\n4. Review completed sessions & AI scores in [Interviews](/recruiter/interviews)`,

  recruiterPipeline: `📊 **Hiring Pipeline Management**\n\nTrack every applicant from first application to final hire.\n\n**Pipeline Stages:**\n📥 Applied → 📋 Assessment Sent → 🎤 AI Interview → ⭐ Shortlisted → 🤝 Hired\n\n• Manage stages in [Pipeline](/recruiter/pipeline)\n• Review top picks in [Shortlisted](/recruiter/shortlisted) & view metrics in [Analytics](/recruiter/analytics)`,

  recruiterPricing: `💰 **Recruiter Pricing Plans**\n\n━━━ **RECRUITER PLANS** ━━━\n🏢 **Starter — ₹999/month** • Up to 5 Job Posts/mo, AI Scoring & Pipeline\n⭐ **Growth — ₹3,999/month** • Up to 20 Job Posts/mo, AI Insights & Screening *(Best Value)*\n🏗️ **Enterprise — Custom Pricing** • Unlimited posts, API integrations, SSO & priority support\n\n📞 **Sales:** [contact@preepx.in](mailto:contact@preepx.in) • → **Manage Plan:** [Billing](/recruiter/billing)`,

  recruiterFastTrack: `⚡ **Fast-Track Hiring with PreepX**\n\nCut screening time from weeks to days with automated workflows.\n\n**How PreepX Speeds Up Hiring:**\n• Instant AI match scoring when candidates apply\n• Reusable **MCQ, Coding & AI Interview** role presets\n• Auto-graded proctored tests & structured interview reports\n\n→ **Open Dashboard:** [Recruiter Dashboard](/recruiter-dashboard)`,

  recruiterAPI: `🔗 **Enterprise API & Integrations**\n\nConnect PreepX to your HR stack on our **Enterprise Plan**.\n\n• Custom REST API & assessment webhooks\n• SSO & multi-team access control\n• Dedicated account support\n\n📞 **Contact Enterprise Sales:** [contact@preepx.in](mailto:contact@preepx.in)`,

  contactSales: `📞 **Contact PreepX Sales Team**\n\nLooking for custom hiring volume or an Enterprise demo?\n\n📧 **Email:** [contact@preepx.in](mailto:contact@preepx.in)\n⏱️ **Response Time:** Within 24 hours *(Priority for Enterprise)*\n\n→ **Or start directly:** [Recruiter Portal](/auth?role=recruiter)`,

  security: `🔒 **Privacy & Security**\n\nYour assessment and interview data is handled with strict privacy:\n\n• **Camera Proctoring:** Used only for live exam/interview verification — never sold to third parties\n• **Resumes & Profiles:** Used strictly for ATS scoring and jobs you apply to\n• **HTTPS Encryption:** All platform traffic is encrypted end-to-end`,

  howToStart: `🚀 **How to Get Started on PreepX**\n\n1. **Create Account:** Sign up free at [Auth](/auth)\n2. **Check Resume:** Run a scan on [ATS Score](/ats-score) & complete [Apply Jobs Profile](/apply-jobs/profile)\n3. **Practice Daily:** Try [Mock Interview](/interview), [Coding Hub](/100-days-challenge), or [Objective Exam](/objective-exam)\n4. **Apply & Start Exams:** Apply via [Browse Jobs](/apply-jobs/browse) → take assigned tests in [Assessments](/apply-jobs/assessments)`,

  analytics: `📊 **Performance Analytics**\n\nMonitor all your preparation metrics in one view.\n\n**What's Tracked:**\n• Mock Interview score trends & strengths\n• Coding Hub solved problems, XP & streak progress\n• Objective Exam accuracy & history\n\n→ **Open Analytics:** [Analytics](/analytics)`,

  contactUs: `📞 **Contact PreepX Support**\n\nNeed help with interviews, assessments, billing, or recruiter tools?\n\n📧 **Email:** [contact@preepx.in](mailto:contact@preepx.in)\n💬 Or click **Contact Us** below to send a message directly!\n⏱️ **Response Time:** Typically within 24 hours`,

  default: `🤖 I didn't quite catch that! Try asking about:\n\n💼 **Apply for Jobs** — Apply & start job exams\n📋 **Take Assessments** — Fullscreen MCQ + Coding flow\n💻 **Coding Hub** — 100 Days Challenge guide\n🎤 **Mock Interview** — Live AI voice practice\n🎯 **Objective Exam** — Subject MCQs & certificates\n📄 **ATS Score** • 📚 **BTech Notes** • 💰 **Pricing**`,
};

// ── INTENT MATCHING ──
function getResponse(input, mode) {
  const q = input.toLowerCase().trim();

  // Greetings
  if (/^(hi|hello|hey|namaste|hii|helo|sup|yo)\b/.test(q)) {
    if (mode === "recruiter") {
      return `🏢 **Hello, Recruiter!**\n\nAsk me step-by-step about:\n\n💼 **Post a Job** • 📋 **Assessments & Presets**\n👥 **Find Candidates** • 🎤 **Send AI Interview**\n📊 **Hiring Pipeline** • 🏢 **Company Profile**\n📈 **Recruiter Analytics** • 💰 **Recruiter Pricing**`;
    }
    return KB.greeting;
  }

  // Recruiter Mode First (prevents candidate job/interview rules hijacking recruiter queries)
  if (mode === "recruiter") {
    if (q.includes("pric") || q.includes("plan") || q.includes("cost") || q.includes("billing") || q.includes("999") || q.includes("3999") || q.includes("₹") || q.includes("subscrib")) return KB.recruiterPricing;
    if (q.includes("assess") || q.includes("preset") || q.includes("question bank") || q.includes("mcq") || q.includes("coding")) return KB.recruiterAssessments;
    if (q.includes("company")) return KB.recruiterCompany;
    if (q.includes("analytic") || q.includes("stat") || q.includes("metric") || q.includes("dashboard")) return KB.recruiterAnalytics;
    if (q.includes("find candidate") || q.includes("discover")) return KB.recruiterCandidates;
    if (q.includes("job") || q.includes("post") || q.includes("vacanc") || q.includes("opening")) return KB.recruiterJobs;
    if (q.includes("screen") || q.includes("resume") || q.includes("parse") || q.includes("filter")) return KB.recruiterScreening;
    if (q.includes("schedul") || q.includes("interview") || q.includes("invite") || q.includes("calendar")) return KB.recruiterScheduling;
    if (q.includes("scor") || q.includes("rank") || q.includes("evaluat") || q.includes("grad")) return KB.recruiterScoring;
    if (q.includes("pipeline") || q.includes("shortlist") || q.includes("funnel") || q.includes("stage") || q.includes("applicant") || q.includes("candidate")) return KB.recruiterPipeline;
    if (q.includes("fast") || q.includes("quick") || q.includes("speed")) return KB.recruiterFastTrack;
    if (q.includes("api") || q.includes("integrat") || q.includes("sso") || q.includes("webhook") || q.includes("enterprise")) return KB.recruiterAPI;
    if (q.includes("sales") || q.includes("demo")) return KB.contactSales;
    if (q.includes("contact") || q.includes("support") || q.includes("help") || q.includes("mail")) return KB.contactUs;
    if (q.includes("secur") || q.includes("privac") || q.includes("safe") || q.includes("data") || q.includes("camera")) return KB.security;
    if (q.includes("recruit") || q.includes("hire") || q.includes("hiring") || q.includes("platform") || q.includes("start") || q.includes("how")) return KB.recruiter;
    return `🤖 I didn't quite catch that. Try asking about:\n\n💼 **Post a Job** • 📋 **Assessments & Presets**\n👥 **Find Candidates** • 🎤 **Send AI Interview**\n📊 **Hiring Pipeline** • 🏢 **Company Profile**\n📈 **Recruiter Analytics** • 💰 **Recruiter Pricing**\n📞 **Contact Sales**`;
  }

  // Explicit Recruiter queries even before role selection
  if (q.includes("recruiter pricing") || q.includes("999") || q.includes("3999")) return KB.recruiterPricing;
  if (q.includes("post a job") || q.includes("job post") || q.includes("create job")) return KB.recruiterJobs;
  if (q.includes("custom assess") || q.includes("create test") || q.includes("question bank")) return KB.recruiterAssessments;
  if (q.includes("recruit") || q.includes("hire") || q.includes("hiring") || q.includes("employer") || q.includes("pipeline") || q.includes("candidate scor")) return KB.recruiter;
  if (q.includes("fast-track") || q.includes("quick hire")) return KB.recruiterFastTrack;
  if (q.includes("api") || q.includes("integrat") || q.includes("sso") || q.includes("webhook") || q.includes("enterprise")) return KB.recruiterAPI;

  // Candidate Workflows (Specific multi-intent flows first)
  if ((q.includes("apply") && (q.includes("exam") || q.includes("assess") || q.includes("test"))) || q.includes("job") || q.includes("apply") || q.includes("career") || q.includes("vacanc") || q.includes("placement")) return KB.jobs;
  if (q.includes("assess") || q.includes("assignment") || q.includes("take test") || q.includes("start test")) return KB.assessments;
  if (q.includes("cod") || q.includes("dsa") || q.includes("100 day") || q.includes("challenge") || q.includes("hub") || q.includes("leetcode") || q.includes("algorithm") || q.includes("data struct")) return KB.coding;
  if (q.includes("mock") || q.includes("interview") || q.includes("voice") || q.includes("speak")) return KB.mock;
  if (q.includes("ats") || q.includes("resume") || q.includes("cv")) return KB.ats;
  if (q.includes("pric") || q.includes("plan") || q.includes("cost") || q.includes("fee") || q.includes("pay") || q.includes("₹") || q.includes("rupee") || q.includes("subscrib") || q.includes("79") || q.includes("299")) return KB.pricing;
  if (q.includes("wallet") || q.includes("coin") || q.includes("redeem") || q.includes("balance")) return KB.wallet;
  if (q.includes("leaderboard") || q.includes("rank") || q.includes("xp") || q.includes("point") || q.includes("reward") || q.includes("streak")) return KB.leaderboard;
  if (q.includes("note") || q.includes("btech") || q.includes("study") || q.includes("subject") || q.includes("pdf")) return KB.notes;
  if (q.includes("compan") || q.includes("google") || q.includes("amazon") || q.includes("microsoft") || q.includes("tcs") || q.includes("infosys") || q.includes("prep for")) return KB.company;
  if (q.includes("mcq") || q.includes("objective") || q.includes("exam") || q.includes("quiz") || q.includes("test") || q.includes("multiple choice")) return KB.mcq;
  if (q.includes("certif") || q.includes("badge") || q.includes("verif") || q.includes("credential") || q.includes("linkedin")) return KB.certificate;
  if (q.includes("analytic") || q.includes("progress") || q.includes("performance") || q.includes("stat") || q.includes("dashboard")) return KB.analytics;
  if (q.includes("secur") || q.includes("privac") || q.includes("safe") || q.includes("data") || q.includes("camera") || q.includes("audio")) return KB.security;
  if (q.includes("sales") || q.includes("demo")) return KB.contactSales;
  if (q.includes("contact") || q.includes("support") || q.includes("help") || q.includes("reach") || q.includes("mail")) return KB.contactUs;
  if (q.includes("start") || q.includes("begin") || q.includes("kaise") || q.includes("how to") || q.includes("signup") || q.includes("register") || q.includes("new user")) return KB.howToStart;

  return KB.default;
}

const PREEPX_EMOJI_ICONS = {
  "⏱️": "/PreepX/akar-icons_calendar.png",
  "⚠️": "/PreepX/ic_sharp-gpp-good.png",
  "🏗️": "/PreepX/griddy-icons_building.png",
  "💼": "/PreepX/ep_suitcase-line.png",
  "📋": "/PreepX/flowbite_file-lines-outline.png",
  "🎤": "/PreepX/bi_mic-fill.png",
  "💻": "/PreepX/hugeicons_message-programming.png",
  "📄": "/PreepX/boxicons_scan.png",
  "🎯": "/PreepX/fluent_notepad-edit-20-filled.png",
  "📚": "/PreepX/ci_notebook.png",
  "🏢": "/PreepX/griddy-icons_building.png",
  "🏆": "/PreepX/bi_trophy.png",
  "💰": "/PreepX/fa7-solid_indian-rupee.png",
  "💳": "/PreepX/famicons_wallet-outline.png",
  "🏅": "/PreepX/fluent_certificate-24-filled.png",
  "⭐": "/PreepX/Group-3.png",
  "🤖": "/PreepX/fluent_bot-sparkle-28-regular.png",
  "👥": "/PreepX/Vector-1.png",
  "📊": "/PreepX/icon-park-outline_chart-histogram.png",
  "📈": "/PreepX/bi_graph-up.png",
  "⚡": "/PreepX/mdi_thunder-outline.png",
  "🔗": "/PreepX/carbon_settings.png",
  "📞": "/PreepX/famicons_call.png",
  "📧": "/PreepX/Vector-2.png",
  "🔒": "/PreepX/ic_sharp-gpp-good.png",
  "🚀": "/PreepX/bi_rocket-takeoff.png",
  "🎓": "/PreepX/Vector-1.png",
  "🔥": "/PreepX/mdi_thunder-outline.png",
  "📅": "/PreepX/akar-icons_calendar.png",
  "💡": "/PreepX/fluent_bot-sparkle-28-regular.png",
  "🤝": "/PreepX/tabler_heart-handshake.png",
  "📥": "/PreepX/flowbite_file-lines-outline.png",
  "💬": "/PreepX/Vector-2.png",
};

const EMOJI_ICON_REGEX = new RegExp(
  Object.keys(PREEPX_EMOJI_ICONS).join("|"),
  "g"
);

function parseMarkdown(text, isBot = true) {
  let html = text
    .replace(/\[(.*?)\]\((.*?)\)/g, (_, label, url) => {
      if (url.startsWith("/")) {
        return `<a href="${url}" data-internal-route="${url}" class="chatbot-inline-link">${label}</a>`;
      }
      return `<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`;
    })
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.*?)\*/g, "<em>$1</em>")
    .replace(/~~(.*?)~~/g, "<s>$1</s>")
    .replace(/━━━(.*?)━━━/g, '<div class="chat-divider">$1</div>')
    .replace(/\n/g, "<br/>");

  if (isBot) {
    html = html.replace(EMOJI_ICON_REGEX, (match) => {
      const src = PREEPX_EMOJI_ICONS[match];
      return src ? `<img src="${src}" class="chatbot-inline-icon" alt="" />` : match;
    });
  }
  return html;
}

const ROLE_GREETING = `🤖 Hello! I am the **PreepX AI Concierge**.\n\nI can help you with everything you need to know about PreepX.\n\nFirst, please tell me — **who are you?**`;

export default function ChatBot() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState(null); // null | "candidate" | "recruiter"
  const [showAllChips, setShowAllChips] = useState(false);
  const [messages, setMessages] = useState([
    { from: "bot", text: ROLE_GREETING, id: 0, isRoleSelect: true },
  ]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [pulse, setPulse] = useState(true);
  const [hiddenByModal, setHiddenByModal] = useState(() =>
    typeof document !== "undefined" && document.body.classList.contains("notification-modal-open")
  );
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  const handleBubbleClick = (e) => {
    const link = e.target.closest("a[data-internal-route]");
    if (link) {
      e.preventDefault();
      const route = link.getAttribute("data-internal-route");
      if (route) {
        navigate(route);
        setOpen(false);
      }
    }
  };

  const selectRole = (selectedMode) => {
    setMode(selectedMode);
    setShowAllChips(false); // Reset chips expansion
    // Add user message
    const userLabel = selectedMode === "candidate"
      ? `<span style="display:inline-flex;align-items:center;gap:6px;"><img src="/landing/Vector.svg" alt="Candidate" style="width:14px;height:14px;margin-bottom:1px;" /> I'm a Candidate</span>`
      : `<span style="display:inline-flex;align-items:center;gap:6px;"><img src="/landing/fluent-mdl2_add-work.svg" alt="Recruiter" style="width:14px;height:14px;margin-bottom:1px;" /> I'm a Recruiter</span>`;
    const botReply = selectedMode === "candidate"
      ? `🎓 **Welcome, Candidate!**\n\nGreat choice! PreepX is India's smartest interview prep platform.\n\nYou can ask about these topics:\n\n💼 Apply for Jobs • 📋 Assessments\n🎤 Mock Interviews • 💻 Coding Hub\n📄 ATS Score • 🎯 Objective Exams\n📚 BTech Notes • 🏢 Company Prep\n🏆 Leaderboard • 💰 Pricing Plans\n\nClick the quick options below or simply type your question!`
      : `🏢 **Welcome, Recruiter!**\n\nHere are the quick hiring workflows I can help you with:\n\n💼 Post a Job • 📋 Assessments & Presets\n👥 Find Candidates • 🎤 Send AI Interview\n📊 Hiring Pipeline • 🏢 Company Profile\n📈 Recruiter Analytics • 💰 Recruiter Pricing\n\nClick any quick option below or type your question!`;
    setMessages((prev) => [
      ...prev.map(m => ({ ...m, isRoleSelect: false })),
      { from: "user", text: userLabel, id: Date.now() },
      { from: "bot", text: botReply, id: Date.now() + 1 },
    ]);
  };

  useEffect(() => {
    if (open) {
      if (window.innerWidth > 768) {
        setTimeout(() => inputRef.current?.focus(), 300);
      }
      setPulse(false);
      document.body.style.overflow = "hidden";
      document.documentElement.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
      document.documentElement.style.overflow = "";
    }

    return () => {
      document.body.style.overflow = "";
      document.documentElement.style.overflow = "";
    };
  }, [open]);

  useEffect(() => {
    const handleOpenChatBot = () => setOpen(true);
    const handleModalToggle = (e) => {
      const isModalOpen = Boolean(e.detail?.open);
      setHiddenByModal(isModalOpen);
      if (isModalOpen) {
        setOpen(false);
      }
    };
    window.addEventListener('open-chatbot', handleOpenChatBot);
    window.addEventListener('notification-modal-toggle', handleModalToggle);
    return () => {
      window.removeEventListener('open-chatbot', handleOpenChatBot);
      window.removeEventListener('notification-modal-toggle', handleModalToggle);
    };
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, typing]);

  const sendMessage = (text) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setInput("");
    setMessages((prev) => [...prev, { from: "user", text: trimmed, id: Date.now() }]);
    setTyping(true);
    setTimeout(() => {
      const res = getResponse(trimmed, mode);
      setTyping(false);
      setMessages((prev) => [...prev, { from: "bot", text: res, id: Date.now() + 1 }]);
    }, 800);
  };

  const handleReset = () => {
    setMode(null);
    setShowAllChips(false);
    setMessages([{ from: "bot", text: ROLE_GREETING, id: Date.now(), isRoleSelect: true }]);
  };

  /* ── Support / Query Modal State & Handlers ── */
  const [showQueryModal, setShowQueryModal] = useState(false);
  const [queryForm, setQueryForm] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });
  const [submittingQuery, setSubmittingQuery] = useState(false);
  const [queryError, setQueryError] = useState("");

  const handleOpenQueryModal = () => {
    let localUser = {};
    try {
      localUser = JSON.parse(localStorage.getItem("user") || "{}");
    } catch {
      localUser = {};
    }
    setQueryForm({
      name: localUser.name || localUser.fullName || "",
      email: localUser.email || "",
      subject: "Query for PreepX Support",
      message: "",
    });
    setQueryError("");
    setShowQueryModal(true);
  };

  const handleSendQuery = async (e) => {
    if (e) e.preventDefault();
    setQueryError("");

    if (!queryForm.name.trim()) {
      setQueryError("Please enter your name.");
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!queryForm.email.trim() || !emailRegex.test(queryForm.email.trim())) {
      setQueryError("Please enter a valid email address.");
      return;
    }
    if (!queryForm.message.trim()) {
      setQueryError("Please enter your query or issue.");
      return;
    }

    setSubmittingQuery(true);
    try {
      const res = await API.post("/feedback", {
        name: queryForm.name.trim(),
        email: queryForm.email.trim(),
        subject: queryForm.subject.trim() || "Query for PreepX Support",
        message: queryForm.message.trim(),
        source: "chatbot_support",
      });

      if (res.data?.success) {
        notify.success("Query sent successfully! Our team will contact you at your email.");
        setShowQueryModal(false);
        const userEmail = queryForm.email.trim();
        setQueryForm({ name: "", email: "", subject: "", message: "" });
        // Add helpful confirmation message into the chat conversation
        setMessages((prev) => [
          ...prev,
          {
            from: "bot",
            text: `✅ **Query Received!**\n\nYour message has been sent directly to our support team.\n\nWe will review your inquiry and get back to you at **${userEmail}** shortly! 🤝`,
            id: Date.now(),
          },
        ]);
      } else {
        const errorMsg = res.data?.message || "Failed to send query.";
        setQueryError(errorMsg);
        notify.error(errorMsg);
      }
    } catch (err) {
      const errorMsg =
        err.response?.data?.message ||
        err.message ||
        "Failed to send query. Please try again.";
      setQueryError(errorMsg);
      notify.error(errorMsg);
    } finally {
      setSubmittingQuery(false);
    }
  };

  const chatContent = (
    <>
      {/* FAB Button */}
      {!open && !hiddenByModal && (
        <button
          className={`chatbot-fab ${pulse ? "chatbot-fab--pulse" : ""}`}
          onClick={() => setOpen(true)}
          aria-label="Open PreepX AI Assistant"
          title="Chat with PreepX AI"
        >
          <Bot size={26} color="#fff" strokeWidth={2} />
          {/* <span className="chatbot-fab-sparkle">
            <Sparkles size={12} color="#facc15" />
          </span> */}
        </button>
      )}

      {/* Full-height Side Panel */}
      <div className={`chatbot-panel ${open ? "chatbot-panel--open" : ""}`}>

        {/* Header */}
        <div className="chatbot-header">
          <div className="chatbot-header-icon">
            <Bot size={20} color="#fff" />
          </div>
          <div className="chatbot-header-info">
            <div className="chatbot-header-top-row">
              <span className="chatbot-header-name">{BOT_NAME}</span>
              <span className="chatbot-version-badge">{BOT_VERSION}</span>
            </div>
            <span className="chatbot-header-tag">
              <span className="chatbot-online-dot" />
              {BOT_TAGLINE}
            </span>
          </div>
          <div className="chatbot-header-actions">
            <button onClick={handleReset} title="Restart chat" className="chatbot-icon-btn">
              <RefreshCw size={15} />
            </button>
            <button onClick={() => setOpen(false)} title="Close" className="chatbot-icon-btn">
              <X size={16} />
            </button>
          </div>
        </div>



        {/* Messages */}
        <div className="chatbot-messages">
          {messages.map((msg) => (
            <div key={msg.id} className={`chatbot-msg chatbot-msg--${msg.from}`}>
              {msg.from === "bot" && (
                <div className="chatbot-bot-avatar">
                  <Bot size={14} color="#fff" />
                </div>
              )}
              <div className="chatbot-bubble-wrap">
                <div
                  className="chatbot-bubble"
                  onClick={handleBubbleClick}
                  dangerouslySetInnerHTML={{ __html: parseMarkdown(msg.text, msg.from === "bot") }}
                />
                {/* Inline Role Select Buttons */}
                {msg.isRoleSelect && (
                  <div className="chatbot-role-btns">
                    <button
                      className="chatbot-role-btn chatbot-role-btn--candidate"
                      onClick={() => selectRole("candidate")}
                    >
                      <img src="/landing/Vector.svg" alt="Candidate" style={{ width: '15px', height: '15px', marginBottom: '1px' }} />
                      <span>I'm a Candidate</span>
                      <span style={{ marginLeft: '1px' }}>→</span>
                    </button>
                    <button
                      className="chatbot-role-btn chatbot-role-btn--recruiter"
                      onClick={() => selectRole("recruiter")}
                    >
                      <img src="/landing/fluent-mdl2_add-work.svg" alt="Recruiter" style={{ width: '15px', height: '15px', marginBottom: '1px' }} />
                      <span>I'm a Recruiter</span>
                      <span style={{ marginLeft: '1px' }}>→</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}

          {typing && (
            <div className="chatbot-msg chatbot-msg--bot">
              <div className="chatbot-bot-avatar">
                <Bot size={14} color="#fff" />
              </div>
              <div className="chatbot-bubble chatbot-bubble--typing">
                <span /><span /><span />
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Quick Chips — only show after role selected */}
        {mode && (
          <div className="chatbot-chips">
            {(() => {
              const currentChips = mode === "recruiter" ? RECRUITER_CHIPS : CANDIDATE_CHIPS;
              const visibleChips = showAllChips ? currentChips : currentChips.slice(0, 4);
              return (
                <>
                  {visibleChips.map((c) => (
                    <button
                      key={c.label}
                      className={`chatbot-chip ${mode === "recruiter" ? "chatbot-chip--recruiter" : ""}`}
                      onClick={() => sendMessage(c.label)}
                    >
                      {c.icon}
                      {c.label}
                    </button>
                  ))}
                  {currentChips.length > 4 && (
                    <button
                      className={`chatbot-chip chatbot-chip--more ${mode === "recruiter" ? "chatbot-chip--recruiter" : ""}`}
                      onClick={() => setShowAllChips((prev) => !prev)}
                    >
                      {showAllChips ? "Show Less" : `+${currentChips.length - 4} More`}
                    </button>
                  )}
                </>
              );
            })()}
          </div>
        )}

        {/* Contact Us Bar (Before Sending) */}
        <div className="chatbot-contact-bar">
          <div className="chatbot-contact-left">
            <span className="chatbot-contact-dot" />
            <span className="chatbot-contact-text">Need help?</span>
          </div>
          <button
            type="button"
            onClick={handleOpenQueryModal}
            className="chatbot-contact-pill"
            title="Have a query AI couldn't solve? Write to PreepX Support team"
          >
            <Mail size={13} />
            <span>Contact Us</span>
          </button>
        </div>

        {/* Input */}
        <div className="chatbot-input-row">
          <input
            ref={inputRef}
            className="chatbot-input"
            placeholder="Ask about pricing, features, interview..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendMessage(input)}
          />
          <button
            className="chatbot-send-btn"
            onClick={() => sendMessage(input)}
            disabled={!input.trim()}
            aria-label="Send"
          >
            <Send size={16} />
          </button>
        </div>
      </div>

      {open && <div className="chatbot-overlay" onClick={() => setOpen(false)} />}

      {/* Support / Query Modal */}
      {showQueryModal && (
        <div
          className="chatbot-modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget && !submittingQuery) {
              setShowQueryModal(false);
            }
          }}
        >
          <div className="chatbot-modal-card" role="dialog" aria-modal="true" aria-labelledby="chatbot-query-modal-title">
            {/* Header */}
            <div className="chatbot-modal-header">
              <div className="chatbot-modal-header-content">
                <div className="chatbot-modal-header-icon">
                  <Mail size={18} />
                </div>
                <div>
                  <h3 id="chatbot-query-modal-title" className="chatbot-modal-title">Contact PreepX Support</h3>
                  <p className="chatbot-modal-subtitle">
                    Have a query AI couldn't solve? Write to our team directly.
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="chatbot-modal-close"
                onClick={() => !submittingQuery && setShowQueryModal(false)}
                disabled={submittingQuery}
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSendQuery} className="chatbot-modal-form">
              <div className="chatbot-modal-body">
                {/* Support Team Info Badge */}
                <div className="chatbot-modal-info-pill">
                  <span className="chatbot-modal-info-dot" />
                  <span>Direct message to <strong>PreepX Support Team</strong></span>
                </div>

                {queryError && (
                  <div className="chatbot-modal-error-alert">
                    <AlertTriangle size={15} />
                    <span>{queryError}</span>
                  </div>
                )}

                {/* Name */}
                <div className="chatbot-modal-form-group">
                  <label className="chatbot-modal-label">
                    Your Name <span className="chatbot-modal-label-req">*</span>
                  </label>
                  <input
                    type="text"
                    className="chatbot-modal-input"
                    value={queryForm.name}
                    onChange={(e) =>
                      setQueryForm((prev) => ({ ...prev, name: e.target.value }))
                    }
                    placeholder="Enter your name"
                    required
                    disabled={submittingQuery}
                  />
                </div>

                {/* Email */}
                <div className="chatbot-modal-form-group">
                  <label className="chatbot-modal-label">
                    Your Email Address <span className="chatbot-modal-label-req">*</span>
                  </label>
                  <input
                    type="email"
                    className="chatbot-modal-input"
                    value={queryForm.email}
                    onChange={(e) =>
                      setQueryForm((prev) => ({ ...prev, email: e.target.value }))
                    }
                    placeholder="name@example.com"
                    required
                    disabled={submittingQuery}
                  />
                </div>

                {/* Subject */}
                <div className="chatbot-modal-form-group">
                  <label className="chatbot-modal-label">
                    Subject <span className="chatbot-modal-label-req">*</span>
                  </label>
                  <input
                    type="text"
                    className="chatbot-modal-input"
                    value={queryForm.subject}
                    onChange={(e) =>
                      setQueryForm((prev) => ({ ...prev, subject: e.target.value }))
                    }
                    placeholder="e.g. Account issue, assessment doubt, pricing"
                    required
                    disabled={submittingQuery}
                  />
                </div>

                {/* Query / Message */}
                <div className="chatbot-modal-form-group">
                  <label className="chatbot-modal-label">
                    Your Query / Message <span className="chatbot-modal-label-req">*</span>
                  </label>
                  <textarea
                    rows={4}
                    className="chatbot-modal-textarea"
                    value={queryForm.message}
                    onChange={(e) =>
                      setQueryForm((prev) => ({ ...prev, message: e.target.value }))
                    }
                    placeholder="Tell us what you need help with or what AI couldn't resolve..."
                    required
                    disabled={submittingQuery}
                  />
                </div>
              </div>

              {/* Footer */}
              <div className="chatbot-modal-footer">
                <button
                  type="button"
                  className="chatbot-modal-btn-cancel"
                  onClick={() => setShowQueryModal(false)}
                  disabled={submittingQuery}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="chatbot-modal-btn-submit"
                  disabled={submittingQuery}
                >
                  {submittingQuery ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      <span>Sending...</span>
                    </>
                  ) : (
                    <>
                      <Send size={14} />
                      <span>Send Query</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );

  return ReactDOM.createPortal(chatContent, document.body);
}
