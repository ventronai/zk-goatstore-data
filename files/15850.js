// code from goatstore
// api: https://store.agi.bd
const fs = require("fs-extra");
const path = require("path");
const https = require("https");

const CHUNK_LIMIT = 1800; // أقصى طول لرسالة نصية واحدة (حرف) حتى لا تُقص أو تُرفض
const GAP_MS = 700;       // فاصل صغير بين الرسائل ليبقى الترتيب سليماً

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

module.exports = {
  config: {
    name: "help",
    aliases: ["menu", "commands"],
    version: "6.5",
    author: "EryXenX",
    shortDescription: "Show all commands",
    longDescription: "Show all commands in clean UI",
    category: "system",
    guide: "{pn} [command name]"
  },

  onStart: async function ({ message, args, prefix }) {
    const allCommands = global.GoatBot.commands;

    const fancyFont = (str) =>
      str.replace(/[A-Za-z]/g, (c) => {
        const map = {
          A:"𝐀",B:"𝐁",C:"𝐂",D:"𝐃",E:"𝐄",F:"𝐅",G:"𝐆",H:"𝐇",
          I:"𝐈",J:"𝐉",K:"𝐊",L:"𝐋",M:"𝐌",N:"𝐍",O:"𝐎",P:"𝐏",
          Q:"𝐐",R:"𝐑",S:"𝐒",T:"𝐓",U:"𝐔",V:"𝐕",W:"𝐖",X:"𝐗",
          Y:"𝐘",Z:"𝐙",
          a:"𝐚",b:"𝐛",c:"𝐜",d:"𝐝",e:"𝐞",f:"𝐟",g:"𝐠",h:"𝐡",
          i:"𝐢",j:"𝐣",k:"𝐤",l:"𝐥",m:"𝐦",n:"𝐧",o:"𝐨",p:"𝐩",
          q:"𝐪",r:"𝐫",s:"𝐬",t:"𝐭",u:"𝐮",v:"𝐯",w:"𝐰",x:"𝐱",
          y:"𝐲",z:"𝐳"
        };
        return map[c] || c;
      });

    const categoryFont = (str) =>
      str.split("").map(c => {
        const map = {
          A:"𝐀",B:"𝐁",C:"𝐂",D:"𝐃",E:"𝐄",F:"𝐅",G:"𝐆",H:"𝐇",
          I:"𝐈",J:"𝐉",K:"𝐊",L:"𝐋",M:"𝐌",N:"𝐍",O:"𝐎",P:"𝐏",
          Q:"𝐐",R:"𝐑",S:"𝐒",T:"𝐓",U:"𝐔",V:"𝐕",W:"𝐖",X:"𝐗",
          Y:"𝐘",Z:"𝐙"
        };
        return map[c] || c;
      }).join("");

    const cleanCategoryName = (text) => text ? text.toLowerCase() : "others";

    // ───────────── معلومات أمر واحد: /help <اسم الأمر> ─────────────
    if (args[0]) {
      const cmdName = args[0].toLowerCase();
      const cmd =
        allCommands.get(cmdName) ||
        [...allCommands.values()].find(c => c.config.aliases?.includes(cmdName));

      if (!cmd)
        return message.reply(
`❌ ${fancyFont(`Command '${cmdName}' not found!`)}
➤ Try ${prefix}help to see full list`
        );

      // {pn} = الرمز + اسم الأمر (إصلاح: كان يظهر /helphelp)
      const usage = typeof cmd.config.guide === "string"
        ? cmd.config.guide.replace(/\{pn\}/g, `${prefix}${cmd.config.name}`)
        : `${prefix}${cmd.config.name}`;

      const infoMsg =
`━━━━━━━━━━━━━━━━━━━━
 🧩 𝐂𝐌𝐃 𝐈𝐍𝐅𝐎
━━━━━━━━━━━━━━━━━━━━
 ✦ Name     : ${cmd.config.name}
 ✦ Aliases  : ${cmd.config.aliases?.join(", ") || "None"}
 ✦ Category : ${categoryFont((cmd.config.category || "Others").toUpperCase())}
 ✦ Version  : v${cmd.config.version || "1.0"}
 ✦ Author   : ${cmd.config.author || "Unknown"}
 ✦ Usage    : ${usage}
━━━━━━━━━━━━━━━━━━━━
 📝 ${(cmd.config.longDescription || cmd.config.shortDescription || "No description")}`;

      return message.reply(infoMsg);
    }

    // ───────────── القائمة الكاملة ─────────────
    const categories = {};

    for (const [name, cmd] of allCommands) {
      const cat = cleanCategoryName(cmd.config.category);
      if (!categories[cat]) categories[cat] = [];
      categories[cat].push(name);
    }

    const header =
`━━━━━━━━━━━━━━━━━━━━
 𝐂𝐎𝐌𝐌𝐀𝐍𝐃𝐒 𝐌𝐄𝐍𝐔
━━━━━━━━━━━━━━━━━━━━
 ✦ Prefix : ${prefix}
 ✦ Total  : ${allCommands.size}
 ✦ Author : EryXenX
━━━━━━━━━━━━━━━━━━━━
`;

    const footer = `\n➤ Use: ${prefix}help <command>`;

    // كل تصنيف كتلة، ثم نقسم النص إلى رسائل لا تتجاوز CHUNK_LIMIT
    const blocks = [];
    for (const cat of Object.keys(categories).sort()) {
      const title = `\n◈ ${categoryFont(cat.toUpperCase())} ◈\n`;
      const lines = categories[cat].sort().map(n => `⎙ ${fancyFont(n)}\n`);
      let current = title;
      for (const line of lines) {
        if (current.length + line.length > CHUNK_LIMIT) {
          blocks.push(current);
          current = `\n◈ ${categoryFont(cat.toUpperCase())} (…) ◈\n`;
        }
        current += line;
      }
      blocks.push(current);
    }

    const chunks = [];
    let buf = header;
    for (const block of blocks) {
      if (buf.length + block.length > CHUNK_LIMIT && buf.trim()) {
        chunks.push(buf);
        buf = "";
      }
      buf += block;
    }
    buf += footer;
    chunks.push(buf);

    // 1) الصورة المتحركة أولاً، في رسالة مستقلة: فشلها لا يمنع القائمة النصية
    const gifPath = await getRandomGif();
    if (gifPath) {
      try {
        await message.reply({ attachment: fs.createReadStream(gifPath) });
      } catch (e) {
        console.error("[help] gif send failed:", (e && e.message) || e);
      }
      await sleep(GAP_MS);
    }

    // 2) القائمة نصاً، في رسائل مرتبة (النص لا يُرسل مع المرفق حتى لا يُسقَط)
    for (let i = 0; i < chunks.length; i++) {
      try {
        if (i === 0 && !gifPath) await message.reply(chunks[i]);
        else await message.send(chunks[i]);
      } catch (e) {
        console.error("[help] text chunk send failed:", (e && e.message) || e);
      }
      if (i < chunks.length - 1) await sleep(GAP_MS);
    }
  }
};

// تحميل صورة متحركة عشوائية (وتخزينها مؤقتاً). تُرجع null إن فشل التحميل.
async function getRandomGif() {
  try {
    const gifURLs = [
      "https://i.imgur.com/Xw6JTfn.gif",
      "https://i.imgur.com/mW0yjZb.gif",
      "https://i.imgur.com/KQBcxOV.gif"
    ];
    const randomGifURL = gifURLs[Math.floor(Math.random() * gifURLs.length)];
    const gifFolder = path.join(__dirname, "cache");

    if (!fs.existsSync(gifFolder))
      fs.mkdirSync(gifFolder, { recursive: true });

    const gifPath = path.join(gifFolder, path.basename(randomGifURL));
    if (!fs.existsSync(gifPath))
      await downloadGif(randomGifURL, gifPath);

    return fs.existsSync(gifPath) ? gifPath : null;
  } catch (e) {
    console.error("[help] gif unavailable:", (e && e.message) || e);
    return null;
  }
}

function downloadGif(url, dest) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    https.get(url, (res) => {
      if (res.statusCode !== 200) {
        file.close();
        fs.unlink(dest, () => {});
        return reject(new Error(`gif download status ${res.statusCode}`));
      }
      res.pipe(file);
      file.on("finish", () => file.close(resolve));
    }).on("error", (err) => {
      file.close();
      fs.unlink(dest, () => {});
      reject(err);
    });
  });
}
