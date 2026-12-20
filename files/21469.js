module.exports = {
  config: {
    name: "shanjida",
    version: "1.0",
    author: "Shanjida",
    role: 0,
    countDown: 5,
    shortDescription: "Set name",
    longDescription: "Set the user's name to Shanjida",
    category: "utility",
    guide: {
      en: "{pn}"
    }
  },

  onStart: async function ({ event, message, usersData }) {
    try {
      const uid = event.senderID;

      await usersData.setName(uid, "Shanjida");

      return message.reply("✅ Your name is now Shanjida");
    } catch (err) {
      console.error(err);
      return message.reply("❌ Name change failed");
    }
  }
};