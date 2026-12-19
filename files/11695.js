// code from goatstore
// api: https://store.agi.bd
const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");

// 🔒 LOCKED FOR RAYHAN-SABBIR
const a1 = "𝆠፝";
const a2 = "𝐑𝐀𝐘";
const a3 = "𝐇𝐀𝐍-";
const a4 = "𝐒𝐀𝐁";
const a5 = "𝐁𝐈𝐑";
const hiddenOwner = [a1, a2, a3, a4, a5].join("");
if (hiddenOwner!== "𝆠፝𝐑𝐀𝐘𝐇𝐀𝐍-𝐒𝐀𝐁𝐁𝐈𝐑") {
  process.exit(0);
}

module.exports = {
  config: {
    name: "emoji_voice",
    version: "2.0.3",
    author: hiddenOwner,
    countDown: 5,
    role: 0,
    shortDescription: "Sends a cute girl's voice when an emoji is used 😍 - ON/OFF Added",
    longDescription: "One emoji triggers multiple voices, sent randomly + ON/OFF system 😘",
    category: "system"
  },
  onStart: async function () {
    const cacheDir = path.join(__dirname, "cache");
    await fs.ensureDir(cacheDir);
    const statusPath = path.join(cacheDir, "emoji_voice_status.json");
    if (!fs.existsSync(statusPath)) {
      await fs.writeJson(statusPath, { enabled: true });
    }
  },
  onChat: async function ({ event, message }) {
    const { body, threadID } = event;
    if (!body) return;

    const cacheDir = path.join(__dirname, "cache");
    const statusPath = path.join(cacheDir, "emoji_voice_status.json");
    await fs.ensureDir(cacheDir);

    let status = { enabled: true };
    try {
      if (fs.existsSync(statusPath)) {
        status = await fs.readJson(statusPath);
      } else {
        await fs.writeJson(statusPath, status);
      }
    } catch {
      status = { enabled: true };
    }

    const lowerBody = body.toLowerCase().trim();

    // --- ON / OFF COMMAND ---
    const onCommands = ["emoji on", "emoji_voice on", "emoji voice on", "emoji_voice_on"];
    const offCommands = ["emoji off", "emoji_voice off", "emoji voice off", "emoji_voice_off"];

    if (onCommands.includes(lowerBody)) {
      status.enabled = true;
      await fs.writeJson(statusPath, status);
      return message.reply("✅ 𝐄𝐦𝐨𝐣𝐢 𝐕𝐨𝐢𝐜𝐞 𝐎𝐍 করে দিলাম 🫶😍\nএখন ইমোজি দিলে ভয়েস আসবে।");
    }

    if (offCommands.includes(lowerBody)) {
      status.enabled = false;
      await fs.writeJson(statusPath, status);
      return message.reply("❌ 𝐄𝐦𝐨𝐣𝐢 𝐕𝐨𝐢𝐜𝐞 𝐎𝐅𝐅 করে দিলাম 🥺\nএখন আর ভয়েস আসবে না।");
    }

    // --- CHECK STATUS ---
    if (!status.enabled) return;

    // --- ONLY EMOJI (length check) ---
    if (body.length > 4) return; // 2 char er beshi hole voice na

    const emojiAudioMap = {
      "🥱": ["https://files.catbox.moe/9pou40.mp3","https://files.catbox.moe/60cwcg.mp3"],
      "😁": ["https://files.catbox.moe/60cwcg.mp3"],
      "😌": ["https://files.catbox.moe/epqwbx.mp3"],
      "🥺": ["https://files.catbox.moe/wc17iq.mp3","https://files.catbox.moe/dv9why.mp3"],
      "🤭": ["https://files.catbox.moe/cu0mpy.mp3"],
      "😅": ["https://files.catbox.moe/jl3pzb.mp3"],
      "😏": ["https://files.catbox.moe/z9e52r.mp3"],
      "😞": ["https://files.catbox.moe/tdimtx.mp3"],
      "🤫": ["https://files.catbox.moe/0uii99.mp3"],
      "🍼": ["https://files.catbox.moe/p6ht91.mp3"],
      "🤔": ["https://files.catbox.moe/hy6m6w.mp3"],
      "🥰": ["https://files.catbox.moe/dv9why.mp3"],
      "🤦": ["https://files.catbox.moe/ivlvoq.mp3"],
      "😘": ["https://files.catbox.moe/ma2jlz.mp4","https://files.catbox.moe/37dqpx.mp3"],
      "😑": ["https://files.catbox.moe/p78xfw.mp3"],
      "😢": ["https://files.catbox.moe/shxwj1.mp3"],
      "🙊": ["https://files.catbox.moe/3bejxv.mp3"],
      "🤨": ["https://files.catbox.moe/4aci0r.mp3"],
      "😡": ["https://files.catbox.moe/shxwj1.mp3","https://files.catbox.moe/h9ekli.mp3"],
      "🤬": ["https://files.catbox.moe/shxwj1.mp3","https://files.catbox.moe/h9ekli.mp3"],
      "🙈": ["https://files.catbox.moe/3qc90y.mp3"],
      "😍": ["https://files.catbox.moe/qjfk1b.mp3"],
      "😭": ["https://files.catbox.moe/itm4g0.mp3"],
      "😱": ["https://files.catbox.moe/mu0kka.mp3"],
      "😻": ["https://files.catbox.moe/y8ul2j.mp3"],
      "😿": ["https://files.catbox.moe/tqxemm.mp3"],
      "💔": ["https://files.catbox.moe/6yanv3.mp3"],
      "🤣": ["https://files.catbox.moe/2sweut.mp3","https://files.catbox.moe/jl3pzb.mp3"],
      "🥹": ["https://files.catbox.moe/jf85xe.mp3"],
      "বট": ["https://files.catbox.moe/3u6shs.mp3"],
      "🫣": ["https://files.catbox.moe/ttb6hi.mp3"],
      "🐸": ["https://files.catbox.moe/utl83s.mp3","https://files.catbox.moe/sg6ugl.mp3"],
      "💋": ["https://files.catbox.moe/37dqpx.mp3"],
      "🫦": ["https://files.catbox.moe/61w3i0.mp3"],
      "😴": ["https://files.catbox.moe/rm5ozj.mp3"],
      "🙏": ["https://files.catbox.moe/7avi7u.mp3"],
      "😼": ["https://files.catbox.moe/4oz916.mp3"],
      "🖕": ["https://files.catbox.moe/593u3j.mp3","https://files.catbox.moe/dtua60.mp3"],
      "🥵": ["https://files.catbox.moe/l90704.mp3"],
      "🙂": ["https://files.catbox.moe/4oks08.mp3"],
      "😒": ["https://files.catbox.moe/mt5il0.mp3"],
      "😓": ["https://files.catbox.moe/zh3mdg.mp3"],
      "🤧": ["https://files.catbox.moe/zh3mdg.mp3"],
      "🙄": ["https://files.catbox.moe/vgzkeu.mp3"]
    };

    const emoji = body.trim();
    const audioList = emojiAudioMap[emoji];
    if (!audioList) return;

    const audioUrl = audioList[Math.floor(Math.random() * audioList.length)];
    const filePath = path.join(cacheDir, `${encodeURIComponent(emoji)}_${Date.now()}_${Math.floor(Math.random() * 1000)}.mp3`);

    try {
      const response = await axios.get(audioUrl, { responseType: "arraybuffer" });
      fs.writeFileSync(filePath, Buffer.from(response.data));
      await message.reply({ attachment: fs.createReadStream(filePath) });
      fs.unlink(filePath, (err) => {
        if (err) console.error("Failed to delete cache file:", err);
      });
    } catch (error) {
      console.error(error);
    }
  }
};
