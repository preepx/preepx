const mongoose = require("mongoose");

const presetQuestionSchema = new mongoose.Schema(
  {
    question: { type: String, required: true, trim: true },
    expectedPoints: { type: String, default: "", trim: true },
    difficulty: {
      type: String,
      enum: ["easy", "medium", "hard"],
      default: "medium",
    },
  },
  { _id: true }
);

const interviewPresetSchema = new mongoose.Schema(
  {
    recruiterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Recruiter",
      required: true,
      index: true,
    },
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    role: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    description: {
      type: String,
      default: "",
      trim: true,
    },
    interviewType: {
      type: String,
      enum: ["technical", "behavioral", "mixed"],
      default: "technical",
    },
    difficulty: {
      type: String,
      enum: ["easy", "medium", "hard"],
      default: "medium",
    },
    questionCount: {
      type: Number,
      default: function () {
        return this.questions ? this.questions.length : 10;
      },
    },
    questions: [presetQuestionSchema],
    usageCount: {
      type: Number,
      default: 0,
    },
    isDefault: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

interviewPresetSchema.index({ recruiterId: 1, role: 1 });
interviewPresetSchema.index({ recruiterId: 1, createdAt: -1 });

module.exports = mongoose.model("InterviewPreset", interviewPresetSchema);
