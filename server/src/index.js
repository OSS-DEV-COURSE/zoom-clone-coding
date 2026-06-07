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

function getRoomSnapshot(roomId) {
  const room = rooms.get(roomId);

  if (!room) {
    return null;
  }

  return {
    roomId,
    createdAt: room.createdAt,
    participantCount: room.participants.size,
    participants: Array.from(room.participants.values()),
  };
}

function broadcastRoomState(roomId) {
  const roomSnapshot = getRoomSnapshot(roomId);

  if (!roomSnapshot) {
    return;
  }

  io.to(roomId).emit("room-state", roomSnapshot);
}

function removeParticipant(roomId, participantId) {
  const room = rooms.get(roomId);

  if (!room) {
    return;
  }

  room.participants.delete(participantId);

  if (room.participants.size === 0) {
    rooms.delete(roomId);
    return;
  }

  broadcastRoomState(roomId);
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

app.get("/api/rooms/:roomId", (request, response) => {
  const roomId = request.params.roomId.toUpperCase();
  const roomSnapshot = getRoomSnapshot(roomId);

  if (!roomSnapshot) {
    response.status(404).json({
      message: "존재하지 않는 회의방입니다.",
    });
    return;
  }

  response.json(roomSnapshot);
});

io.on("connection", (socket) => {
  socket.on("join-room", ({ roomId, participantName }, callback) => {
    const normalizedRoomId = roomId?.toUpperCase();
    const normalizedName = participantName?.trim();
    const room = rooms.get(normalizedRoomId);

    if (!normalizedRoomId || !room) {
      callback?.({
        ok: false,
        message: "회의방을 찾을 수 없습니다.",
      });
      return;
    }

    if (!normalizedName) {
      callback?.({
        ok: false,
        message: "표시 이름을 입력해주세요.",
      });
      return;
    }

    socket.data.roomId = normalizedRoomId;
    socket.data.participantId = socket.id;

    room.participants.set(socket.id, {
      id: socket.id,
      name: normalizedName,
      joinedAt: new Date().toISOString(),
      isMicEnabled: false,
      isCameraEnabled: false,
    });

    socket.join(normalizedRoomId);
    callback?.({
      ok: true,
      room: getRoomSnapshot(normalizedRoomId),
      participantId: socket.id,
    });
    broadcastRoomState(normalizedRoomId);
  });

  socket.on("update-media-state", ({ isMicEnabled, isCameraEnabled }) => {
    const roomId = socket.data.roomId;
    const room = rooms.get(roomId);
    const participant = room?.participants.get(socket.id);

    if (!roomId || !room || !participant) {
      return;
    }

    room.participants.set(socket.id, {
      ...participant,
      isMicEnabled: Boolean(isMicEnabled),
      isCameraEnabled: Boolean(isCameraEnabled),
    });

    broadcastRoomState(roomId);
  });

  socket.on("leave-room", () => {
    const roomId = socket.data.roomId;

    if (!roomId) {
      return;
    }

    socket.leave(roomId);
    delete socket.data.roomId;
    delete socket.data.participantId;
    removeParticipant(roomId, socket.id);
  });

  socket.on("disconnect", () => {
    const roomId = socket.data.roomId;

    if (!roomId) {
      return;
    }

    removeParticipant(roomId, socket.id);
  });
});

httpServer.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
