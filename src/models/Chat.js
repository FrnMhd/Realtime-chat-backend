const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const ChatSchema = new Schema({
  participants: [{ type: Schema.Types.ObjectId, ref: 'User', required: true }],
  isGroup: { type: Boolean, default: false },
  groupName: { type: String, default: null },
  lastMessage: {
    type: Schema.Types.ObjectId,
    ref: 'Message',
    default: null
  },
  // optional metadata for quick queries
  unreadCounts: { type: Map, of: Number, default: {} },
}, { timestamps: true });

// Ensure two-user chat uniqueness (for 1:1)
// This enforces unique pair regardless of order via a normalizedId
ChatSchema.pre('save', function(next) {
  if (!this.isGroup && this.participants && this.participants.length === 2) {
    // create a consistent key stored in a virtual field? (we won't persist)
    // uniqueness index on array isn't trivial; we'll use an application-level check when creating 1:1 chats
  }
  next();
});

// Static: find or create 1:1 chat
ChatSchema.statics.findOrCreateOneToOne = async function(userA, userB) {
  const Chat = this;
  // Try to find chat where both participants match
  const existing = await Chat.findOne({ isGroup: false, participants: { $all: [userA, userB], $size: 2 }});
  if (existing) return existing;
  // create
  const chat = new Chat({ participants: [userA, userB], isGroup: false });
  await chat.save();
  return chat;
};

// Helper to get chats for a user, populated with lastMessage & partner
ChatSchema.statics.getUserChats = async function(userId, limit = 50) {
  return this.find({ participants: userId })
    .sort({ updatedAt: -1 })
    .limit(limit)
    .populate({
      path: 'lastMessage',
      populate: { path: 'sender', select: 'username avatarUrl' }
    })
    .lean();
};

module.exports = mongoose.model('Chat', ChatSchema);
