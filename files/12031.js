// code from goatstore
// api: https://store.agi.bd
const axios = require("axios");

module.exports = {
  config: {
    name: "bite",
    version: "1.0",
    author: "Zihad",
    countDown: 3,
    role: 0,
    shortDescription: "Funny bite",
    category: "fun"
  },

  onStart: async function ({ message, event, usersData }) {
    let name;

    if (event.mentions && Object.keys(event.mentions).length > 0) {
      name = event.mentions[Object.keys(event.mentions)[0]];
    } else if (event.messageReply) {
      try {
        name = await usersData.getName(event.messageReply.senderID);
      } catch {
        name = "এই ব্যক্তি";
      }
    } else {
      return message.reply("🦷 কাউকে Mention করুন অথবা Reply করে !bite লিখুন!");
    }

    try {
      const res = await axios.get(
        "https://media.giphy.com/media/10UeedrT5MIfPG/giphy.gif",
        { responseType: "stream" }
      );

      return message.reply({
        body: `🦷 ${name} কে কামড়ে দিলাম! 😂`,
        attachment: res.data
      });
    } catch {
      return message.reply(`🦷 ${name} কে কামড়ে দিলাম! 😂`);
    }
  }
};