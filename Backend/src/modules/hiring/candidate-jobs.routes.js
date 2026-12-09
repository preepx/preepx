const express = require("express");
const router = express.Router();
const candidateProtect = require("../../../middleware/candidateMiddleware");
const applicationService = require("./application.service");
const interviewService = require("./interview.service");
const eventService = require("./event.service");
const catchAsync = require("../../common/middleware/catchAsync");

router.use(candidateProtect);

router.get("/matched", catchAsync(async (req, res) => {
  const data = await applicationService.listMatchedJobs(req.user);
  res.json({ success: true, data });
}));

router.get("/", catchAsync(async (req, res) => {
  const data = await applicationService.listPublishedJobs({ ...req.query, userId: req.user });
  res.json({ success: true, data });
}));

router.get("/applications/stats", catchAsync(async (req, res) => {
  const data = await applicationService.getApplicationStats(req.user);
  res.json({ success: true, data });
}));

router.get("/applications/me", catchAsync(async (req, res) => {
  const data = await applicationService.getMyApplications(req.user);
  res.json({ success: true, data });
}));

router.get("/saved", catchAsync(async (req, res) => {
  const data = await applicationService.getSavedJobs(req.user);
  res.json({ success: true, data });
}));

router.get("/interviews/me", catchAsync(async (req, res) => {
  const data = await interviewService.getCandidateInterviews(req.user);
  res.json({ success: true, data });
}));

router.get("/events", catchAsync(async (req, res) => {
  const data = await eventService.listEvents({ ...req.query, userId: req.user });
  res.json({ success: true, data });
}));

router.post("/events/:eventId/register", catchAsync(async (req, res) => {
  const data = await eventService.toggleRegisterEvent(req.user, req.params.eventId, req.body);
  res.json({ success: true, data });
}));

router.get("/:jobId", catchAsync(async (req, res) => {
  const data = await applicationService.getPublishedJob(req.params.jobId);
  res.json({ success: true, data });
}));

router.post("/:jobId/apply", catchAsync(async (req, res) => {
  const data = await applicationService.applyToJob(req.user, req.params.jobId);
  res.status(201).json({
    success: true,
    data,
    message: `Application submitted! ${data.matchScore}% match with this role.`,
  });
}));

router.post("/:jobId/save", catchAsync(async (req, res) => {
  const data = await applicationService.toggleSaveJob(req.user, req.params.jobId);
  res.json({ success: true, data });
}));

module.exports = router;
