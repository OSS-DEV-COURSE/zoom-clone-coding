import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import cors from "cors";
import express from "express";
import { Server } from "socket.io";

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: ["http://localhost:5173"],
    methods: ["GET", "POST"],
  },
});

const PORT = process.env.PORT || 4000;
const ROOM_ID_LENGTH = 8;
const rooms = new Map();

app.use(
  cors({
    origin: "http://localhost:5173",
  }),
);
app.use(express.json());

function createRoomId() {
  return randomUUID().replace(/-/g, "").slice(0, ROOM_ID_LENGTH).toUpperCase();
}

function ensureRoom(roomId) {
  const normalizedRoomId = roomId.trim();

  if (!rooms.has(normalizedRoomId)) {
    rooms.set(normalizedRoomId, {
      createdAt: new Date().toISOString(),
      participants: new Map(),
    });
  }

  return rooms.get(normalizedRoomId);
}

function removeParticipant(socket) {
  const roomId = socket.data.roomId;

  if (!roomId) {
    return;
  }

  const room = rooms.get(roomId);

  if (!room) {
    return;
  }

  room.participants.delete(socket.id);

  if (room.participants.size === 0) {
    rooms.delete(roomId);
  }
}

app.get("/api/health", (_request, response) => {
  response.json({ ok: true });
});

app.post("/api/rooms", (_request, response) => {
  let roomId = createRoomId();

  while (rooms.has(roomId)) {
    roomId = createRoomId();
  }

  rooms.set(roomId, {
    createdAt: new Date().toISOString(),
    participants: new Map(),
  });

  response.status(201).json({
    roomId,
  });
});

io.on("connection", (socket) => {
  socket.on("join-room", ({ roomId, userId, nickname }) => {
    const normalizedRoomId = roomId?.trim();
    const normalizedUserId = userId?.trim();
    const normalizedNickname = nickname?.trim();

    if (!normalizedRoomId || !normalizedUserId || !normalizedNickname) {
      return;
    }

    const room = ensureRoom(normalizedRoomId);

    socket.data.roomId = normalizedRoomId;
    socket.data.userId = normalizedUserId;
    socket.data.nickname = normalizedNickname;

    room.participants.set(socket.id, {
      userId: normalizedUserId,
      nickname: normalizedNickname,
    });

    socket.join(normalizedRoomId);
    socket.to(normalizedRoomId).emit("user-joined", {
      userId: normalizedUserId,
      nickname: normalizedNickname,
    });
  });

  socket.on("leave-room", () => {
    const roomId = socket.data.roomId;
    const userId = socket.data.userId;

    if (!roomId || !userId) {
      return;
    }

    socket.to(roomId).emit("user-left", {
      userId,
    });
    socket.leave(roomId);
    removeParticipant(socket);
    delete socket.data.roomId;
    delete socket.data.userId;
    delete socket.data.nickname;
  });

  socket.on("user-media-state-changed", ({
    roomId,
    userId,
    isAudioEnabled,
    isVideoEnabled,
  }) => {
    const normalizedRoomId = roomId?.trim() || socket.data.roomId;
    const normalizedUserId = userId?.trim() || socket.data.userId;
    const nickname = socket.data.nickname;

    if (
      !normalizedRoomId ||
      !normalizedUserId ||
      typeof isAudioEnabled !== "boolean" ||
      typeof isVideoEnabled !== "boolean"
    ) {
      return;
    }

    socket.to(normalizedRoomId).emit("user-media-state-updated", {
      userId: normalizedUserId,
      nickname,
      isAudioEnabled,
      isVideoEnabled,
    });
  });

  socket.on("disconnect", () => {
    const roomId = socket.data.roomId;
    const userId = socket.data.userId;

    if (!roomId || !userId) {
      return;
    }

    socket.to(roomId).emit("user-left", {
      userId,
    });
    removeParticipant(socket);
  });
});

httpServer.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
