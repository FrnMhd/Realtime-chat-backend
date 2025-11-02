const express = require("express");
const router = express.Router();
const Chat = require("../models/Chat");
const User = require("../models/User");
const jwt = require("jsonwebtoken");

const JWT_SECRET = process.env.JWT_SECRET || "supersecretkey";

// simple auth middleware
function auth(req, res, next) {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(401).json({ msg: "No token" });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ msg: "Invalid token" });
  }
}

// create or fetch a 1-to-1 chat
router.post("/start", auth, async (req, res) => {
  try {
    const { otherUserId } = req.body;

    let chat = await Chat.findOne({
      isGroup: false,
      participants: { $all: [req.user.id, otherUserId] },
    })
      .populate("participants", "username email");

    if (!chat) {
      chat = await Chat.create({
        participants: [req.user.id, otherUserId],
        isGroup: false,
      });
    }

    res.json(chat);
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Error creating chat" });
  }
});

// list all chats for user
router.get("/", auth, async (req, res) => {
  try {
    const chats = await Chat.find({
      participants: req.user.id,
    })
      .populate("participants", "username email status")
      .populate("lastMessage");

    res.json(chats);
  } catch (err) {
    res.status(500).json({ msg: "Error fetching chats" });
  }
});

module.exports = router;
