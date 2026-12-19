// code from goatstore
// api: https://store.agi.bd
exports.config = {
  name: "fork",
  version: "2.0.0",
  author: "EryXenX",
  countDown: 0,
  role: 0,
  shortDescription: "Fork Link",
  longDescription: "Responds with GitHub fork link and public video link when fork or repository is mentioned.",
  category: "system",
  guide: {
    en: "Type 'fork' or 'repository'"
  }
};

const last = {};
const cool = 10000;

// তোমার public direct MP4 link এখানে বসাও
const VIDEO_URL = "https://vt.tiktok.com/ZSbaG7qdH/";

const GITHUB_URL = "https://www.xnxx.com/";

exports.onStart = async function () {};

exports.onChat = async function ({ event: z, api: y }) {
  try {
    const t = z.threadID;
    const n = Date.now();

    if (last[t] && n - last[t] < cool)
      return;

    const m = (z.body || "").toLowerCase().trim();

    if (!m)
      return;

    const isFork =
      m === "fork" ||
      m === "repository" ||
      m.includes(" fork ") ||
      m.includes(" repository ");

    if (!isFork)
      return;

    last[t] = n;

    await y.sendMessage(
      `╭━━━〔 🔗 𝗙𝗢𝗥𝗞 𝗕𝗢𝗧 〕━━━╮
┃
┃ 📦 𝗚𝗶𝘁𝗛𝘂𝗯 𝗙𝗼𝗿𝗸:
┃ ${GITHUB_URL}
┃
┃ 🎬 𝗦𝗲𝘁𝘂𝗽 𝗩𝗶𝗱𝗲𝗼:
┃ ${VIDEO_URL}
┃
╰━━━━━━━━━━━━━━━━━━╯`,
      t,
      z.messageID
    );

  } catch (error) {
    console.error("Fork command error:", error);
  }
};
