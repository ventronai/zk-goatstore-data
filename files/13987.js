// code from goatstore
// api: https://store.agi.bd

module.exports = {
  config: {
    name: "ping",
    version: "1.0.0",
    author: "Abir",
    countDown: 3,
    role: 0,
    shortDescription: "Check bot status",
    longDescription: "Replies with Pong",
    category: "utility",
    guide: "{prefix}ping"
  },

  onStart: async function ({ message }) {
    return message.reply("🏓 Pong!\n✅ GoatBot is working!");
  }
};
