import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ChatSocket, fromRest, mergeMessages, socketUrl, type ChatMessage } from "@/lib/ws";

class FakeSocket {
  onopen: (() => void) | null = null;
  onmessage: ((event: { data: string }) => void) | null = null;
  onclose: ((event: { code: number }) => void) | null = null;
  sent: string[] = [];
  close = vi.fn();
  send = (data: string) => void this.sent.push(data);
  drop = (code: number) => this.onclose?.({ code });
}

let sockets: FakeSocket[];
const refresh = vi.fn(async () => true);
const ensureSession = vi.fn(async () => undefined);
const make = () =>
  new ChatSocket({
    url: () => "ws://api.test/api/v1/chat/ws",
    create: () => {
      sockets.push(new FakeSocket());
      return sockets.at(-1) as unknown as WebSocket;
    },
    ensureSession,
    refresh,
  });
const tick = (ms = 0) => vi.advanceTimersByTimeAsync(ms);
const last = () => sockets.at(-1)!;

beforeEach(() => {
  sockets = [];
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
});

describe("chat socket", () => {
  it("derives the socket URL from the API base", () => {
    expect(socketUrl("http://localhost:8000/")).toBe("ws://localhost:8000/api/v1/chat/ws");
    expect(socketUrl("https://api.example.com")).toBe("wss://api.example.com/api/v1/chat/ws");
  });

  it("gives socket frames and REST items the same shape", async () => {
    const socket = make();
    const received: ChatMessage[] = [];
    socket.subscribe({ message: (m) => received.push(m) });
    socket.start();
    await tick();
    const shared = {
      id: "1",
      sender_id: "u",
      sender_name: "Ravi",
      created_at: "2026-01-01Z",
      reactions: [],
    };
    last().onmessage!({ data: JSON.stringify({ type: "message", text: "hi", ...shared }) });
    expect(received).toEqual([fromRest({ ...shared, message: "hi" })]);
  });

  it("passes a reaction frame on to listeners", async () => {
    const socket = make();
    const reaction = vi.fn();
    socket.subscribe({ reaction });
    socket.start();
    await tick();
    const reactions = [{ user_id: "u", user_name: "Ravi", emoji: "👍" }];
    last().onmessage!({ data: JSON.stringify({ type: "reaction", message_id: "1", reactions }) });
    expect(reaction).toHaveBeenCalledWith("1", reactions);
  });

  it("backs off 1s, 2s, 4s up to 30s and resets after a successful connection", async () => {
    const socket = make();
    socket.start();
    await tick();
    for (const delay of [1000, 2000, 4000, 8000, 16000, 30000, 30000]) {
      const before = sockets.length;
      last().drop(1006);
      await tick(delay - 1);
      expect(sockets).toHaveLength(before);
      await tick(1);
      expect(sockets).toHaveLength(before + 1);
    }
    last().onopen!();
    last().drop(1006);
    const before = sockets.length;
    await tick(1000);
    expect(sockets).toHaveLength(before + 1);
  });

  it("refreshes then reconnects on 4401, a bounded number of times", async () => {
    const socket = make();
    socket.start();
    await tick();
    last().drop(4401);
    await tick();
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(sockets).toHaveLength(2);
    for (let i = 0; i < 5; i += 1) {
      last().drop(4401);
      await tick(30_000);
    }
    expect(sockets).toHaveLength(4);
    expect(socket.status).toBe("offline");
  });

  it("stops and reports on 4403", async () => {
    const socket = make();
    socket.onRevoked = vi.fn();
    socket.start();
    await tick();
    last().drop(4403);
    await tick(60_000);
    expect(socket.onRevoked).toHaveBeenCalledOnce();
    expect(sockets).toHaveLength(1);
  });

  it("stays closed after close(), even with an attempt in progress", async () => {
    const socket = make();
    socket.start();
    socket.close();
    await tick(60_000);
    expect(sockets).toHaveLength(0);
    expect(socket.send("x")).toBe(false);
  });
});

describe("mergeMessages", () => {
  it("orders oldest first and drops duplicates", () => {
    const at = (id: string, createdAt: string) => ({ id, createdAt }) as ChatMessage;
    const merged = mergeMessages(
      [at("b", "2026-01-01T00:00:02Z")],
      [at("a", "2026-01-01T00:00:01.5Z"), at("b", "2026-01-01T00:00:02Z")],
    );
    expect(merged.map((m) => m.id)).toEqual(["a", "b"]);
  });
});
