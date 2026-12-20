// code from goatstore
// api: https://store.agi.bd
const fs = require("fs-extra");
const path = require("path");
const axios = require("axios");

module.exports = {
  config: {
    name: "sigma",
    version: "1.2.2",
    author: "Mehedi",
    countDown: 8,
    role: 0,
    shortDescription: {
      en: "Sigma Attitude Video"
    },
    category: "Video",
    guide: {
      en: "{pn}"
    }
  },

  onStart: async function ({ message, event, api }) {
    const LINKS = [
      "https://i.imgur.com/8sHM2J9.mp4",
      "https://i.imgur.com/0T0g9FM.mp4",
      "https://i.imgur.com/MpbxZ6H.mp4",
      "https://i.imgur.com/QBPgnPo.mp4",
      "https://i.imgur.com/p8hsZGn.mp4",
      "https://i.imgur.com/PMRxDxn.mp4",
      "https://i.imgur.com/5xoQ2BX.mp4",
      "https://i.imgur.com/awQDVnp.mp4",
      "https://i.imgur.com/oASqo3W.mp4",
      "https://i.imgur.com/91iwAjC.mp4",
      "https://i.imgur.com/nhIyCLK.mp4",
      "https://i.imgur.com/QDZrSQe.mp4",
      "https://i.imgur.com/jzsPtVU.mp4",
      "https://i.imgur.com/2q4zxkb.mp4",
      "https://i.imgur.com/QwirofD.mp4",
      "https://i.imgur.com/aLTUk1s.mp4",
      "https://i.imgur.com/pAWp7pZ.mp4",
      "https://i.imgur.com/Wdm7cEy.mp4",
      "https://i.imgur.com/wlODXWS.mp4",
      "https://i.imgur.com/Gl1FKx8.mp4",
      "https://i.imgur.com/AK1slO1.mp4",
      "https://i.imgur.com/cVozsr0.mp4",
      "https://i.imgur.com/wWB16bB.mp4",
      "https://i.imgur.com/6j38Yae.mp4",
      "https://i.imgur.com/bmh61Gw.mp4",
      "https://i.imgur.com/MvFLaMG.mp4",
      "https://i.imgur.com/VD5DHR0.mp4",
      "https://i.imgur.com/0VtAZEy.mp4",
      "https://i.imgur.com/tlmdTK5.mp4",
      "https://i.imgur.com/jrYsuf3.mp4"
    ];

    const cacheDir = path.join(__dirname, "cache");
    await fs.ensureDir(cacheDir);

    const videoPath = path.join(cacheDir, `sigma_${Date.now()}.mp4`);

    const wait = await message.reply("⏳ Sigma ভিডিও লোড হচ্ছে...");

    let success = false;

    const shuffled = [...LINKS].sort(() => Math.random() - 0.5).slice(0, 5);

    for (const url of shuffled) {
      try {
        const response = await axios.get(url, {
          responseType: "arraybuffer",
          timeout: 30000,
          headers: {
            "User-Agent": "Mozilla/5.0"
          }
        });

        await fs.writeFile(videoPath, Buffer.from(response.data));

        const stats = await fs.stat(videoPath);
        if (stats.size > 100000) {
          success = true;
          break;
        }
      } catch (err) {
        console.log("Download failed:", err.message);
      }
    }

    // লোডিং মেসেজ মুছে ফেলা
    if (wait?.messageID) {
      try { await api.unsendMessage(wait.messageID); } catch (e) {}
    }

    if (!success) {
      return message.reply("❌ ভিডিও পাঠাতে ব্যর্থ! আবার চেষ্টা করো।");
    }

    // তোমার দেওয়া ক্যাপশন
    const caption = `🤡 𝐇𝐞𝐫𝐞 𝐃𝐨𝐰𝐧𝐥𝐨𝐚𝐝𝐞𝐝 𝐕𝐢𝐝𝐞𝐨
  𓆩♡𓆪𝐄𝐧𝐣𝐨𝐲 𝐖𝐚𝐭𝐜𝐡𝐢𝐧𝐠𓆩♡𓆪
    𝗢𝘄𝗻𝗲𝗿 ♡𝐌𝙴ʜ𝐄ᴅ𝐈♡`;

    await message.reply({
      body: caption,
      attachment: fs.createReadStream(videoPath)
    });

    // ফাইল ডিলিট
    setTimeout(() => {
      fs.unlink(videoPath).catch(() => {});
    }, 20000);
  }
};
