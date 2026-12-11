const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const CompanyPrepQuestion = require("../models/CompanyPrepQuestion");

const COMPANY_QUESTIONS_DIR = path.join(__dirname, "../company_questions");

const readCompanyJsonFile = (slug) => {
  if (!slug || !fs.existsSync(COMPANY_QUESTIONS_DIR)) return null;
  const safeSlug = String(slug).toLowerCase().replace(/[^a-z0-9_-]/g, "");
  const filePath = path.join(COMPANY_QUESTIONS_DIR, `${safeSlug}.json`);
  if (!fs.existsSync(filePath)) return null;

  try {
    const raw = fs.readFileSync(filePath, "utf-8");
    const parsed = JSON.parse(raw);
    const questions = Array.isArray(parsed.questions) ? parsed.questions : [];
    const companyName = parsed.company_name || safeSlug;
    return {
      slug: parsed.slug || safeSlug,
      company_name: companyName,
      questions: questions.map((q) => ({
        ...q,
        slug: q.slug || parsed.slug || safeSlug,
        company_name: q.company_name || companyName,
      })),
    };
  } catch (err) {
    console.error(`Failed to parse company questions file for ${safeSlug}:`, err.message);
    return null;
  }
};

const listAllCompanyJsonFiles = () => {
  if (!fs.existsSync(COMPANY_QUESTIONS_DIR)) return [];
  const files = fs.readdirSync(COMPANY_QUESTIONS_DIR).filter((f) => f.endsWith(".json"));
  return files
    .map((file) => readCompanyJsonFile(file.replace(".json", "")))
    .filter(Boolean);
};

// Get stats for companies (total questions, breakdown by difficulty and type)
exports.getCompanyStats = async (_req, res) => {
  try {
    const result = {};
    const banks = listAllCompanyJsonFiles();

    banks.forEach((bank) => {
      const qs = bank.questions || [];
      result[bank.slug] = {
        total: qs.length,
        byDiff: {
          Easy: qs.filter((q) => q.difficulty === "Easy").length,
          Medium: qs.filter((q) => q.difficulty === "Medium").length,
          Hard: qs.filter((q) => q.difficulty === "Hard").length,
        },
        byType: {
          coding: qs.filter((q) => q.type === "coding").length,
          mcq: qs.filter((q) => q.type === "mcq").length,
          theory: qs.filter((q) => q.type === "theory").length,
        },
      };
    });

    // Include any MongoDB-only company questions only when database is connected
    if (mongoose.connection.readyState === 1) {
      try {
        const dbStats = await CompanyPrepQuestion.aggregate([
          {
            $group: {
              _id: "$slug",
              total: { $sum: 1 },
              Easy: { $sum: { $cond: [{ $eq: ["$difficulty", "Easy"] }, 1, 0] } },
              Medium: { $sum: { $cond: [{ $eq: ["$difficulty", "Medium"] }, 1, 0] } },
              Hard: { $sum: { $cond: [{ $eq: ["$difficulty", "Hard"] }, 1, 0] } },
            },
          },
        ]);
        dbStats.forEach((stat) => {
          if (!result[stat._id]) {
            result[stat._id] = {
              total: stat.total,
              byDiff: { Easy: stat.Easy, Medium: stat.Medium, Hard: stat.Hard },
            };
          }
        });
      } catch {
        // MongoDB optional when reading directly from Qbackend JSON banks
      }
    }

    res.status(200).json(result);
  } catch (error) {
    console.error("Error fetching company stats:", error);
    res.status(500).json({ message: "Failed to fetch stats", error: error.message });
  }
};

// Get all company prep questions (dynamically from Qbackend/src/company_questions/*.json)
exports.getAllQuestions = async (req, res) => {
  try {
    const { company, type, difficulty, topic, search } = req.query;
    let questions = [];

    if (company) {
      const bank = readCompanyJsonFile(company);
      if (bank) {
        questions = bank.questions;
      } else {
        questions = await CompanyPrepQuestion.find({ slug: company }).sort({ createdAt: -1 }).lean();
      }
    } else {
      const banks = listAllCompanyJsonFiles();
      questions = banks.flatMap((b) => b.questions || []);
      if (questions.length === 0) {
        questions = await CompanyPrepQuestion.find().sort({ createdAt: -1 }).lean();
      }
    }

    if (type && type !== "all") {
      questions = questions.filter((q) => q.type === type);
    }
    if (difficulty && difficulty !== "all") {
      questions = questions.filter(
        (q) => String(q.difficulty || "").toLowerCase() === String(difficulty).toLowerCase()
      );
    }
    if (topic && topic !== "all") {
      questions = questions.filter(
        (q) => String(q.topic || "").toLowerCase() === String(topic).toLowerCase()
      );
    }
    if (search && search.trim()) {
      const term = search.trim().toLowerCase();
      questions = questions.filter((q) =>
        `${q.title || ""} ${q.topic || ""} ${q.statement || ""} ${q.prompt || ""}`
          .toLowerCase()
          .includes(term)
      );
    }

    res.status(200).json(questions);
  } catch (error) {
    console.error("Error fetching company prep questions:", error);
    res.status(500).json({ message: "Failed to fetch questions", error: error.message });
  }
};

// Get a single question by ID (from JSON files first, then MongoDB fallback)
exports.getQuestionById = async (req, res) => {
  try {
    const targetId = String(req.params.id);
    const banks = listAllCompanyJsonFiles();
    for (const bank of banks) {
      const match = (bank.questions || []).find((q) => String(q.id || q._id) === targetId);
      if (match) {
        return res.status(200).json(match);
      }
    }

    const question = await CompanyPrepQuestion.findById(req.params.id);
    if (!question) {
      return res.status(404).json({ message: "Question not found" });
    }
    res.status(200).json(question);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch question", error: error.message });
  }
};

// Create a new question
exports.createQuestion = async (req, res) => {
  try {
    const newQuestion = new CompanyPrepQuestion(req.body);
    const savedQuestion = await newQuestion.save();
    res.status(201).json(savedQuestion);
  } catch (error) {
    res.status(500).json({ message: "Failed to create question", error: error.message });
  }
};

// Update a question
exports.updateQuestion = async (req, res) => {
  try {
    const updatedQuestion = await CompanyPrepQuestion.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    if (!updatedQuestion) {
      return res.status(404).json({ message: "Question not found" });
    }
    res.status(200).json(updatedQuestion);
  } catch (error) {
    res.status(500).json({ message: "Failed to update question", error: error.message });
  }
};

// Delete a question
exports.deleteQuestion = async (req, res) => {
  try {
    const deletedQuestion = await CompanyPrepQuestion.findByIdAndDelete(req.params.id);
    if (!deletedQuestion) {
      return res.status(404).json({ message: "Question not found" });
    }
    res.status(200).json({ message: "Question deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Failed to delete question", error: error.message });
  }
};
