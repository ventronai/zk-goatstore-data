// code from goatstore
// api: https://store.agi.bd
module.exports = {
  config: {
    name: "hi",
    version: "3.1.0",
    author: "Islamick Cyber Chat",
    role: 0,
    description: "Auto greeting reply",
    category: "events"
  },

  onStart: async () => {},

  onChat: async ({ event, message, usersData }) => {
    try {
      if (!event?.threadID || !event?.body) return;

      // নিজের bot message ignore
      if (
        global.GoatBot?.botID &&
        String(event.senderID) === String(global.GoatBot.botID)
      ) {
        return;
      }

      // শুধু EXACT "hi"
      const text = String(event.body).trim().toLowerCase();

      if (text !== "hi") return;

      let name = "Friend";

      try {
        name = await usersData.getName(event.senderID);
      } catch (e) {}

      // শুধু একটি reply
      await message.send(`👋 Hi ${name}! Welcome 😊`);

      // Reaction
      try {
        await message.reaction("❤️", event.messageID);
      } catch (e) {}

    } catch (error) {
      console.error("[HI ERROR]", error);
    }
  }
};
