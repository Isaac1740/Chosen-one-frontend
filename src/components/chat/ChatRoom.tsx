"use client";

import {
  Fragment,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { useUnreadChat } from "@/components/chat/ChatProvider";
import { EmojiPicker } from "@/components/chat/EmojiPicker";
import { MessageBubble } from "@/components/chat/MessageBubble";
import { useChatMessages } from "@/components/chat/useChatMessages";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { TextArea } from "@/components/ui/Input";
import { LoadingState } from "@/components/ui/LoadingState";
import { PageHeading } from "@/components/ui/PageHeading";
import { chat } from "@/lib/api";
import { useCurrentUser } from "@/lib/auth";
import { cx } from "@/lib/cx";
import { toApiError } from "@/lib/errors";
import { formatDay } from "@/lib/format";
import { chatSocket, type ChatMessage, type ChatStatus } from "@/lib/ws";

const MAX_LENGTH = 2000; // CHAT-011, OQ-54
const MARK_READ_DELAY_MS = 800;
const NEAR_BOTTOM_PX = 80;

const STATUS_TEXT: Record<ChatStatus, string> = {
  open: "Connected",
  connecting: "Connecting…",
  reconnecting: "Reconnecting…",
  offline: "Disconnected",
};

const subscribe = (change: () => void) => chatSocket.subscribe({ status: change });

/** Marks the chat read on arrival and as new messages are seen, only while the tab is visible. */
function useMarkRead() {
  const { markRead } = useUnreadChat();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const unseen = useRef(false);

  const flush = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    // Not after logout: the socket is closed first, and a request would only get a 401.
    if (!unseen.current || chatSocket.status === "offline") return;
    if (document.visibilityState !== "visible") return;
    unseen.current = false;
    void markRead();
  }, [markRead]);

  useEffect(() => {
    void markRead();
    document.addEventListener("visibilitychange", flush);
    return () => {
      document.removeEventListener("visibilitychange", flush);
      flush();
    };
  }, [markRead, flush]);

  return useCallback(() => {
    unseen.current = true;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(flush, MARK_READ_DELAY_MS);
  }, [flush]);
}

export function ChatRoom() {
  const user = useCurrentUser();
  const status = useSyncExternalStore(
    subscribe,
    () => chatSocket.status,
    () => "connecting" as ChatStatus,
  );
  const slow = useSyncExternalStore(
    subscribe,
    () => chatSocket.slow,
    () => false,
  );
  const [draft, setDraft] = useState("");
  const [sendError, setSendError] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  /** Sent and not yet echoed back, oldest first: the server answers frames in order. */
  const unconfirmed = useRef<string[]>([]);
  /** Still unconfirmed when the connection dropped: saved or not is settled by catching up. */
  const doubtful = useRef<string[]>([]);
  const seen = useMarkRead();

  const onArrival = useCallback(
    (arrived: ChatMessage[]) => {
      for (const message of arrived) {
        if (message.senderId !== user?.id) continue;
        for (const list of [doubtful.current, unconfirmed.current]) {
          const index = list.indexOf(message.text);
          if (index < 0) continue;
          list.splice(index, 1);
          break;
        }
      }
      const others = arrived.filter((message) => message.senderId !== user?.id);
      if (others.length === 0) return;
      seen();
      // Own messages are not announced.
      setAnnouncement(
        others.length === 1
          ? `${others[0].senderName}: ${others[0].text}`
          : `${others.length} new messages`,
      );
    },
    [user?.id, seen],
  );

  const onCaughtUp = useCallback(() => {
    const [lost] = doubtful.current;
    if (!lost) return;
    doubtful.current = [];
    setDraft((current) => current || lost);
    setSendError("The connection dropped before your message was sent. Send it again.");
  }, []);

  const { messages, cursor, error, loadingOlder, loadOlder, retry, setReactions } = useChatMessages(
    onArrival,
    onCaughtUp,
  );

  /** The message whose reaction choices are showing. */
  const [picking, setPicking] = useState<string | null>(null);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const input = useRef<HTMLTextAreaElement>(null);

  const react = useCallback(
    async (messageId: string, emoji: string | null) => {
      setPicking(null);
      try {
        setReactions(messageId, await chat.react(messageId, emoji));
        setSendError(null);
      } catch (cause) {
        setSendError(toApiError(cause).message);
      }
    },
    [setReactions],
  );

  /** Inserts at the cursor, replacing any selection. */
  function addEmoji(emoji: string) {
    const box = input.current;
    const start = box?.selectionStart ?? draft.length;
    const end = box?.selectionEnd ?? draft.length;
    setDraft(draft.slice(0, start) + emoji + draft.slice(end));
    requestAnimationFrame(() => {
      box?.focus();
      box?.setSelectionRange(start + emoji.length, start + emoji.length);
    });
  }

  useEffect(
    () =>
      chatSocket.subscribe({
        // A refused message goes back into the box so nothing typed is lost (NFR-051).
        error: (failure) => {
          const text = unconfirmed.current.shift();
          if (text) setDraft((current) => current || text);
          setSendError(failure.message);
        },
        status: () => {
          if (chatSocket.status !== "open") {
            doubtful.current.push(...unconfirmed.current.splice(0));
          }
        },
      }),
    [],
  );

  // Keep the newest message in view unless the reader has scrolled up; keep the place when
  // older messages are added above.
  const list = useRef<HTMLDivElement>(null);
  const stick = useRef(true);
  const before = useRef<{ firstId?: string; height: number }>({ height: 0 });
  useLayoutEffect(() => {
    const box = list.current;
    if (!box) return;
    const firstId = messages[0]?.id;
    if (stick.current) box.scrollTop = box.scrollHeight;
    else if (before.current.firstId && firstId !== before.current.firstId) {
      box.scrollTop += box.scrollHeight - before.current.height;
    }
    before.current = { firstId, height: box.scrollHeight };
  }, [messages]);

  const connected = status === "open";
  const length = [...draft.trim()].length;
  const tooLong = length > MAX_LENGTH;

  function send(event?: FormEvent) {
    event?.preventDefault();
    const text = draft.trim();
    if (!text || tooLong || !chatSocket.send(text)) return;
    unconfirmed.current.push(text);
    stick.current = true;
    setDraft("");
    setEmojiOpen(false);
    setSendError(null);
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    // Enter sends; Shift+Enter is a new line. Not while an input method is composing.
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    send(event);
  }

  function history() {
    if (cursor === undefined) {
      return error ? <ErrorState message={error.message} onRetry={retry} /> : <LoadingState />;
    }
    return (
      <>
        <div className="py-2 text-center text-xs text-muted">
          {cursor ? (
            <Button variant="secondary" onClick={loadOlder} disabled={loadingOlder}>
              {loadingOlder ? "Loading…" : "Load older messages"}
            </Button>
          ) : (
            messages.length > 0 && "No more messages"
          )}
        </div>
        {error && (
          <div className="mb-2">
            <Alert tone="error">{error.message}</Alert>
          </div>
        )}
        {messages.length === 0 ? (
          <EmptyState title="No messages yet" message="Say hello to the team." icon="✉" />
        ) : (
          <ol className="grid gap-0.5">
            {messages.map((message, index) => {
              const previous = messages[index - 1];
              const day = formatDay(message.createdAt);
              const newDay = !previous || formatDay(previous.createdAt) !== day;
              return (
                <Fragment key={message.id}>
                  {newDay && (
                    <li className="my-2 justify-self-center rounded-lg bg-paper px-3 py-1 text-xs font-semibold text-muted shadow-button">
                      {day}
                    </li>
                  )}
                  <MessageBubble
                    message={message}
                    userId={user?.id}
                    startsGroup={newDay || previous.senderId !== message.senderId}
                    picking={picking === message.id}
                    onPick={setPicking}
                    onReact={react}
                  />
                </Fragment>
              );
            })}
          </ol>
        )}
      </>
    );
  }

  return (
    <>
      <PageHeading
        title="Chat"
        actions={
          <p role="status" className="flex items-center gap-2 text-sm text-muted">
            <span
              aria-hidden="true"
              className={cx("size-2 rounded-full", connected ? "bg-green" : "bg-orange")}
            />
            {STATUS_TEXT[status]}
            {status === "offline" && (
              <Button variant="secondary" onClick={() => chatSocket.start()}>
                Reconnect
              </Button>
            )}
          </p>
        }
      />
      {slow && (
        <div className="mb-3">
          <Alert tone="info">
            The connection was too slow to keep up. Reconnecting and catching up.
          </Alert>
        </div>
      )}
      <div
        className="flex h-[calc(100dvh-15rem)] min-h-96 flex-col overflow-hidden rounded-card border border-line bg-paper"
        onKeyDown={(event) => {
          if (event.key !== "Escape") return;
          setPicking(null);
          setEmojiOpen(false);
        }}
      >
        <div
          ref={list}
          role="region"
          aria-label="Messages"
          tabIndex={0}
          onScroll={(event) => {
            const box = event.currentTarget;
            stick.current = box.scrollHeight - box.scrollTop - box.clientHeight < NEAR_BOTTOM_PX;
          }}
          className="min-h-0 flex-1 overflow-y-auto bg-chat p-3 sm:px-6"
        >
          {history()}
        </div>
        <form method="post" onSubmit={send} className="border-t border-line bg-surface p-3">
          {sendError && (
            <div className="mb-2">
              <Alert tone="error">{sendError}</Alert>
            </div>
          )}
          {emojiOpen && <EmojiPicker onSelect={addEmoji} />}
          <div className="flex items-end gap-2">
            <button
              type="button"
              onClick={() => setEmojiOpen(!emojiOpen)}
              disabled={!connected}
              aria-label="Emoji"
              aria-expanded={emojiOpen}
              className="grid size-10.5 shrink-0 place-items-center rounded-full text-xl hover:bg-hover disabled:opacity-60"
            >
              😊
            </button>
            <TextArea
              ref={input}
              aria-label="Message"
              placeholder={connected ? "Write a message" : "Waiting for the connection…"}
              rows={1}
              value={draft}
              // Read-only rather than disabled, so a brief reconnect does not steal focus.
              readOnly={!connected}
              aria-disabled={!connected}
              aria-invalid={tooLong || undefined}
              aria-describedby="message-help"
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={onKeyDown}
              className="max-h-40 min-h-10.5! rounded-3xl! py-2 aria-disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={!connected || !draft.trim() || tooLong}
              aria-label="Send"
              className="grid size-10.5 shrink-0 place-items-center rounded-full bg-accent text-lg text-white hover:bg-accent-hover disabled:opacity-50"
            >
              <span aria-hidden="true">➤</span>
            </button>
          </div>
          <p id="message-help" className={cx("mt-1 text-xs", tooLong ? "text-red" : "text-muted")}>
            Enter sends, Shift+Enter adds a line.
            {length > MAX_LENGTH - 200 && ` ${length} / ${MAX_LENGTH} characters.`}
          </p>
        </form>
      </div>
      <div aria-live="polite" className="sr-only" data-testid="chat-announcer">
        {announcement}
      </div>
    </>
  );
}
