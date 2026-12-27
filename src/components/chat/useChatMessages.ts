"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { chat, type ApiError } from "@/lib/api";
import { toApiError } from "@/lib/errors";
import { chatSocket, fromRest, mergeMessages, type ChatMessage, type Reaction } from "@/lib/ws";

const PAGE_SIZE = 20;
const CATCH_UP_PAGE_SIZE = 50;
const MAX_CATCH_UP_PAGES = 10;

const sentAt = (message: ChatMessage) => Date.parse(message.createdAt);

/**
 * The room's messages: REST history plus live frames, merged by id. Every time the socket
 * (re)opens, history is fetched again until it overlaps what is shown (CHAT-010).
 */
export function useChatMessages(
  onArrival: (messages: ChatMessage[]) => void,
  /** History has been re-read over an open connection: anything still missing was not saved. */
  onCaughtUp: () => void,
) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  /** undefined: not loaded yet; null: no older messages. */
  const [cursor, setCursor] = useState<string | null>();
  const [error, setError] = useState<ApiError | null>(null);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const known = useRef(new Set<string>());
  const loaded = useRef(false);
  /** Time of the newest message up to which nothing is missing; catch-up starts from here. */
  const upTo = useRef(0);
  /** True while the open connection has been caught up, so live frames leave no gap. */
  const live = useRef(false);
  const syncing = useRef(false);
  const again = useRef(false);
  const arrival = useRef(onArrival);
  const caughtUp = useRef(onCaughtUp);

  useEffect(() => {
    arrival.current = onArrival;
    caughtUp.current = onCaughtUp;
  }, [onArrival, onCaughtUp]);

  const add = useCallback((incoming: ChatMessage[]) => {
    incoming.forEach((message) => known.current.add(message.id));
    setMessages((current) => mergeMessages(current, incoming));
  }, []);

  const setReactions = useCallback((messageId: string, reactions: Reaction[]) => {
    setMessages((current) =>
      current.map((message) => (message.id === messageId ? { ...message, reactions } : message)),
    );
  }, []);

  const advance = useCallback((seen: ChatMessage[]) => {
    for (const message of seen) upTo.current = Math.max(upTo.current, sentAt(message));
  }, []);

  const sync = useCallback(async () => {
    if (syncing.current) {
      again.current = true;
      return;
    }
    syncing.current = true;
    try {
      do {
        again.current = false;
        const connected = chatSocket.status === "open";
        if (!loaded.current) {
          const page = await chat.messages(undefined, PAGE_SIZE);
          const items = page.items.map(fromRest);
          add(items);
          advance(items);
          setCursor(page.next_cursor);
          loaded.current = true;
        } else {
          const missed: ChatMessage[] = [];
          let next: string | undefined;
          let overlapped = false;
          for (let i = 0; i < MAX_CATCH_UP_PAGES && !overlapped; i += 1) {
            const page = await chat.messages(next, CATCH_UP_PAGE_SIZE);
            const items = page.items.map(fromRest);
            // Anything older than `upTo` is ordinary history, left to "Load older messages".
            missed.push(
              ...items.filter((m) => sentAt(m) >= upTo.current && !known.current.has(m.id)),
            );
            // Reactions may have changed while disconnected.
            add(items.filter((m) => known.current.has(m.id)));
            overlapped = items.some((m) => sentAt(m) <= upTo.current);
            next = page.next_cursor ?? undefined;
            if (!next) overlapped = true;
          }
          // Too far behind to bridge: show only the newest block, older pages load on demand.
          if (!overlapped) {
            known.current.clear();
            setMessages([]);
            setCursor(next ?? null);
          }
          add(missed);
          advance(missed);
          if (missed.length) arrival.current(missed);
        }
        setError(null);
        if (connected) {
          live.current = chatSocket.status === "open" && !again.current;
          caughtUp.current();
        }
      } while (again.current);
    } catch (cause) {
      setError(toApiError(cause));
    }
    syncing.current = false;
  }, [add, advance]);

  useEffect(() => {
    const unsubscribe = chatSocket.subscribe({
      reaction: setReactions,
      open: () => void sync(),
      status: () => {
        if (chatSocket.status !== "open") live.current = false;
      },
      message: (message) => {
        const isNew = !known.current.has(message.id);
        add([message]);
        if (live.current) advance([message]);
        if (isNew) arrival.current([message]);
      },
    });
    // State is only set after the request settles.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void sync();
    return unsubscribe;
  }, [add, advance, sync, setReactions]);

  const loadOlder = useCallback(async () => {
    if (!cursor) return;
    setLoadingOlder(true);
    try {
      const page = await chat.messages(cursor, PAGE_SIZE);
      add(page.items.map(fromRest));
      setCursor(page.next_cursor);
      setError(null);
    } catch (cause) {
      setError(toApiError(cause));
    }
    setLoadingOlder(false);
  }, [cursor, add]);

  return { messages, cursor, error, loadingOlder, loadOlder, retry: sync, setReactions };
}
