const HiringEvent = require("../models/HiringEvent");

const VALID_TYPES = ["Virtual Fair", "Walk-in", "Campus", "Hackathon", "Webinar", "Workshop"];
const VALID_MODES = ["Online", "Offline", "Hybrid"];
const VALID_STATUSES = ["upcoming", "live", "completed", "cancelled"];

const formatDateLabel = (value) => {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
};

const parseTags = (tags) => {
  if (Array.isArray(tags)) {
    return tags.map((t) => String(t).trim()).filter(Boolean);
  }
  if (typeof tags === "string") {
    return tags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
  }
  return [];
};

const normalizeUrl = (url) => {
  const trimmed = String(url || "").trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
};

const buildEventPayload = (body = {}, isUpdate = false) => {
  const payload = {};

  if (!isUpdate || body.title !== undefined) {
    payload.title = String(body.title || "").trim();
  }
  if (!isUpdate || body.type !== undefined) {
    payload.type = VALID_TYPES.includes(body.type) ? body.type : "Virtual Fair";
  }
  if (!isUpdate || body.description !== undefined) {
    payload.description = String(body.description || "").trim();
  }
  if (!isUpdate || body.eventDate !== undefined) {
    const parsed = body.eventDate ? new Date(body.eventDate) : new Date();
    payload.eventDate = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  }
  if (!isUpdate || body.dateLabel !== undefined || body.eventDate !== undefined) {
    const explicitLabel = String(body.dateLabel || "").trim();
    const fallbackLabel = formatDateLabel(payload.eventDate || body.eventDate || new Date());
    payload.dateLabel = explicitLabel || fallbackLabel || "TBA";
  }
  if (!isUpdate || body.time !== undefined) {
    payload.time = String(body.time || "").trim() || "10:00 AM IST";
  }
  if (!isUpdate || body.location !== undefined) {
    payload.location = String(body.location || "").trim() || "Online · Live";
  }
  if (!isUpdate || body.mode !== undefined) {
    payload.mode = VALID_MODES.includes(body.mode) ? body.mode : "Online";
  }
  if (!isUpdate || body.companiesCount !== undefined) {
    const num = Number(body.companiesCount);
    payload.companiesCount = Number.isFinite(num) && num >= 0 ? num : 0;
  }
  if (!isUpdate || body.rolesLabel !== undefined) {
    payload.rolesLabel = String(body.rolesLabel ?? "").trim();
  }
  if (!isUpdate || body.cta !== undefined) {
    payload.cta = String(body.cta || "").trim() || "Register free";
  }
  if (!isUpdate || body.organizer !== undefined) {
    payload.organizer = String(body.organizer || "").trim() || "PreepX Career Network";
  }
  if (!isUpdate || body.tags !== undefined) {
    payload.tags = parseTags(body.tags);
  }
  if (!isUpdate || body.imageUrl !== undefined) {
    payload.imageUrl = String(body.imageUrl || "").trim();
  }
  if (!isUpdate || body.meetingOrPassUrl !== undefined) {
    payload.meetingOrPassUrl = normalizeUrl(body.meetingOrPassUrl);
  }
  if (!isUpdate || body.status !== undefined) {
    payload.status = VALID_STATUSES.includes(body.status) ? body.status : "upcoming";
  }
  if (!isUpdate || body.isLive !== undefined || body.status !== undefined) {
    if (body.isLive !== undefined) {
      payload.isLive = Boolean(body.isLive);
    } else if (payload.status) {
      payload.isLive = payload.status === "live";
    }
  }

  return payload;
};

const getAdminEvents = async (_req, res) => {
  try {
    const events = await HiringEvent.find()
      .sort({ isLive: -1, eventDate: 1, createdAt: -1 })
      .lean();
    const formatted = events.map((ev) => ({
      ...ev,
      registrationsCount: Array.isArray(ev.registeredUsers) ? ev.registeredUsers.length : 0,
    }));
    res.json(formatted);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch events", error: error.message });
  }
};

const createAdminEvent = async (req, res) => {
  try {
    const payload = buildEventPayload(req.body, false);
    if (!payload.title) {
      return res.status(400).json({ message: "Event title is required" });
    }
    const created = await HiringEvent.create(payload);
    res.status(201).json({
      ...created.toObject(),
      registrationsCount: 0,
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to create event", error: error.message });
  }
};

const updateAdminEvent = async (req, res) => {
  try {
    const payload = buildEventPayload(req.body, true);
    if (payload.title !== undefined && !payload.title) {
      return res.status(400).json({ message: "Event title cannot be empty" });
    }
    const updated = await HiringEvent.findByIdAndUpdate(
      req.params.id,
      { $set: payload },
      { new: true, runValidators: true }
    ).lean();

    if (!updated) {
      return res.status(404).json({ message: "Event not found" });
    }

    res.json({
      ...updated,
      registrationsCount: Array.isArray(updated.registeredUsers) ? updated.registeredUsers.length : 0,
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to update event", error: error.message });
  }
};

const deleteAdminEvent = async (req, res) => {
  try {
    const deleted = await HiringEvent.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: "Event not found" });
    }
    res.json({ message: "Event deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Failed to delete event", error: error.message });
  }
};

const uploadEventImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No image file provided" });
    }
    res.json({ imageUrl: req.file.path });
  } catch (error) {
    res.status(500).json({ message: "Image upload failed", error: error.message });
  }
};

module.exports = {
  getAdminEvents,
  createAdminEvent,
  updateAdminEvent,
  deleteAdminEvent,
  uploadEventImage,
};
