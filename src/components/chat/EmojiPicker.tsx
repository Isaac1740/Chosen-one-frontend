const EMOJIS = [
  ..."😀 😃 😄 😁 😆 😅 😂 🤣 🙂 😉 😊 😇 🥰 😍 😘 😋 😜 🤪 🤗 🤔".split(" "),
  ..."😐 🙄 😏 😴 😌 😔 😕 😟 😮 😲 🥺 😢 😭 😤 😠 🤯 😱 😎 🤓 🥳".split(" "),
  ..."👍 👎 👌 ✌️ 🤞 👏 🙌 🙏 💪 👋 🤝 👀 ❤️ 🧡 💚 💙 💔 🔥 ✨ 🎉".split(" "),
  ..."✅ ❌ ❓ ❗ 💯 ⏰ 📅 📌 📎 💡 🎬 🎥 📷 ✂️ 📝 💰 🚀 ☕ 🍕 🎂".split(" "),
];

export function EmojiPicker({ onSelect }: { onSelect: (emoji: string) => void }) {
  return (
    <div
      role="group"
      aria-label="Emojis"
      className="mb-2 grid max-h-40 grid-cols-[repeat(auto-fill,minmax(2.25rem,1fr))] overflow-y-auto rounded-card border border-line bg-paper p-1"
    >
      {EMOJIS.map((emoji) => (
        <button
          key={emoji}
          type="button"
          onClick={() => onSelect(emoji)}
          className="h-9 rounded-lg text-xl hover:bg-hover"
        >
          {emoji}
        </button>
      ))}
    </div>
  );
}
