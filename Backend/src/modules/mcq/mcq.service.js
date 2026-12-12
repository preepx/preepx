const MCQResult = require("../../../models/MCQResult");
const { NotFoundError, BadRequestError } = require("../../common/exceptions/customErrors");
const { awardMcqCompletion } = require("../../../utils/userProgress");

const normalizeAnswerMatch = (qa = {}) => {
  const user = (qa.userAnswer ?? "").toString().trim().toLowerCase();
  const corr = (qa.correctAnswer ?? "").toString().trim().toLowerCase();
  if (!user) return false;
  if (user === corr) return true;

  if (Array.isArray(qa.options)) {
    const corrMatch = corr.match(/^(?:option\s+)?([a-d])$/i);
    if (corrMatch) {
      const idx = corrMatch[1].toLowerCase().charCodeAt(0) - 97;
      if (idx >= 0 && idx < qa.options.length) {
        if (user === (qa.options[idx] ?? "").toString().trim().toLowerCase()) return true;
      }
    }
    const userMatch = user.match(/^(?:option\s+)?([a-d])$/i);
    if (userMatch) {
      const idx = userMatch[1].toLowerCase().charCodeAt(0) - 97;
      if (idx >= 0 && idx < qa.options.length) {
        if (corr === (qa.options[idx] ?? "").toString().trim().toLowerCase()) return true;
      }
    }
  }
  return false;
};

const getAllMcqResults = async (userId) => {
  return await MCQResult.find({ userId })
    .sort({ createdAt: -1 })
    .select("-questionsAndAnswers")
    .lean();
};

const getMcqResultById = async (userId, id) => {
  const result = await MCQResult.findOne({ _id: id, userId }).lean();
  if (!result) throw new NotFoundError("Exam result not found");
  return result;
};

const deleteMcqResult = async (userId, id) => {
  const deleted = await MCQResult.findOneAndDelete({ _id: id, userId });
  if (!deleted) throw new NotFoundError("Exam result not found");
  return deleted;
};

const submitMcqResult = async (userId, payload = {}) => {
  const topic = String(payload.topic || "Company MCQ Exam").trim();
  const rawList = Array.isArray(payload.questionsAndAnswers) ? payload.questionsAndAnswers : [];

  if (rawList.length === 0) {
    throw new BadRequestError("No MCQ answers submitted");
  }

  const questionsAndAnswers = rawList.map((item) => ({
    question: String(item.question || ""),
    options: Array.isArray(item.options) ? item.options.map((o) => String(o ?? "")) : [],
    userAnswer: item.userAnswer != null ? String(item.userAnswer) : "",
    correctAnswer: item.correctAnswer != null ? String(item.correctAnswer) : "",
    explanation: String(item.explanation || "No explanation provided."),
  }));

  const totalQuestions = questionsAndAnswers.length;
  const computedScore = questionsAndAnswers.reduce(
    (sum, qa) => sum + (normalizeAnswerMatch(qa) ? 1 : 0),
    0
  );

  const saved = await MCQResult.create({
    userId,
    topic,
    score: computedScore,
    totalQuestions,
    questionsAndAnswers,
  });

  const rewards = await awardMcqCompletion(userId, {
    score: computedScore,
    totalQuestions,
  });

  return {
    resultId: saved._id,
    result: saved.toObject(),
    score: computedScore,
    totalQuestions,
    questionsAndAnswers,
    pointsEarned: rewards.pointsEarned || 0,
    claimableBadges: rewards.claimableBadges || [],
    level: rewards.level || 1,
    streak: rewards.streak || 0,
  };
};

const getMcqStats = async (userId) => {
  const results = await MCQResult.find({ userId }).sort({ createdAt: -1 }).lean();
  const totalExams = results.length;
  const avgAccuracy = totalExams
    ? Math.round(
        results.reduce((s, r) => s + (r.totalQuestions ? (r.score / r.totalQuestions) * 100 : 0), 0) / totalExams
      )
    : 0;
  const bestScore = totalExams
    ? Math.max(...results.map((r) => (r.totalQuestions ? Math.round((r.score / r.totalQuestions) * 100) : 0)))
    : 0;
  const totalQuestions = results.reduce((s, r) => s + (r.totalQuestions || 0), 0);

  return { totalExams, avgAccuracy, bestScore, totalQuestions, results };
};

module.exports = {
  getAllMcqResults,
  getMcqResultById,
  deleteMcqResult,
  submitMcqResult,
  getMcqStats,
};
