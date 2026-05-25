import { io, Socket } from "socket.io-client";

const getToken = (): string | null => {
  try {
    const raw = localStorage.getItem("auth-storage");
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.state?.token ?? null;
  } catch {
    return null;
  }
};

const buildSocketUrl = () => {
  const apiUrl = import.meta.env.VITE_API_URL as string | undefined;
  if (apiUrl) {
    return apiUrl.replace(/\/api\/?$/, "");
  }
  return import.meta.env.VITE_SOCKET_URL || "http://localhost:4000";
};

let socket: Socket | null = null;

export const getSocket = () => {
  if (!socket) {
    socket = io(buildSocketUrl(), {
      transports: ["websocket"],
      auth: { token: getToken() },
    });
  }
  return socket;
};

export const disconnectSocket = () => {
  if (!socket) return;
  socket.disconnect();
  socket = null;
};
