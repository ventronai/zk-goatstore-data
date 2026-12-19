// code from goatstore
// api: https://store.agi.bd
exports.config = {
  name: "fork",
  version: "2.0.0",
  author: "saju_islam",
  countDown: 0,
  role: 0,
  shortDescription: "SAJU Fork Reply",
  longDescription: "Replies when fork or repository is mentioned.",
  category: "system",
  guide: {
    en: "Type 'fork' or 'repository'"
  }
};

const last = {};
const cool = 10000;

exports.onStart = async function () {};

exports.onChat = async function ({ event, api }) {
  const threadID = event.threadID;
  const now = Date.now();
  const text = (event.body || "").trim();
  const lower = text.toLowerCase();

  if (!lower || (last[threadID] && now - last[threadID] < cool)) {
    return;
  }

  if (lower.includes("fork") || lower.includes("repository")) {
    const reply =
      "╭━━━〔 👑 𝐒𝐀𝐉𝐔 𝐁𝐎𝐓 〕━━━╮\n" +
      "┃ 📝 𝐂𝐦𝐝: " + text + "\n" +
      "┃ 😂 𝐅𝐨𝐫𝐤 𝐜𝐡𝐚𝐢? 𝐀𝐠𝐞 𝐧𝐢𝐣𝐞𝐫 𝐛𝐨𝐭 𝐛𝐚𝐧𝐚, 𝐛𝐡𝐚𝐢!\n" +
      "┃ 🫂 𝐒𝐀𝐉𝐔-𝐫 𝐜𝐨𝐝𝐞 𝐝𝐞𝐤𝐡𝐞 𝐥𝐨𝐛𝐡 𝐡𝐨𝐢𝐬𝐞 𝐧𝐚𝐤𝐢? 😎\n" +
      "┃ 👋🏻 𝐍𝐢𝐣𝐞𝐫 𝐭𝐚 𝐛𝐚𝐧𝐚, 𝐭𝐚𝐫𝐩𝐨𝐫 𝐝𝐚𝐤 𝐝𝐢𝐬 😂\n" +
      "╰━━━━━━━━━━━━━━━━━━━━╯";

    api.sendMessage(reply, threadID, event.messageID);
    last[threadID] = now;
  }
};
