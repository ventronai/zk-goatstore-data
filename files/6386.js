// code from goatstore
// api: https://store.agi.bd
const axios = require("axios");

module.exports = {
  config: {
    name: "iss",
    version: "2.0.0",
    author: "MrTomXxX",
    countDown: 5,
    role: 0,
    shortDescription: "ISS current location",
    longDescription: "See the current coordinates of the International Space Station.",
    category: "tools",
    guide: {
      en: "{pn}"
    },
    dependencies: {
      axios: ""
    }
  },

  onStart: async function ({ message }) {
    try {
      const response = await axios.get(
        "http://api.open-notify.org/iss-now.json",
        {
          timeout: 10000
        }
      );

      const data = response.data;

      if (!data || !data.iss_position) {
        return message.reply("❌ | ISS location পাওয়া যায়নি।");
      }

      const latitude = data.iss_position.latitude;
      const longitude = data.iss_position.longitude;

      const msg =
        `🌌🌠🌃 | International Space Station\n\n` +
        `📍 Current Location:\n` +
        `• Latitude: ${latitude}\n` +
        `• Longitude: ${longitude}`;

      return message.reply(msg);
    } catch (error) {
      console.error("ISS Error:", error);
      return message.reply(
        "❌ | International Space Station-এর বর্তমান location আনতে সমস্যা হয়েছে।"
      );
    }
  }
};
