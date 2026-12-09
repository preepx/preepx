const HiringEvent = require("../../../models/HiringEvent");
const { sendNotification } = require("../../../utils/notificationService");
const { NotFoundError } = require("../../common/exceptions/customErrors");

const listEvents = async ({ userId, type, mode, search = "" } = {}) => {
  const filter = { status: { $ne: "cancelled" } };
  if (type && type !== "all" && type !== "registered") {
    filter.type = type;
  }
  if (mode && mode !== "all") {
    filter.mode = mode;
  }
  if (search && search.trim()) {
    const q = search.trim();
    filter.$or = [
      { title: { $regex: q, $options: "i" } },
      { location: { $regex: q, $options: "i" } },
      { organizer: { $regex: q, $options: "i" } },
      { description: { $regex: q, $options: "i" } },
      { tags: { $regex: q, $options: "i" } },
    ];
  }

  const events = await HiringEvent.find(filter)
    .sort({ isLive: -1, eventDate: 1, createdAt: -1 })
    .lean();

  const userStr = userId ? userId.toString() : "";

  return events.map((ev) => {
    const regUsers = ev.registeredUsers || [];
    const registered = Boolean(userStr && regUsers.some((id) => id && id.toString() === userStr));
    const { registeredUsers, ...rest } = ev;
    return {
      ...rest,
      id: ev._id.toString(),
      date: ev.dateLabel,
      loc: ev.location,
      companies: ev.companiesCount,
      roles: ev.rolesLabel,
      registered,
      registrationsCount: regUsers.length,
    };
  });
};

const toggleRegisterEvent = async (userId, eventId, options = {}) => {
  const ev = await HiringEvent.findById(eventId).select("title registeredUsers dateLabel").lean();
  if (!ev) throw new NotFoundError("Event not found");

  const alreadyRegistered = (ev.registeredUsers || []).some(
    (id) => id && id.toString() === userId.toString()
  );

  const registerOnly = options?.action === "register";
  if (registerOnly && alreadyRegistered) {
    return {
      eventId: eventId.toString(),
      registered: true,
      registrationsCount: (ev.registeredUsers || []).length,
    };
  }

  const update = alreadyRegistered && !registerOnly
    ? { $pull: { registeredUsers: userId } }
    : { $addToSet: { registeredUsers: userId } };

  const updated = await HiringEvent.findByIdAndUpdate(eventId, update, {
    new: true,
    select: "registeredUsers",
  }).lean();

  const nextRegistered = registerOnly ? true : !alreadyRegistered;

  if (!alreadyRegistered) {
    await sendNotification(
      userId,
      "Event Registration Confirmed",
      `You are registered for "${ev.title}" (${ev.dateLabel}).`,
      "job",
      "📅"
    ).catch(() => {});
  }

  return {
    eventId: eventId.toString(),
    registered: nextRegistered,
    registrationsCount: (updated?.registeredUsers || []).length,
  };
};

module.exports = {
  listEvents,
  toggleRegisterEvent,
};
