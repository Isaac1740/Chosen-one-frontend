/**
 * The chat WebSocket (CHAT-002, CHAT-010, SEC-060..064). One socket per tab for the whole
 * signed-in app, so the unread badge updates on every page.
 *
 * The socket goes straight to the backend, which never receives this origin's auth cookies. So
 * every connection attempt first asks for a single-use ticket over REST (which refreshes the
 * session once if needed, and reports a lost one) and sends it as the first frame, never in the
 * URL. The socket counts as open once the server answers `ready`.
 */
import { chat, refreshSession, type RestChatMessage, type RestReaction } from "@/lib/api";

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  createdAt: string;
  reactions: Reaction[];
}

export type Reaction = RestReaction;

export type ChatStatus = "offline" | "connecting" | "open" | "reconnecting";

// REST calls the body `message`; socket frames call it `text`. Both become ChatMessage here.
export function fromRest(item: RestChatMessage): ChatMessage {
  return {
    id: item.id,
    senderId: item.sender_id,
    senderName: item.sender_name,
    text: item.message,
    createdAt: item.created_at,
    reactions: item.reactions ?? [],
  };
}

type Frame =
  | { type: "ready" }
  | ({ type: "message"; text: string } & Omit<RestChatMessage, "message">)
  | { type: "reaction"; message_id: string; reactions: Reaction[] }
  | { type: "error"; code: string; message: string };

/** http -> ws, https -> wss. */
export function socketUrl(apiBase: string): string {
  return `${apiBase.replace(/\/+$/, "").replace(/^http/, "ws")}/api/v1/chat/ws`;
}

/** Oldest first, without duplicates; the backend orders by (created_at, id). */
export function mergeMessages(current: ChatMessage[], incoming: ChatMessage[]): ChatMessage[] {
  const byId = new Map(current.map((message) => [message.id, message]));
  for (const message of incoming) byId.set(message.id, message);
  return [...byId.values()].sort(
    (a, b) =>
      Date.parse(a.createdAt) - Date.parse(b.createdAt) ||
      a.createdAt.localeCompare(b.createdAt) ||
      a.id.localeCompare(b.id),
  );
}

export const CLOSE_TOKEN_EXPIRED = 4401;
export const CLOSE_ACCESS_REVOKED = 4403;
export const CLOSE_TOO_SLOW = 1013;

const MAX_DELAY_MS = 30_000;
/** A socket that lived this long was healthy, so a later 4401 is a normal expiry. */
const STABLE_MS = 10_000;
/** 4401s in quick succession before giving up. */
const MAX_AUTH_RETRIES = 3;

export interface ChatListener {
  message?: (message: ChatMessage) => void;
  /** Someone reacted: the full list for that message. */
  reaction?: (messageId: string, reactions: Reaction[]) => void;
  /** A connection opened: the moment to fetch whatever was missed. */
  open?: () => void;
  /** The server refused a frame this socket sent. */
  error?: (error: { code: string; message: string }) => void;
  status?: () => void;
}

export interface ChatSocketDeps {
  url: () => string;
  create: (url: string) => WebSocket;
  /** A fresh single-use ticket; fails if there is no session. */
  ticket: () => Promise<string>;
  refresh: () => Promise<boolean>;
}

export class ChatSocket {
  status: ChatStatus = "offline";
  /** Set when the last drop was because this client could not keep up. */
  slow = false;
  /** Called when the server says this account may no longer use chat. */
  onRevoked: (() => void) | null = null;

  private listeners = new Set<ChatListener>();
  private socket: WebSocket | null = null;
  private running = false;
  /** Invalidates connection attempts that were in progress when the socket was closed. */
  private generation = 0;
  private attempts = 0;
  private authRetries = 0;
  private openedAt = 0;
  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor(private deps: ChatSocketDeps) {}

  subscribe(listener: ChatListener): () => void {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.attempts = 0;
    this.authRetries = 0;
    this.setStatus("connecting");
    void this.connect();
  }

  /** Closes for good (logout, lost session, leaving the app). `start` opens it again. */
  close(): void {
    this.running = false;
    this.generation += 1;
    this.slow = false;
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    const socket = this.socket;
    this.socket = null;
    socket?.close(1000);
    this.setStatus("offline");
  }

  /** False if not connected. Delivery is confirmed by the message coming back. */
  send(text: string): boolean {
    if (this.status !== "open" || !this.socket) return false;
    this.socket.send(JSON.stringify({ type: "message", text }));
    return true;
  }

  private setStatus(status: ChatStatus): void {
    this.status = status;
    this.listeners.forEach((listener) => listener.status?.());
  }

  private async connect(): Promise<void> {
    const generation = ++this.generation;
    this.timer = null;
    let ticket: string;
    try {
      ticket = await this.deps.ticket();
    } catch {
      // A lost session has already called close() through the api layer; otherwise try later.
      if (generation === this.generation) this.retry();
      return;
    }
    if (generation !== this.generation) return;

    const socket = this.deps.create(this.deps.url());
    this.socket = socket;
    socket.onopen = () => {
      if (socket === this.socket) socket.send(JSON.stringify({ type: "auth", ticket }));
    };
    socket.onmessage = (event) => {
      if (socket === this.socket) this.receive(event.data);
    };
    socket.onclose = (event) => {
      if (socket !== this.socket) return;
      this.socket = null;
      void this.dropped(event.code);
    };
  }

  private receive(data: unknown): void {
    let frame: Frame;
    try {
      frame = JSON.parse(String(data)) as Frame;
    } catch {
      return;
    }
    if (frame.type === "ready") {
      this.attempts = 0;
      this.slow = false;
      this.openedAt = Date.now();
      this.setStatus("open");
      this.listeners.forEach((listener) => listener.open?.());
    } else if (frame.type === "message") {
      const { text, ...rest } = frame;
      const message = fromRest({ ...rest, message: text });
      this.listeners.forEach((listener) => listener.message?.(message));
    } else if (frame.type === "reaction") {
      this.listeners.forEach((listener) => listener.reaction?.(frame.message_id, frame.reactions));
    } else if (frame.type === "error") {
      this.listeners.forEach((listener) => listener.error?.(frame));
    }
  }

  private async dropped(code: number): Promise<void> {
    const wasStable = this.openedAt > 0 && Date.now() - this.openedAt >= STABLE_MS;
    this.openedAt = 0;

    if (code === CLOSE_ACCESS_REVOKED) {
      this.close();
      this.onRevoked?.();
      return;
    }
    if (code === CLOSE_TOKEN_EXPIRED) {
      this.authRetries = wasStable ? 1 : this.authRetries + 1;
      if (this.authRetries > MAX_AUTH_RETRIES) {
        this.close();
        return;
      }
      this.setStatus("reconnecting");
      const generation = this.generation;
      try {
        // False means the session is over; the ticket request in connect() then reports it.
        await this.deps.refresh();
      } catch {
        if (generation === this.generation) this.retry();
        return;
      }
      if (generation !== this.generation) return;
      if (this.authRetries === 1) void this.connect();
      else this.retry();
      return;
    }
    this.slow = code === CLOSE_TOO_SLOW;
    this.retry();
  }

  /** Exponential backoff: 1s, 2s, 4s, ... capped at 30s. */
  private retry(): void {
    if (!this.running) return;
    const delay = Math.min(1000 * 2 ** this.attempts, MAX_DELAY_MS);
    this.attempts += 1;
    this.setStatus("reconnecting");
    this.timer = setTimeout(() => void this.connect(), delay);
  }
}

export const chatSocket = new ChatSocket({
  url: () => socketUrl(process.env.NEXT_PUBLIC_API_BASE_URL ?? ""),
  create: (url) => new WebSocket(url),
  ticket: async () => (await chat.wsTicket()).ticket,
  refresh: refreshSession,
});
