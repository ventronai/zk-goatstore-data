const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");

module.exports = {
  config: {
    name: "redgirl",
    aliases: ["redgirlvideo", "rgirl"],
    version: "1.0",
    author: "Mehedi",
    countDown: 5,
    role: 0,
    shortDescription: {
      en: "Send a random Red Girl video from catbox collection."
    },
    longDescription: {
      en: "Send a random Red Girl video using Catbox links with custom reactions."
    },
    category: "media",
    guide: {
      en: "{pn}"
    }
  },

  onStart: async function ({ api, event }) {
    // 🛡️ AUTHOR VERIFICATION LOCK SYSTEM
    const allowedAuthors = ["Mehedi"];
    const currentAuthor = this.config ? (this.config.author || this.config.credits || "") : "";
    
    const isValidAuthor = allowedAuthors.some(author => currentAuthor.includes(author));

    if (!isValidAuthor) {
      if (api && typeof api.setMessageReaction === "function") {
        api.setMessageReaction("⚠️", event.messageID, (err) => {}, true);
      }
      return api.sendMessage(
        "⚠️ [ 𝑺𝑬𝑪𝑼𝑹𝑰𝑻𝑒 𝑨𝑳𝑬𝑹𝑻 ] ⚠️\n\n" +
        "❌ 𝑈𝑛𝑎𝑢𝑡ℎ𝑜𝑟𝑖𝑧𝑒𝑑 𝑀𝑜𝑑𝑖𝑓𝑖𝑐𝑎𝑡𝑖𝑜𝑛 𝐷𝑒𝑡𝑒𝑐𝑡𝑒𝑑!\n" +
        "𝑇ℎ𝑖𝑠 𝑐𝑜𝑚𝑚𝑎𝑛𝑑 ℎ𝑎𝑠 𝑏𝑒𝑒𝑛 𝑙𝑜𝑐𝑘𝑒𝑑 𝑏𝑒𝑐𝑎𝑢𝑠𝑒 𝑡ℎ𝑒 𝑜𝑟𝑖𝑔𝑖𝑛𝑎𝑙 𝐴𝑢𝑡ℎ𝑜𝑟 𝑐𝑟𝑒𝑑𝑖𝑡𝑠 𝑤𝑒𝑟𝑒 𝑎𝑙𝑡𝑒𝑟𝑒𝑑.\n\n" +
        "👑 𝑶𝒓𝒊𝒈𝒊𝒏𝒂𝒍 𝑨𝒖𝒕𝒉𝒐𝒓: Protik Shah & DI-ABLO JI-SOO",
        event.threadID,
        event.messageID
      );
    }

    // 🍁 Loading reaction
    if (api && typeof api.setMessageReaction === "function") {
      api.setMessageReaction("🍁", event.messageID, (err) => {}, true);
    }

    const videos = [
      "https://files.catbox.moe/8mm6kh.mp4",
      "https://files.catbox.moe/ssikpx.mp4",
      "https://files.catbox.moe/joz0lj.mp4",
      "https://files.catbox.moe/gds0hh.mp4",
      "https://files.catbox.moe/b2a2ve.mp4",
      "https://files.catbox.moe/mv9mwn.mp4",
      "https://files.catbox.moe/ropskb.mp4",
      "https://files.catbox.moe/tgfaq9.mp4",
      "https://files.catbox.moe/4ss681.mp4",
      "https://files.catbox.moe/3711f6.mp4",
      "https://files.catbox.moe/396xbs.mp4",
      "https://files.catbox.moe/tioyic.mp4",
      "https://files.catbox.moe/de8grq.mp4",
      "https://files.catbox.moe/rwvx62.mp4",
      "https://files.catbox.moe/oijjyt.mp4",
      "https://files.catbox.moe/fmb56q.mp4",
      "https://files.catbox.moe/j125v4.mp4",
      "https://files.catbox.moe/pj1r2a.mp4",
      "https://files.catbox.moe/e4lurj.mp4",
      "https://files.catbox.moe/u38xwi.mp4",
      "https://files.catbox.moe/9whci4.mp4",
      "https://files.catbox.moe/e1ou76.mp4",
      "https://files.catbox.moe/d1vksa.mp4",
      "https://files.catbox.moe/mgqwml.mp4",
      "https://files.catbox.moe/5sau1u.mp4",
      "https://files.catbox.moe/nobuhr.mp4",
      "https://files.catbox.moe/7tx3ur.mp4",
      "https://files.catbox.moe/xwu69p.mp4",
      "https://files.catbox.moe/lqmn3w.mp4",
      "https://files.catbox.moe/n92ev9.mp4",
      "https://files.catbox.moe/wh848g.mp4",
      "https://files.catbox.moe/fgfmhg.mp4",
      "https://files.catbox.moe/m7jvzy.mp4",
      "https://files.catbox.moe/o14k29.mp4",
      "https://files.catbox.moe/vk4a17.mp4",
      "https://files.catbox.moe/2xpazi.mp4",
      "https://files.catbox.moe/g7a1y9.mp4",
      "https://files.catbox.moe/srmay9.mp4",
      "https://files.catbox.moe/dhc13f.mp4",
      "https://files.catbox.moe/1al5i0.mp4",
      "https://files.catbox.moe/2bxzx0.mp4",
      "https://files.catbox.moe/nw5k61.mp4",
      "https://files.catbox.moe/f3pogm.mp4",
      "https://files.catbox.moe/o5234v.mp4",
      "https://files.catbox.moe/bex9ml.mp4",
      "https://files.catbox.moe/crt7ai.mp4",
      "https://files.catbox.moe/oymzv7.mp4"
    ];

    const cacheDir = path.join(__dirname, "cache");
    const cachePath = path.join(cacheDir, `redgirl_${Date.now()}.mp4`);

    try {
      await fs.ensureDir(cacheDir);
      const url = videos[Math.floor(Math.random() * videos.length)];

      const response = await axios({
        method: "GET",
        url: url,
        responseType: "stream"
      });

      const writer = fs.createWriteStream(cachePath);
      response.data.pipe(writer);

      await new Promise((resolve, reject) => {
        writer.on("finish", resolve);
        writer.on("error", reject);
      });

      await api.sendMessage(
        {
          body: "🍁 ━━━━ [ 𝑹𝑬𝑫 𝑮𝑰𝑑𝑳 𝑽𝑰𝑫𝑬𝑶 ] ━━━━ 🍁\n\n👑 𝑨𝒖𝒕𝒉𝒐𝒓: Protik Shah & DI-ABLO JI-SOO",
          attachment: fs.createReadStream(cachePath)
        },
        event.threadID,
        () => {
          // 🌸 Success reaction
          if (api && typeof api.setMessageReaction === "function") {
            api.setMessageReaction("🌸", event.messageID, (err) => {}, true);
          }
          if (fs.existsSync(cachePath)) fs.unlinkSync(cachePath);
        },
        event.messageID
      );

    } catch (error) {
      console.error("Error sending Red Girl video:", error);

      if (fs.existsSync(cachePath)) fs.unlinkSync(cachePath);

      if (api && typeof api.setMessageReaction === "function") {
        api.setMessageReaction("❌", event.messageID, (err) => {}, true);
      }

      return api.sendMessage(
        "❌ Couldn't load the video. Please try again.",
        event.threadID,
        event.messageID
      );
    }
  }
};
