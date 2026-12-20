// code from goatstore
// api: https://store.agi.bd
module.exports = {
  config: {
    name: "assalamualaykum",
    version: "2.2.0",
    author: "MrTomXxX",
    role: 0,
    description: "Auto reply to Salam",
    category: "events",
    guide: {
      en: "{pn}"
    }
  },

  onStart: async () => {},

  onChat: async ({ event, message }) => {
    try {
      if (!event?.body) return;

      // নিজের bot-এর message ignore
      if (
        global.GoatBot?.botID &&
        String(event.senderID) === String(global.GoatBot.botID)
      ) {
        return;
      }

      const text = String(event.body).trim().toLowerCase();

      const greetings = [
        "as-salamu alaykum",
        "ٱلسَّلَامُ عَلَيْكُمْ",
        "আস-সালামু আলাইকুম",
        "আসসালামু আলাইকুম",
        "assalamu alaikum",
        "salam",
        "assalamualaikum",
        "আসসালামুয়ালাইকুম",
        "সালাম"
      ];

      // শুধু exact greeting হলে reply
      if (!greetings.some(word => text === word.toLowerCase())) {
        return;
      }

      await message.send(
        "🌸 ওয়ালাইকুমুস-সালাম-!! 🖤"
      );

      try {
        await message.reaction("🥰", event.messageID);
      } catch (e) {}

    } catch (error) {
      console.error(
        "[ASSALAMUALAYKUM ERROR]",
        error.message
      );
    }
  }
};
