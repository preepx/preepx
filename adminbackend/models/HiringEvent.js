const mongoose = require("mongoose");

const hiringEventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ["Virtual Fair", "Walk-in", "Campus", "Hackathon", "Webinar", "Workshop"],
      default: "Virtual Fair",
    },
    description: { type: String, default: "" },
    dateLabel: { type: String, required: true, trim: true },
    eventDate: { type: Date, default: Date.now },
    time: { type: String, default: "10:00 AM IST" },
    location: { type: String, default: "Online · Live" },
    mode: {
      type: String,
      enum: ["Online", "Offline", "Hybrid"],
      default: "Online",
    },
    companiesCount: { type: Number, default: 1 },
    rolesLabel: { type: String, default: "50+" },
    cta: { type: String, default: "Register free" },
    organizer: { type: String, default: "PreepX Career Network" },
    tags: [{ type: String }],
    imageUrl: { type: String, default: "" },
    meetingOrPassUrl: { type: String, default: "" },
    isLive: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ["upcoming", "live", "completed", "cancelled"],
      default: "upcoming",
    },
    registeredUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "Recruiter" },
  },
  { timestamps: true }
);

hiringEventSchema.index({ status: 1, eventDate: 1 });
hiringEventSchema.index({ type: 1, mode: 1 });

module.exports = mongoose.model("HiringEvent", hiringEventSchema);
