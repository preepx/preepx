const InterviewPreset = require("../../../models/InterviewPreset");
const Job = require("../../../models/Job");
const Recruiter = require("../../../models/Recruiter");
const aiService = require("../../services/ai.service");
const { NotFoundError, BadRequestError } = require("../../common/exceptions/customErrors");
const { logRecruiterAction } = require("./recruiterAudit.helper");

const DEFAULT_STARTER_PRESETS = [
  {
    title: "Software Developer Intern — Core Technical",
    role: "Software Developer Intern",
    description: "Standard technical screening covering data structures, debugging, API fundamentals, and clean code practices.",
    interviewType: "technical",
    difficulty: "medium",
    questions: [
      { question: "Can you explain the difference between synchronous and asynchronous execution in JavaScript/Node.js, and provide a real-world use case?", expectedPoints: "Event loop, non-blocking I/O, callbacks, Promises, async/await.", difficulty: "medium" },
      { question: "How would you design a RESTful API for a simple user management system with authentication?", expectedPoints: "HTTP verbs (GET, POST, PUT, DELETE), status codes (200, 201, 401, 404), JWT token authentication.", difficulty: "medium" },
      { question: "Explain how database indexing works and why it improves query performance, along with potential trade-offs.", expectedPoints: "B-Tree structures, faster lookups on indexed fields, write overhead, index storage cost.", difficulty: "medium" },
      { question: "Describe a challenging bug you encountered in a recent project. What was your step-by-step approach to identifying and fixing it?", expectedPoints: "Reproducing issue, log inspection, breakpoints, isolated testing, root cause resolution.", difficulty: "medium" },
      { question: "What is the difference between SQL (relational) and NoSQL (document) databases, and when would you choose one over the other?", expectedPoints: "ACID vs BASE, schema rigidity vs flexibility, joins vs denormalization, horizontal scaling.", difficulty: "medium" },
      { question: "How do you handle error handling and input validation in backend applications to prevent unexpected crashes?", expectedPoints: "Try-catch blocks, centralized error middleware, validation libraries (Joi/Zod), HTTP 400 responses.", difficulty: "medium" },
      { question: "What are the core principles of Object-Oriented Programming (OOP) and how have you applied them in code?", expectedPoints: "Encapsulation, Abstraction, Inheritance, Polymorphism with code example.", difficulty: "easy" },
      { question: "Explain Git version control best practices when collaborating on a team feature branch.", expectedPoints: "Atomic commits, pull requests, resolving merge conflicts, branch naming conventions.", difficulty: "easy" },
      { question: "How do you ensure web application security against common vulnerabilities like SQL Injection and Cross-Site Scripting (XSS)?", expectedPoints: "Parameterized queries/ORMs, input sanitization, CSP headers, avoiding innerHTML.", difficulty: "hard" },
      { question: "Where do you see yourself technically contributing during your internship, and how do you approach learning unfamiliar technologies?", expectedPoints: "Self-driven curiosity, official documentation, mentorship engagement, practical prototyping.", difficulty: "easy" },
    ],
  },
  {
    title: "Software Developer Intern – MERN Stack",
    role: "Software Developer Intern – MERN Stack",
    description: "Full-stack evaluation covering React components, state management, Express REST endpoints, and MongoDB schemas.",
    interviewType: "technical",
    difficulty: "medium",
    questions: [
      { question: "Explain the Virtual DOM in React and how the reconciliation process optimizes UI re-renders.", expectedPoints: "Diffing algorithm, fiber reconciliation, minimizing direct DOM manipulation, batching.", difficulty: "medium" },
      { question: "How do React hooks like useEffect and useMemo work, and how do you prevent infinite re-render loops?", expectedPoints: "Dependency arrays, cleanup functions, memoization, shallow equality checks.", difficulty: "medium" },
      { question: "How do you structure Express middleware for authentication, logging, and error handling?", expectedPoints: "req, res, next chain, JWT verification middleware, centralized error handling.", difficulty: "medium" },
      { question: "In MongoDB, how do you model relationships between collections (embedding vs referencing) and when is each appropriate?", expectedPoints: "One-to-few vs one-to-many, 16MB document limit, join cost with $lookup, read performance.", difficulty: "medium" },
      { question: "How do you manage client-side state in complex React applications (Context API vs Redux/Zustand)?", expectedPoints: "Prop drilling avoidance, store dispatching, selectors, performance re-renders.", difficulty: "medium" },
      { question: "What strategies do you use for optimizing page load speed and asset bundle size in modern React applications?", expectedPoints: "Code splitting (React.lazy), tree shaking, image compression, memoization.", difficulty: "hard" },
      { question: "Explain the difference between authentication (401) and authorization (403) with a MERN stack implementation example.", expectedPoints: "Identity verification vs permission checks (RBAC), token claims.", difficulty: "easy" },
      { question: "How do you implement CORS securely in an Express backend serving a separate React frontend?", expectedPoints: "CORS middleware, allowed origins whitelist, credential headers, pre-flight OPTIONS.", difficulty: "easy" },
      { question: "Describe how you write modular, clean REST API controllers and services in Node.js.", expectedPoints: "Separation of route, controller, service, and database model layers.", difficulty: "medium" },
      { question: "Walk through how you would build a real-time notification or chat feature in a MERN application.", expectedPoints: "WebSockets / Socket.io, connection handshakes, room broadcasting, database persistence.", difficulty: "hard" },
    ],
  },
  {
    title: "Marketing Intern — Strategy & Campaign Execution",
    role: "Marketing Intern",
    description: "Evaluates marketing funnel understanding, social media campaign planning, campus engagement, and basic analytics.",
    interviewType: "mixed",
    difficulty: "medium",
    questions: [
      { question: "What is the primary purpose of a marketing funnel, and how do you guide prospects from awareness to conversion?", expectedPoints: "Top of funnel (TOFU awareness), MOFU consideration, BOFU conversion, retention.", difficulty: "easy" },
      { question: "If you had a ₹10,000 budget to market PreepX to college students, what channels would you prioritize and why?", expectedPoints: "Campus ambassadors, student WhatsApp/Telegram groups, Instagram reels, targeted local influencers.", difficulty: "medium" },
      { question: "Which metrics would you track to measure the success of an organic social media campaign?", expectedPoints: "Engagement rate, click-through rate (CTR), impressions, reach, website referrals, conversion rate.", difficulty: "easy" },
      { question: "Describe a successful social media post or campaign you created or observed recently. What made it resonate with the audience?", expectedPoints: "Hook/headline, relatable storytelling, visual aesthetic, clear call-to-action.", difficulty: "easy" },
      { question: "How would you handle negative feedback or critical comments on a public brand post?", expectedPoints: "Empathy, prompt acknowledgment, taking discussion to private channels, constructive resolution.", difficulty: "medium" },
      { question: "What tools have you used for graphic design, content scheduling, or marketing analytics (e.g., Canva, Meta Business Suite, Google Analytics)?", expectedPoints: "Familiarity with design tools, scheduling workflows, interpreting basic metrics.", difficulty: "easy" },
      { question: "How do you research competitor messaging and identify unique differentiation angles for our product?", expectedPoints: "Feature comparison, reading customer reviews, pricing analysis, identifying value gaps.", difficulty: "medium" },
      { question: "How do you prioritize multiple marketing deadlines when managing concurrent content calendars and event launches?", expectedPoints: "Urgency vs impact matrix, calendar scheduling, proactive communication, task checklists.", difficulty: "medium" },
      { question: "How would you structure a 30-day content plan to generate student signups for a coding placement test?", expectedPoints: "Teaser week, value/tips week, countdown with urgency, social proof with testimonials.", difficulty: "medium" },
      { question: "Why are you interested in this Marketing internship and what specific impact do you hope to make here?", expectedPoints: "Understanding company mission, enthusiasm for digital marketing, willingness to execute.", difficulty: "easy" },
    ],
  },
  {
    title: "Campus Ambassador — Student Community & Outreach",
    role: "Campus Ambassador",
    description: "Evaluates leadership, public speaking, campus network reach, event organization, and student recruitment skills.",
    interviewType: "behavioral",
    difficulty: "easy",
    questions: [
      { question: "Describe your current campus involvement, clubs, or student communities you actively participate in.", expectedPoints: "Club memberships, leadership roles, active student social circles, college network.", difficulty: "easy" },
      { question: "How would you explain the value of PreepX AI mock interviews to a classmate who is anxious about placement season?", expectedPoints: "Relatable tone, highlighting judgment-free voice practice, instant feedback, real interview readiness.", difficulty: "easy" },
      { question: "Describe the key steps you would take to plan and execute a campus workshop or webinar that drives genuine student registrations.", expectedPoints: "Date & venue planning, faculty/club permissions, poster distribution, WhatsApp outreach, reminder pings.", difficulty: "medium" },
      { question: "How would you measure the return on investment (ROI) or effectiveness of your campus ambassador activities?", expectedPoints: "Total signups generated via referral code, attendees at sessions, active interview completions.", difficulty: "medium" },
      { question: "If student interest in a campus contest drops after day one, what creative tactics would you use to re-energize participation?", expectedPoints: "Spot prizes, leaderboard highlights, peer challenges, sharing success stories.", difficulty: "medium" },
      { question: "Tell us about a time you had to persuade peers or team members to support an idea they were initially hesitant about.", expectedPoints: "Active listening, addressing concerns, framing shared benefits, collaborative leadership.", difficulty: "medium" },
      { question: "How would you leverage college WhatsApp groups and student forums ethically without coming across as spammy?", expectedPoints: "Value-first posting, answering doubts, sharing free resources before asking for signups.", difficulty: "medium" },
      { question: "What challenges do students in your university commonly face during technical placement preparation?", expectedPoints: "Lack of mock interview practice, ATS resume rejection, DSA confidence, communication anxiety.", difficulty: "easy" },
      { question: "How would you handle a situation where a student has technical trouble using the platform during a live college event?", expectedPoints: "Calm troubleshooting, directing to support, noting down details, ensuring follow-up.", difficulty: "easy" },
      { question: "Why do you want to represent PreepX on your campus, and what personal skills do you want to develop through this role?", expectedPoints: "Leadership, event management, networking, public communication, resume building.", difficulty: "easy" },
    ],
  },
  {
    title: "UI/UX Design Intern — Product & Visual Design",
    role: "UI/UX Design Intern",
    description: "Evaluates user research, wireframing, Figma component libraries, responsive design, and user-centric problem solving.",
    interviewType: "technical",
    difficulty: "medium",
    questions: [
      { question: "Walk me through your design process from receiving a product feature brief to delivering final high-fidelity Figma files.", expectedPoints: "Problem definition, user personas, wireframing, prototyping, user testing, handoff.", difficulty: "medium" },
      { question: "How do you maintain design consistency across web and mobile using Figma design systems and auto-layout?", expectedPoints: "Tokens (colors, typography, spacing), component variants, auto-layout rules, style guides.", difficulty: "medium" },
      { question: "What is the difference between UX (User Experience) and UI (User Interface), and how do they inform each other?", expectedPoints: "Information architecture and user journey vs visual aesthetics and typography/color.", difficulty: "easy" },
      { question: "Describe a time when usability testing or user feedback made you completely rethink a design decision.", expectedPoints: "Identifying friction points, analyzing user recordings, iterating on layout for clarity.", difficulty: "medium" },
      { question: "How do you design for accessibility (a11y) and ensure your interfaces are usable for all audiences?", expectedPoints: "WCAG color contrast ratios, screen reader labeling, touch target sizes, readable font hierarchy.", difficulty: "medium" },
      { question: "How do you collaborate with frontend engineers to ensure your designs are implemented accurately in code?", expectedPoints: "Design tokens, Figma dev mode, responsive break points, inspectable assets, QA reviews.", difficulty: "easy" },
      { question: "What heuristics or usability principles (e.g., Nielsen Norman) do you keep in mind when designing complex forms or dashboards?", expectedPoints: "Visibility of system status, error prevention, recognition over recall, consistency.", difficulty: "medium" },
      { question: "How do you balance aesthetic delight with performance and simplicity in web application interfaces?", expectedPoints: "Avoiding visual clutter, progressive disclosure, fast cognitive processing.", difficulty: "medium" },
      { question: "Show or describe a favorite product whose UX you admire. What specific details make it so intuitive?", expectedPoints: "Micro-interactions, clear feedback loops, intuitive navigation, frictionless onboarding.", difficulty: "easy" },
      { question: "Where do you turn for design inspiration, and how do you stay updated with current web design trends?", expectedPoints: "Mobbin, Dribbble, Behance, design case studies, design system repositories.", difficulty: "easy" },
    ],
  },
  {
    title: "Business Analyst Intern — Requirements & Data Analysis",
    role: "Business Analyst Intern",
    description: "Evaluates stakeholder requirement gathering, user stories, process mapping, and basic SQL/data-driven insights.",
    interviewType: "mixed",
    difficulty: "medium",
    questions: [
      { question: "How do you elicit and translate ambiguous stakeholder business needs into clear technical requirements or user stories?", expectedPoints: "Interviews, workshops, INVEST criteria, acceptance criteria, Gherkin/BDD format.", difficulty: "medium" },
      { question: "What is the difference between a functional requirement and a non-functional requirement? Give examples of both.", expectedPoints: "What system does (user login, submit test) vs how system behaves (response time, security, uptime).", difficulty: "easy" },
      { question: "Describe how you create process flow diagrams or UML diagrams to visualize an end-to-end user workflow.", expectedPoints: "BPMN swimlanes, decision nodes, activity diagrams, sequence diagrams.", difficulty: "medium" },
      { question: "If a company's candidate drop-off rate between application and assessment is 40%, how would you investigate the root cause?", expectedPoints: "Funnel analysis, drop-off steps, user survey, technical friction check, cohort breakdown.", difficulty: "medium" },
      { question: "What experience do you have with data analysis tools such as Excel, SQL, Tableau, or Power BI?", expectedPoints: "VLOOKUP/XLOOKUP, Pivot tables, SQL SELECT/JOIN/GROUP BY, dashboard visualization.", difficulty: "easy" },
      { question: "How do you handle conflicting priorities or requirements from different department stakeholders?", expectedPoints: "Impact vs effort matrix, business value alignment, data-backed trade-offs, MoSCoW prioritization.", difficulty: "medium" },
      { question: "Explain the difference between Agile Scrum and Waterfall methodologies, and the role of a BA in sprint ceremonies.", expectedPoints: "Iterative sprints vs linear phases, backlog grooming, sprint planning, retrospective.", difficulty: "easy" },
      { question: "How do you validate that a newly deployed software feature meets the original business objectives?", expectedPoints: "UAT (User Acceptance Testing), test cases, KPI tracking post-launch, user feedback.", difficulty: "medium" },
      { question: "Describe a project where you used data to recommend a tangible process or product improvement.", expectedPoints: "Hypothesis, data gathering, statistical/trend analysis, recommendations, outcome.", difficulty: "medium" },
      { question: "Why are you interested in becoming a Business Analyst and what industries or problems excite you most?", expectedPoints: "Passion for bridging business and technology, problem solving, continuous learning.", difficulty: "easy" },
    ],
  },
  {
    title: "Software Tester Intern — QA & Test Automation",
    role: "Software Tester Intern",
    description: "Evaluates test case creation, manual testing methodologies, API testing with Postman, and defect life cycle tracking.",
    interviewType: "technical",
    difficulty: "medium",
    questions: [
      { question: "What is the difference between functional testing, integration testing, and regression testing?", expectedPoints: "Individual feature validation vs component interaction vs ensuring updates don't break existing features.", difficulty: "easy" },
      { question: "How do you write a comprehensive test case for a user login and password reset feature?", expectedPoints: "Test ID, preconditions, steps to reproduce, test data, expected result, actual result, pass/fail status.", difficulty: "easy" },
      { question: "Explain the Bug Life Cycle from initial discovery to closure.", expectedPoints: "New, Assigned, Open, In Progress, Fixed, Retest, Verified/Closed, Reopened.", difficulty: "easy" },
      { question: "What is Boundary Value Analysis (BVA) and Equivalence Class Partitioning (ECP)? Give a concrete example.", expectedPoints: "Testing min/max edges (e.g. 0, 1, 99, 100, 101) and dividing input data into valid/invalid partitions.", difficulty: "medium" },
      { question: "How do you perform API testing using Postman, and what HTTP status codes and headers do you verify?", expectedPoints: "Request bodies, GET/POST/PUT/DELETE verbs, 200/201/400/401/404/500 codes, response payload schema.", difficulty: "medium" },
      { question: "What is the difference between Black Box testing and White Box testing?", expectedPoints: "Testing functionality without seeing code vs testing internal structure, code branches, and logic.", difficulty: "easy" },
      { question: "How do you test a web application for cross-browser and cross-device responsiveness issues?", expectedPoints: "Chrome DevTools device emulation, testing Safari/Firefox/Edge, checking breakpoints and tap targets.", difficulty: "medium" },
      { question: "Describe a tricky or intermittent bug you found in the past. How did you isolate and document it for developers?", expectedPoints: "Capturing console logs, network payloads, screen recordings, exact step-by-step reproduction instructions.", difficulty: "medium" },
      { question: "What are the advantages of automated testing over manual testing, and what tests would you automate first?", expectedPoints: "Speed, repeatability, regression coverage, CI/CD pipelines; automating smoke and regression tests first.", difficulty: "medium" },
      { question: "Why is quality assurance critical to a product's reputation, and what motivates you about software testing?", expectedPoints: "Preventing costly production outages, protecting user trust, attention to detail.", difficulty: "easy" },
    ],
  },
];

const cleanRoleString = (roleStr) => {
  if (!roleStr) return "";
  return roleStr.replace(/\(.*?\)/g, "").trim();
};

const ensureStarterPresets = async (recruiterId) => {
  if (!recruiterId) return;
  const recruiter = await Recruiter.findById(recruiterId).select("companyId").lean();
  const companyId = recruiter?.companyId || null;

  for (const starter of DEFAULT_STARTER_PRESETS) {
    const cleanRole = cleanRoleString(starter.role);
    const existing = await InterviewPreset.findOne({
      recruiterId,
      role: { $regex: new RegExp(`^${cleanRole.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") },
    });
    if (!existing) {
      try {
        await InterviewPreset.create({
          ...starter,
          recruiterId,
          companyId,
          questionCount: starter.questions.length,
          isDefault: true,
          usageCount: 0,
        });
      } catch (err) {
        console.error("Failed to seed starter interview preset:", starter.role, err);
      }
    }
  }
};

const getPresets = async (recruiterId, query = {}) => {
  await ensureStarterPresets(recruiterId);

  const filter = { recruiterId };

  if (query.role && query.role !== "all") {
    const cleanRole = cleanRoleString(query.role);
    const escaped = cleanRole.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = [
      { role: { $regex: new RegExp(escaped, "i") } },
      { title: { $regex: new RegExp(escaped, "i") } },
    ];
  }

  if (query.search && query.search.trim()) {
    const s = query.search.trim();
    filter.$or = [
      { title: { $regex: s, $options: "i" } },
      { role: { $regex: s, $options: "i" } },
      { description: { $regex: s, $options: "i" } },
      { "questions.question": { $regex: s, $options: "i" } },
    ];
  }

  const presets = await InterviewPreset.find(filter)
    .sort({ isDefault: -1, updatedAt: -1 })
    .lean();

  return presets;
};

const getDistinctRoles = async (recruiterId) => {
  await ensureStarterPresets(recruiterId);

  const [jobRoles, presetRoles] = await Promise.all([
    Job.distinct("role", { recruiterId }),
    InterviewPreset.distinct("role", { recruiterId }),
  ]);

  const standardRoles = DEFAULT_STARTER_PRESETS.map((p) => p.role);

  const allRoles = Array.from(new Set([...jobRoles, ...presetRoles, ...standardRoles]))
    .filter(Boolean)
    .map((r) => r.trim())
    .filter((r) => r.length > 0)
    .sort();

  return allRoles;
};

const getPresetById = async (recruiterId, presetId) => {
  const preset = await InterviewPreset.findOne({ _id: presetId, recruiterId }).lean();
  if (!preset) throw new NotFoundError("Interview question preset not found");
  return preset;
};

const createPreset = async (recruiterId, body, req) => {
  if (!body.title || !body.title.trim()) {
    throw new BadRequestError("Preset title is required");
  }
  if (!body.role || !body.role.trim()) {
    throw new BadRequestError("Job role is required");
  }

  const cleanRole = cleanRoleString(body.role);
  const questions = Array.isArray(body.questions)
    ? body.questions
        .map((q) => {
          if (typeof q === "string") return { question: q.trim(), expectedPoints: "", difficulty: body.difficulty || "medium" };
          return {
            question: (q.question || "").trim(),
            expectedPoints: (q.expectedPoints || "").trim(),
            difficulty: q.difficulty || body.difficulty || "medium",
          };
        })
        .filter((q) => q.question.length > 0)
    : [];

  if (questions.length === 0) {
    throw new BadRequestError("At least one question is required to save a preset");
  }

  const recruiter = await Recruiter.findById(recruiterId).select("companyId").lean();

  // Check if an existing preset already exists for this role to avoid duplicates
  let preset = await InterviewPreset.findOne({
    recruiterId,
    role: { $regex: new RegExp(`^${cleanRole.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") },
  });

  if (preset) {
    preset.title = body.title.trim();
    preset.role = cleanRole;
    preset.description = (body.description || preset.description || "").trim();
    preset.interviewType = body.interviewType || preset.interviewType;
    preset.difficulty = body.difficulty || preset.difficulty;
    preset.questions = questions;
    preset.questionCount = questions.length;
    await preset.save();
    logRecruiterAction(req, "INTERVIEW_PRESET_UPDATED", "SUCCESS", { presetId: preset._id, role: preset.role, count: questions.length });
    return preset;
  }

  preset = await InterviewPreset.create({
    recruiterId,
    companyId: recruiter?.companyId || null,
    title: body.title.trim(),
    role: cleanRole,
    description: (body.description || "").trim(),
    interviewType: body.interviewType || "technical",
    difficulty: body.difficulty || "medium",
    questionCount: questions.length,
    questions,
    isDefault: Boolean(body.isDefault),
  });

  logRecruiterAction(req, "INTERVIEW_PRESET_CREATED", "SUCCESS", { presetId: preset._id, role: preset.role, count: questions.length });
  return preset;
};

const updatePreset = async (recruiterId, presetId, body, req) => {
  const preset = await InterviewPreset.findOne({ _id: presetId, recruiterId });
  if (!preset) throw new NotFoundError("Interview question preset not found");

  if (body.title && body.title.trim()) preset.title = body.title.trim();
  if (body.role && body.role.trim()) preset.role = cleanRoleString(body.role);
  if (body.description !== undefined) preset.description = (body.description || "").trim();
  if (body.interviewType) preset.interviewType = body.interviewType;
  if (body.difficulty) preset.difficulty = body.difficulty;

  if (Array.isArray(body.questions)) {
    const formatted = body.questions
      .map((q) => {
        if (typeof q === "string") return { question: q.trim(), expectedPoints: "", difficulty: preset.difficulty };
        return {
          question: (q.question || "").trim(),
          expectedPoints: (q.expectedPoints || "").trim(),
          difficulty: q.difficulty || preset.difficulty,
        };
      })
      .filter((q) => q.question.length > 0);

    if (formatted.length === 0) {
      throw new BadRequestError("At least one question is required in a preset");
    }
    preset.questions = formatted;
    preset.questionCount = formatted.length;
  }

  await preset.save();
  logRecruiterAction(req, "INTERVIEW_PRESET_UPDATED", "SUCCESS", { presetId: preset._id, role: preset.role, count: preset.questions.length });
  return preset;
};

const deletePreset = async (recruiterId, presetId, req) => {
  const preset = await InterviewPreset.findOneAndDelete({ _id: presetId, recruiterId });
  if (!preset) throw new NotFoundError("Interview question preset not found");
  logRecruiterAction(req, "INTERVIEW_PRESET_DELETED", "SUCCESS", { presetId });
  return { message: "Preset deleted successfully" };
};

const generateQuestionsOnDemand = async (recruiterId, options = {}, req) => {
  const count = Math.min(20, Math.max(3, Number(options.count) || 10));
  const rawRole = options.role || options.jobRole || "Software Developer";
  const role = cleanRoleString(rawRole);
  const interviewType = options.interviewType || "technical";
  const difficulty = options.difficulty || "medium";
  const customPrompt = options.customPrompt || options.prompt || "";

  let jobContext = "";
  if (options.jobId) {
    const job = await Job.findOne({ _id: options.jobId, recruiterId }).lean();
    if (job) {
      jobContext = `
Job Title: ${job.title}
Job Role: ${job.role}
Required Skills: ${(job.requiredSkills || job.skills || []).join(", ")}
Description: ${job.description || ""}
`;
    }
  }

  const prompt = `You are a senior technical hiring manager and expert interviewer creating an AI interview question set.
Target Job Role: ${role}
Interview Type: ${interviewType}
Difficulty Level: ${difficulty}
${jobContext ? `Context:\n${jobContext}` : ""}
${customPrompt ? `Special Focus / Custom Topic: "${customPrompt}"` : ""}

Generate exactly ${count} highly relevant, professional, and practical interview questions designed to evaluate candidate competence.
For each question, provide concise expected key concepts or points the candidate should touch upon.

Return ONLY valid JSON matching this schema without markdown or text outside JSON:
{
  "questions": [
    {
      "question": "Clear, direct interview question text",
      "expectedPoints": "Key concepts, techniques, or examples candidate should discuss",
      "difficulty": "${difficulty}"
    }
  ]
}`;

  try {
    const data = await aiService.generateJson(prompt, { temperature: 0.65 }, req);
    let questions = data?.questions || data?.data || (Array.isArray(data) ? data : []);
    if (!Array.isArray(questions) || questions.length === 0) {
      throw new Error("No questions returned by AI");
    }
    return questions.slice(0, count).map((q) => ({
      question: typeof q === "string" ? q : q.question,
      expectedPoints: q.expectedPoints || "",
      difficulty: q.difficulty || difficulty,
    }));
  } catch (err) {
    console.error("AI question generation error:", err);
    return [
      { question: `Can you walk me through your core background and hands-on experience in ${role}?`, expectedPoints: "Architecture, frameworks, past projects, role responsibilities", difficulty },
      { question: "Describe a complex technical or operational challenge you solved recently. What was your step-by-step approach?", expectedPoints: "Root cause analysis, debugging/problem solving, outcome measurement", difficulty },
      { question: `What best practices and testing methodologies do you follow to ensure high quality in ${role} deliverables?`, expectedPoints: "Testing, code reviews, documentation, performance monitoring", difficulty },
      { question: "How do you approach learning and applying a completely new framework, library, or tool when required by a project?", expectedPoints: "Documentation review, prototyping, community engagement, quick adaptation", difficulty },
      { question: "Can you give an example of how you collaborate with cross-functional team members (e.g., designers, product managers, or backend engineers)?", expectedPoints: "Clear communication, agile sprint participation, constructive feedback", difficulty },
      { question: "How do you handle tight deadlines or shifting project requirements while maintaining quality standards?", expectedPoints: "Prioritization, transparent communication, MVP focus", difficulty },
      { question: `What metrics or outcomes do you use to evaluate your personal success in ${role} assignments?`, expectedPoints: "Code quality, bug rates, stakeholder satisfaction, timely delivery", difficulty },
      { question: "Describe a situation where you had a differing opinion from a colleague. How did you resolve it professionally?", expectedPoints: "Active listening, objective criteria, team consensus, empathy", difficulty },
      { question: `What current trends or upcoming technologies in ${role} are you most excited about exploring?`, expectedPoints: "Industry awareness, self-driven learning, technical passion", difficulty },
      { question: "What are your core expectations from our engineering team, culture, and mentorship?", expectedPoints: "Growth mindset, collaborative spirit, clear expectations", difficulty },
    ].slice(0, count);
  }
};

module.exports = {
  cleanRoleString,
  getPresets,
  getDistinctRoles,
  getPresetById,
  createPreset,
  updatePreset,
  deletePreset,
  generateQuestionsOnDemand,
};
