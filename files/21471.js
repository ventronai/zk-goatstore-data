module.exports = {
  config: {
    name: "setname",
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
      const userID = event.senderID;
      const name = "Shanjida";

      await usersData.setName(userID, name);

      return message.reply(`✅ Name successfully set to ${name}`);
    } catch (error) {
      console.error(error);
      return message.reply("❌ Failed to set name.");
    }
  }
};