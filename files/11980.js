// code from goatstore
// api: https://store.agi.bd
const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");
const { createCanvas, loadImage } = require("canvas");

// আসল ও ওয়ার্কিং টেমপ্লেট ইমেজ লিংক (প্রয়োজনে আপনার নিজের ইমেজের raw লিংক দিন)
const DEFAULT_TEMPLATE = "https://i.ibb.co/L8vT1f7/gopgop-template.jpg"; 

module.exports = {
  config: {
    name: "gopgop",
    version: "2.0.2",
    author: "RS RIFAT",
    countDown: 5,
    role: 0,
    category: "Tag Fun",
    shortDescription: "দুইজনের profile pic একসাথে দেখাও",
    longDescription: "Reply বা mention করো — তুমি আর সে একই frame এ!",
    guide: "{pn} [reply/mention]"
  },

  onStart: async function ({ api, event, message, usersData }) {
    const cache = path.join(__dirname, "cache");
    await fs.ensureDir(cache);

    const ts = Date.now();
    const outputPath   = path.join(cache, `ship_out_${ts}.jpg`);
    const templatePath = path.join(cache, `ship_tpl_${ts}.jpg`);
    const senderAvPath = path.join(cache, `ship_s_${ts}.jpg`);
    const targetAvPath = path.join(cache, `ship_t_${ts}.jpg`);

    try {
      // ব্যাকগ্রাউন্ডে অবতারের সাইজ ও পজিশন (আপনার টেমপ্লেট অনুযায়ী x, y, w, h চেঞ্জ করতে পারেন)
      const senderPos = { x: 100, y: 150, w: 200, h: 200 }; 
      const targetPos = { x: 400, y: 150, w: 200, h: 200 };
      const templateUrl = DEFAULT_TEMPLATE;
      const msgTemplates = [
        "😂 {sender} আর {target} একই frame এ! 💀",
        "❤️ {sender} + {target} = Perfect Duo! ✨"
      ];

      const senderID = event.senderID;
      let targetID = null;

      if (event.messageReply?.senderID) targetID = event.messageReply.senderID;

      if (event.mentions && Object.keys(event.mentions).length > 0) {
        targetID = Object.keys(event.mentions)[0];
      }

      if (!targetID) {
        return message.reply(
          "❌ কাউকে reply বা mention করো!\n" +
          "Example: !gopgop @name অথবা কারো message এ reply করো।"
        );
      }

      if (targetID === senderID) {
        return message.reply("❌ নিজেকে নিজে ship করা যাবে না! 😂");
      }

      async function getAvatar(userID) {
        try {
          if (usersData && typeof usersData.getAvatarUrl === "function") {
            const url = await usersData.getAvatarUrl(userID);
            if (url) return url;
          }
        } catch (e) {}
        try {
          const info = await api.getUserInfo(userID);
          if (info?.[userID]) return info[userID].avatarUrl || info[userID].profileUrl || null;
        } catch (e) {}
        
        // ওয়ার্কিং ব্যাকআপ প্রোফাইল পিকচার API
        return `https://graph.facebook.com/${userID}/picture?height=500&width=500&access_token=6628568379%7Cc1e620fa708a1d5696fb991c1bde5662`;
      }

      const [senderAvatarURL, targetAvatarURL] = await Promise.all([
        getAvatar(senderID),
        getAvatar(targetID)
      ]);

      if (!senderAvatarURL) return message.reply("❌ তোমার profile picture পাওয়া যায়নি!");
      if (!targetAvatarURL) return message.reply("❌ তার profile picture পাওয়া যায়নি!");

      async function getName(userID) {
        try {
          const info = await api.getUserInfo(userID);
          return info?.[userID]?.name || "সে";
        } catch (e) { return "সে"; }
      }

      const [senderName, targetName] = await Promise.all([
        getName(senderID),
        getName(targetID)
      ]);

      const headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36"
      };

      const [templateRes, senderRes, targetRes] = await Promise.all([
        axios.get(templateUrl,     { responseType: "arraybuffer", timeout: 30000, headers }),
        axios.get(senderAvatarURL, { responseType: "arraybuffer", timeout: 30000, headers }),
        axios.get(targetAvatarURL, { responseType: "arraybuffer", timeout: 30000, headers })
      ]);

      await Promise.all([
        fs.writeFile(templatePath, templateRes.data),
        fs.writeFile(senderAvPath, senderRes.data),
        fs.writeFile(targetAvPath, targetRes.data)
      ]);

      const templateImg = await loadImage(templatePath);
      const senderImg   = await loadImage(senderAvPath);
      const targetImg   = await loadImage(targetAvPath);

      const canvas = createCanvas(templateImg.width, templateImg.height);
      const ctx = canvas.getContext("2d");

      ctx.drawImage(templateImg, 0, 0, templateImg.width, templateImg.height);

      function drawCircleAvatar(img, pos) {
        const { x, y, w, h } = pos;
        const size = Math.min(img.width, img.height);
        const cropX = (img.width - size) / 2;
        const cropY = (img.height - size) / 2;

        ctx.save();
        ctx.beginPath();
        ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(img, cropX, cropY, size, size, x, y, w, h);
        ctx.restore();
      }

      drawCircleAvatar(senderImg, senderPos);
      drawCircleAvatar(targetImg, targetPos);

      await fs.writeFile(outputPath, canvas.toBuffer("image/jpeg", { quality: 0.95 }));

      const rawMsg = msgTemplates[Math.floor(Math.random() * msgTemplates.length)];
      const bodyText = rawMsg
        .replace(/\{sender\}/g, senderName)
        .replace(/\{target\}/g, targetName);

      await message.reply({
        body: bodyText,
        attachment: fs.createReadStream(outputPath)
      });

      setTimeout(async () => {
        try {
          await fs.remove(outputPath);
          await fs.remove(templatePath);
          await fs.remove(senderAvPath);
          await fs.remove(targetAvPath);
        } catch (e) {}
      }, 30000);

    } catch (error) {
      console.error("[GOPGOP Error]:", error);
      try {
        await fs.remove(outputPath);
        await fs.remove(templatePath);
        await fs.remove(senderAvPath);
        await fs.remove(targetAvPath);
      } catch (e) {}
      return message.reply("❌ Image বানানো যায়নি!\nError: " + error.message);
    }
  }
};