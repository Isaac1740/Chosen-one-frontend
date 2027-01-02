/** Signing this device up for task notifications. */
import { push } from "@/lib/api";

export type PushState =
  /** Nothing to offer: no browser support, or the server has no keys. */
  | "unavailable"
  /** iPhone and iPad allow notifications only once the site is on the Home Screen. */
  | "needs-install"
  | "off"
  | "on"
  | "blocked";

const supported = () =>
  "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

const isAppleMobile = () => /iPhone|iPad|iPod/.test(navigator.userAgent);

function toBytes(base64url: string): Uint8Array<ArrayBuffer> {
  const text = atob(base64url.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(text, (char) => char.charCodeAt(0));
}

async function register(publicKey: string): Promise<void> {
  await navigator.serviceWorker.register("/sw.js");
  const worker = await navigator.serviceWorker.ready;
  const subscription =
    (await worker.pushManager.getSubscription()) ??
    (await worker.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: toBytes(publicKey),
    }));
  await push.subscribe(subscription.toJSON());
}

/** Where this device stands. A device that already allowed notifications is signed up again. */
export async function pushState(): Promise<{ state: PushState; publicKey: string }> {
  const none = (state: PushState) => ({ state, publicKey: "" });
  if (!supported()) return none(isAppleMobile() ? "needs-install" : "unavailable");
  const { public_key: publicKey } = await push.key();
  if (!publicKey) return none("unavailable");
  if (Notification.permission === "denied") return none("blocked");
  if (Notification.permission !== "granted") return { state: "off", publicKey };
  await register(publicKey);
  return { state: "on", publicKey };
}

/** Asks permission, so it must be called straight from a click. */
export async function enablePush(publicKey: string): Promise<PushState> {
  const permission = await Notification.requestPermission();
  if (permission !== "granted") return permission === "denied" ? "blocked" : "off";
  await register(publicKey);
  return "on";
}
