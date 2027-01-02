import { cx } from "@/lib/cx";
import { formatTime, initials, personColor } from "@/lib/format";
import type { ChatMessage } from "@/lib/ws";

// Keep in step with REACTION_EMOJIS in the backend.
const REACTIONS = ["👍", "❤️", "😂", "😮", "😢", "🙏"];

/** One message: own on the right, others on the left, with its reactions underneath. */
export function MessageBubble({
  message,
  userId,
  startsGroup,
  picking,
  onPick,
  onReact,
}: {
  message: ChatMessage;
  userId: string | undefined;
  /** First of a run from one sender: shows the name, initials and the tail corner. */
  startsGroup: boolean;
  picking: boolean;
  onPick: (messageId: string | null) => void;
  onReact: (messageId: string, emoji: string | null) => void;
}) {
  const own = message.senderId === userId;
  const mine = message.reactions.find((reaction) => reaction.user_id === userId)?.emoji;
  const choose = (emoji: string) => onReact(message.id, emoji === mine ? null : emoji);
  const color = own ? undefined : personColor(message.senderId);

  return (
    <li
      className={cx(
        "group flex max-w-[85%] min-w-0 flex-col sm:max-w-[70%]",
        own ? "items-end justify-self-end" : "items-start justify-self-start",
        startsGroup && "mt-2",
      )}
    >
      <div className={cx("flex max-w-full items-center gap-1", own && "flex-row-reverse")}>
        {!own && (
          // Decoration: the name in the bubble says who it is. Later messages keep the indent.
          <span
            aria-hidden="true"
            style={{ color }}
            className={cx(
              "grid size-7 shrink-0 place-items-center self-start rounded-full text-eyebrow font-bold",
              startsGroup ? "border border-current bg-paper" : "invisible",
            )}
          >
            {initials(message.senderName)}
          </span>
        )}
        <div
          className={cx(
            "min-w-0 rounded-xl px-2.5 py-1.5 shadow-button",
            own ? "bg-bubble-own" : "bg-paper",
            startsGroup && (own ? "rounded-tr-none" : "rounded-tl-none"),
          )}
        >
          <p style={{ color }} className={cx(startsGroup ? "text-xs font-bold" : "sr-only")}>
            {own ? "You" : message.senderName}
          </p>
          {/* Plain text only: React escapes it (SEC-071). */}
          <p className="wrap-anywhere whitespace-pre-wrap">{message.text}</p>
          <p className="text-right text-eyebrow text-muted">
            <time dateTime={message.createdAt}>{formatTime(message.createdAt)}</time>
          </p>
        </div>
        <button
          type="button"
          onClick={() => onPick(picking ? null : message.id)}
          aria-label={`React to message from ${own ? "you" : message.senderName}`}
          aria-expanded={picking}
          // Shown on hover or keyboard focus; always there on touch screens.
          className={cx(
            "size-7 shrink-0 rounded-full bg-paper text-sm shadow-button focus:opacity-100 pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100",
            picking && "pointer-fine:opacity-100",
          )}
        >
          🙂
        </button>
      </div>

      {picking && (
        <div
          role="group"
          aria-label="Reactions"
          ref={(node) => node?.scrollIntoView({ block: "nearest" })}
          className="mt-1 flex max-w-full flex-wrap rounded-full border border-line bg-paper p-1 shadow-toast"
        >
          {REACTIONS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={() => choose(emoji)}
              aria-pressed={emoji === mine}
              className={cx(
                "size-8 rounded-full text-lg hover:bg-hover",
                emoji === mine && "bg-green-pale",
              )}
            >
              {emoji}
            </button>
          ))}
        </div>
      )}

      {message.reactions.length > 0 && (
        <div className={cx("-mt-1 flex flex-wrap gap-1 px-1", !own && "ml-8")}>
          {REACTIONS.map((emoji) => {
            const people = message.reactions.filter((reaction) => reaction.emoji === emoji);
            if (people.length === 0) return null;
            const names = people
              .map((person) => (person.user_id === userId ? "You" : person.user_name))
              .join(", ");
            return (
              <button
                key={emoji}
                type="button"
                onClick={() => choose(emoji)}
                title={names}
                aria-label={`${emoji} ${names}`}
                aria-pressed={emoji === mine}
                className={cx(
                  "relative rounded-full border px-1.5 py-0.5 text-xs shadow-button",
                  emoji === mine ? "border-green bg-green-pale" : "border-line bg-paper",
                )}
              >
                {emoji}
                {people.length > 1 && <span className="ml-1 text-muted">{people.length}</span>}
              </button>
            );
          })}
        </div>
      )}
    </li>
  );
}
