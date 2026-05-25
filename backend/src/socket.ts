import type { Server as HttpServer } from "http";
import { Server } from "socket.io";
import logger from "./utils/logger";

let io: Server | null = null;

const getRoomName = (sessionId: number | string) =>
  `attendance-session-${sessionId}`;

export const initSocket = (server: HttpServer) => {
  if (io) return io;

  io = new Server(server, {
    cors: {
      origin: process.env.FRONTEND_URL || "http://localhost:5173",
      credentials: true,
    },
  });

  io.on("connection", (socket) => {
    socket.on("attendance:join", (payload: { sessionId?: number | string }) => {
      if (!payload?.sessionId) return;
      socket.join(getRoomName(payload.sessionId));
    });

    socket.on("attendance:leave", (payload: { sessionId?: number | string }) => {
      if (!payload?.sessionId) return;
      socket.leave(getRoomName(payload.sessionId));
    });

    socket.on("disconnect", () => {
      // No-op: keep logs quiet unless needed.
    });
  });

  logger.info("Socket.IO server initialized");
  return io;
};

export const emitAttendanceRecognized = (payload: {
  sessionId: number | string;
  userId: string;
  studentId?: number;
  studentCode?: string;
  name: string;
  confidence?: number | null;
  time: string;
}) => {
  if (!io) return;
  io.to(getRoomName(payload.sessionId)).emit("attendance:recognized", payload);
};

export const emitAttendanceCheckout = (payload: {
  sessionId: number | string;
  studentId: number;
  studentCode?: string;
  name: string;
  checkOutTime: string;
  durationMinutes: number;
  confidenceScore?: number | null;
}) => {
  if (!io) return;
  io.to(getRoomName(payload.sessionId)).emit("attendance:checkout", payload);
};
