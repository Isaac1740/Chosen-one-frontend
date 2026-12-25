"use client";

import { usePathname } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { chat } from "@/lib/api";
import { chatSocket } from "@/lib/ws";

export const UNREAD_POLL_MS = 30_000;

interface ChatContextValue {
  unread: number;
  /** Tells the server the chat has been seen (CHAT-009). */
  markRead: () => Promise<void>;
}

const ChatContext = createContext<ChatContextValue>({ unread: 0, markRead: async () => {} });

export function useUnreadChat(): ChatContextValue {
  return useContext(ChatContext);
}

/** Lives as long as the signed-in shell: owns the socket's lifetime and the unread badge. */
export function ChatProvider({ userId, children }: { userId: string; children: ReactNode }) {
  const onChat = usePathname() === "/chat";
  const [count, setCount] = useState(0);
  // Bumped by every local change so a slower poll cannot overwrite it with an older number.
  const version = useRef(0);
  const reading = useRef<Promise<unknown>>(Promise.resolve());
  const onChatRef = useRef(onChat);

  useEffect(() => {
    onChatRef.current = onChat;
  }, [onChat]);

  useEffect(() => {
    const unsubscribe = chatSocket.subscribe({
      message: (message) => {
        if (message.senderId === userId || onChatRef.current) return;
        version.current += 1;
        setCount((value) => value + 1);
      },
    });
    chatSocket.start();
    return () => {
      unsubscribe();
      chatSocket.close();
    };
  }, [userId]);

  const markRead = useCallback(() => {
    version.current += 1;
    const request = chat.markRead().then(
      (remaining) => {
        version.current += 1;
        setCount(remaining);
      },
      // The next poll corrects the badge.
      () => {},
    );
    reading.current = request;
    return request;
  }, []);

  // Poll on every page change and every 30 s, except while the chat itself is open.
  useEffect(() => {
    if (onChat) return;
    let current = true;
    async function poll() {
      await reading.current;
      const started = version.current;
      try {
        const next = await chat.unreadCount();
        if (current && started === version.current) setCount(next);
      } catch {
        // Keep the last known number; api.ts already handles a lost session.
      }
    }
    void poll();
    const timer = setInterval(poll, UNREAD_POLL_MS);
    return () => {
      current = false;
      clearInterval(timer);
    };
  }, [onChat]);

  const value = useMemo(
    () => ({ unread: onChat ? 0 : count, markRead }),
    [onChat, count, markRead],
  );
  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}
