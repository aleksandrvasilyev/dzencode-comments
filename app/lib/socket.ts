import { io, type Socket } from "socket.io-client";
import { API_ORIGIN } from "./api";

let socket: Socket | null = null;

/** Lazily connects to the backend `comments` namespace (singleton). */
export function getCommentsSocket(): Socket {
  if (!socket) {
    socket = io(`${API_ORIGIN}/comments`, {
      transports: ["websocket"],
      autoConnect: true,
    });
  }
  return socket;
}
