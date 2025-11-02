const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const MessageSchema = new Schema({
  chatId: { type: Schema.Types.ObjectId, ref: 'Chat', required: true, index: true },
  sender: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  content: { type: String, required: true }, // can be encrypted string
  contentType: { type: String, enum: ['text','image','file','system'], default: 'text' },
  meta: { type: Schema.Types.Mixed, default: {} }, // e.g., { filename, size, url }
  status: { type: String, enum: ['sent','delivered','read'], default: 'sent' },
  deliveredTo: [{ type: Schema.Types.ObjectId, ref: 'User' }], // recipients who got delivered
  readBy: [{ type: Schema.Types.ObjectId, ref: 'User' }] // users who read it
}, { timestamps: true });

// Compound index for efficient history retrieval (chat + createdAt)
MessageSchema.index({ chatId: 1, createdAt: -1 });
MessageSchema.index({ sender: 1, createdAt: -1 });

// Mark message as delivered/read
MessageSchema.methods.markDelivered = function(userId) {
  if (!this.deliveredTo.includes(userId)) {
    this.deliveredTo.push(userId);
  }
  if (this.status === 'sent') this.status = 'delivered';
  return this.save();
};
MessageSchema.methods.markRead = function(userId) {
  if (!this.readBy.includes(userId)) this.readBy.push(userId);
  this.status = 'read';
  return this.save();
};

// Static: fetch paginated messages (cursor-based)
MessageSchema.statics.fetchMessages = async function(chatId, { beforeId=null, limit=30 }) {
  const query = { chatId };
  if (beforeId) {
    const beforeMsg = await this.findById(beforeId).select('createdAt');
    if (beforeMsg) query.createdAt = { $lt: beforeMsg.createdAt };
  }
  const messages = await this.find(query)
    .sort({ createdAt: -1 })
    .limit(limit)
    .populate('sender', 'username avatarUrl')
    .lean();
  // return in chronological order
  return messages.reverse();
};

module.exports = mongoose.model('Message', MessageSchema);
