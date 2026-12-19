// code from goatstore
// api: https://store.agi.bd
module.exports = {
  config: {
    name: "eventtest",
    version: "1.0.0",
    author: "Zihad",
    countDown: 2,
    role: 0,
    shortDescription: "Test message events",
    category: "system"
  },

  onStart: async function ({ message }) {
    return message.reply(
      "✅ EVENT TEST চালু হয়েছে!\n\n" +
      "এখন গ্রুপে একটি মেসেজ পাঠান।\n" +
      "তারপর সেই মেসেজ Delete/Unsend করুন।\n\n" +
      "যদি event পাওয়া যায়, Bot জানাবে।"
    );
  },

  onChat: async function ({ event }) {
    if (!event || !event.threadID) return;

    if (event.type === "message_unsend") {
      return global.GoatBot.api.sendMessage(
        "🔥 DELETE EVENT পাওয়া গেছে!\n\n" +
        "Type: " + event.type + "\n" +
        "Message ID: " +
        (event.messageID ||
         event.messageIDToUnsend ||
         event.messageIDToUnsend || "NONE"),
        event.threadID
      );
    }
  }
};