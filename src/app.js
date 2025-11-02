require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const cors = require('cors');


const app = express();
app.use(cors({
  origin: ["http://127.0.0.1:5500", "http://localhost:3000"],
  credentials: true
}));
app.use(express.json());


const authRoutes = require("./routes/auth");
app.use("/api/auth", authRoutes);

const messageRoutes = require("./routes/Messages");
app.use("/api/messages", messageRoutes);

const chatRoutes = require("./routes/chat");
app.use("/api/chat", chatRoutes);


const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: ["http://127.0.0.1:5500", "http://localhost:3000"], // match your client origin
    methods: ["GET", "POST"],
    credentials: true
  }
});

const jwt = require("jsonwebtoken");
const JWT_SECRET = process.env.JWT_SECRET || "supersecretkey";

io.use((socket, next) => {
  const token = socket.handshake.auth?.token; // from client
  console.log('Socket auth token:', token);
  if (!token) return next(new Error("No token"));

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    socket.user = decoded;
    next();
  } catch (err) {
    next(new Error("Invalid token"));
  }
});



// attach socket handlers in ./socket.js
require('./socket')(io);

const PORT = process.env.PORT || 4000;
mongoose.connect(process.env.MONGO_URI).then(()=>{
  server.listen(PORT, ()=>console.log('Server up on', PORT));
});
