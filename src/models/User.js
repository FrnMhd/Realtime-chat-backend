const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const UserSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true, trim: true, index: true },
  email:    { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  passwordHash: { type: String, required: true },
  avatarUrl: { type: String, default: null },
  status: { type: String, enum: ['online','offline','away','busy'], default: 'offline' },
  lastSeenAt: { type: Date, default: null },
  // optional: simple preferences
  prefs: {
    darkMode: { type: Boolean, default: false }
  }
}, { timestamps: true });

// Instance method to compare password
UserSchema.methods.verifyPassword = function(plain) {
  return bcrypt.compare(plain, this.passwordHash);
};

// Static: create user (hashing centralized)
UserSchema.statics.createUser = async function({ username, email, password, avatarUrl }) {
  const salt = await bcrypt.genSalt(10);
  const hash = await bcrypt.hash(password, salt);
  const user = new this({ username, email, passwordHash: hash, avatarUrl });
  return user.save();
};

// Optional: toJSON cleanup
UserSchema.methods.toPublicJSON = function() {
  const obj = this.toObject();
  delete obj.passwordHash;
  return obj;
};

module.exports = mongoose.model('User', UserSchema);
