// code from goatstore
// api: https://store.agi.bd
module.exports = {
  config: {
    name: "wp",
    version: "1.1.1",
    author: "Islamick Cyber Chat",
    countDown: 5,
    role: 0,
    shortDescription: "Create WhatsApp link",
    longDescription: "Create a WhatsApp link from a phone number.",
    category: "utility",
    guide: {
      en: "{pn} <WhatsApp number>"
    }
  },

  onStart: async function ({ message, args }) {
    const number = args.join("").trim();

    if (!number) {
      return message.reply("❌ | Please enter a WhatsApp number.");
    }

    const wpLink = `https://wa.me/+88${number}`;

    return message.reply(`📱 | WhatsApp Link:\n\n${wpLink}`);
  }
};
