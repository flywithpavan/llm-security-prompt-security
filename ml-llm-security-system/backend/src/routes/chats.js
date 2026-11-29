const express = require("express");
const ChatSession = require("../models/ChatSession");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();
router.use(requireAuth);

function serialize(session) {
  return {
    id: session.client_id,
    title: session.title,
    messages: session.messages,
    createdAt: new Date(session.created_at).getTime(),
    updatedAt: new Date(session.updated_at).getTime(),
  };
}

router.get("/", async (req, res, next) => {
  try {
    const sessions = await ChatSession.find({ user_id: req.user.id }).sort({ updated_at: -1 }).lean();
    res.json({ sessions: sessions.map(serialize) });
  } catch (err) { next(err); }
});

// The client sends its complete current list. Replacing only this user's list
// keeps deletes and renames scoped to the signed-in account.
router.put("/", async (req, res, next) => {
  const { sessions } = req.body;
  if (!Array.isArray(sessions) || sessions.length > 100) {
    return res.status(400).json({ error: "sessions must be an array of at most 100 chats" });
  }
  if (sessions.some((session) => !session?.id || typeof session.id !== "string" || session.id.length > 128 || !Array.isArray(session.messages) || session.messages.length > 500) || new Set(sessions.map(s => s.id)).size !== sessions.length) {
    return res.status(400).json({ error: "Each chat must include an id and messages array" });
  }
  try {
    if (sessions.length) {
      await ChatSession.bulkWrite(sessions.map(session => ({ updateOne: {
        filter: { user_id: req.user.id, client_id: session.id },
        update: { $set: {
          title: String(session.title || "New Chat").slice(0, 100), messages: session.messages,
          created_at: Number.isFinite(session.createdAt) ? new Date(session.createdAt) : new Date(),
          updated_at: Number.isFinite(session.updatedAt) ? new Date(session.updatedAt) : new Date(),
        } }, upsert: true,
      }})));
    }
    await ChatSession.deleteMany({ user_id: req.user.id, client_id: { $nin: sessions.map(s => s.id) } });
    res.status(204).end();
  } catch (err) { next(err); }
});

module.exports = router;
