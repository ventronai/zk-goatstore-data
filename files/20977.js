// code from goatstore
// api: https://store.agi.bd
const AUTHOR_LOCK = "𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍";

if (AUTHOR_LOCK !== "𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍") {
  throw new Error("😾 Author Lock Broken!");
}

module.exports = {
  config: {
    name: "uns",
    version: "1.0",
    author: AUTHOR_LOCK,
    countDown: 0,
    role: 0,
    shortDescription: "Auto trigger + unsend",
    longDescription: "Only exact trigger works",
    category: "system",
    guide: "No Prefix"
  },

  // ⚡ Empty onStart Fix
  onStart: async function () {},

  // ⚡ No Prefix System
  onChat: async function ({ api, event }) {
    try {
      const { threadID, messageID, body, messageReply } = event;

      if (!body || typeof body !== "string") return;

      // 🔥 শুধু একদম এই ট্রিগার গুলাই কাজ করবে
      const text = body.trim().toLowerCase();

      // 🔥 Allowed Exact Triggers
      const triggers = ["Rayhan", "R", "u", "r"];

      // ❌ অন্য কিছু থাকলে কাজ করবে না
      if (!triggers.includes(text)) return;

      // 🔥 Bot Message Reply = Auto Delete
      if (
        messageReply &&
        messageReply.senderID == api.getCurrentUserID()
      ) {
        try {
          await api.unsendMessage(messageReply.messageID);
        } catch (e) {}
      }

      // 🔥 Exact Trigger Replies

      if (text === "s") {
        return api.sendMessage(
          "🙄হায়রে ডিলিট কইরা দিলি ☹️",
          threadID,
          messageID
        );
      }

      if (text === "siyam") {
        return api.sendMessage(
          "👑 𝆠፝𝐑𝐀𝐓𝐇𝐀𝐍-𝐍𝐎𝐘𝐎𝐍 👑",
          threadID,
          messageID
        );
      }

      if (text === "u") {
        return api.sendMessage(
          "😾বস রায়হান কেটে দিলে🥺",
          threadID,
          messageID
        );
      }

      if (text === "un") {
        return api.sendMessage(
          "ডিলেট সম্পন্ন ✅",
          threadID,
          messageID
        );
      }

    } catch (err) {
      console.log(err);
    }
  }
};