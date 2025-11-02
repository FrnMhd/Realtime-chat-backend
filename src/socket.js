const Message = require('./models/Message');
const Chat = require('./models/Chat');
const mongoose = require('mongoose');

module.exports = (io) => {
  io.on('connection', (socket) => {
    const userId = socket.user.id; // set in io.use auth middleware

    socket.on('send_message', async (payload) => {
      // payload: { chatId, to, content, contentType='text' }
      try {
        // 1) Optionally encrypt: payload.content = encrypt(...)
        // 2) Create message and update chat atomically in a transaction
        const session = await mongoose.startSession();
        session.startTransaction();
        const msg = await Message.create([{
          chatId: payload.chatId,
          sender: userId,
          content: payload.content,
          contentType: payload.contentType || 'text'
        }], { session });

        // update chat lastMessage + touched time
        await Chat.findByIdAndUpdate(payload.chatId, { lastMessage: msg[0]._id }, { session });

        await session.commitTransaction();
        session.endSession();

        // 3) Emit to participants (use rooms user:<id>)
        io.to(`chat:${payload.chatId}`).emit('receive_message', {
          _id: msg[0]._id,
          chatId: payload.chatId,
          sender: userId,
          content: payload.content,
          createdAt: msg[0].createdAt
        });

      } catch (err) {
        console.error('send_message error', err);
        socket.emit('error_message', { error: 'message_failed' });
      }
    });

    // join chat rooms when a user opens a chat
    socket.on('join_chat', ({ chatId }) => {
      socket.join(`chat:${chatId}`);
    });

    // typing
    socket.on('typing', ({ chatId }) => {
      socket.to(`chat:${chatId}`).emit('typing', { from: userId });
    });
  });
};
