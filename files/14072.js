// code from goatstore
// api: https://store.agi.bd
module.exports = {
  config: {
    name: "testcmd",
    version: "1.0",
    author: "GoatBot",
    countDown: 3,
    role: 0,
    category: "system",
    shortDescription: { en: "test" },
    guide: { en: "{pn}" }
  },
  onStart: async function ({ message }) {
    message.reply("ok ✅");
  }
};