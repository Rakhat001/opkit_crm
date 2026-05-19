import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";
import { io, Socket } from "socket.io-client";
import { useAuth } from "./AuthContext";

export interface ToastType {
  id: string;
  title: string;
  message: string;
  type: "created" | "updated" | "deleted";
}

interface WebSocketContextType {
  socket: Socket | null;
  isConnected: boolean;
  toasts: ToastType[];
  addToast: (
    title: string,
    message: string,
    type: "created" | "updated" | "deleted",
  ) => void;
  removeToast: (id: string) => void;
}

const WebSocketContext = createContext<WebSocketContextType | undefined>(
  undefined,
);

export const WebSocketProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { token, isAuthenticated } = useAuth();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [toasts, setToasts] = useState<ToastType[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (
      title: string,
      message: string,
      type: "created" | "updated" | "deleted",
    ) => {
      const id = Math.random().toString(36).substring(2, 9);
      setToasts((prev) => [...prev, { id, title, message, type }]);

      setTimeout(() => {
        removeToast(id);
      }, 5000);
    },
    [removeToast],
  );

  useEffect(() => {
    if (!isAuthenticated || !token) {
      return;
    }

    const newSocket = io("http://localhost:3001", {
      auth: {
        token: token,
      },
      reconnectionAttempts: 5,
      reconnectionDelay: 2000,
    });

    newSocket.on("connect", () => {
      setIsConnected(true);
      console.log("WS connected to backend gateway");
    });

    newSocket.on("disconnect", () => {
      setIsConnected(false);
      console.log("WS disconnected");
    });

    newSocket.on("connect_error", (err) => {
      setIsConnected(false);
      console.warn("WS Connection error:", err.message);
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
      setSocket(null);
      setIsConnected(false);
    };
  }, [isAuthenticated, token]);

  return (
    <WebSocketContext.Provider
      value={{ socket, isConnected, toasts, addToast, removeToast }}
    >
      {children}
    </WebSocketContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useWebSocket = () => {
  const context = useContext(WebSocketContext);
  if (context === undefined) {
    throw new Error("useWebSocket must be used within a WebSocketProvider");
  }
  return context;
};
