// code from goatstore
// api: https://store.agi.bd
const axios = require("axios");
const yts = require("yt-search");
const fs = require("fs-extra");
const path = require("path");
const { createCanvas, loadImage } = require("canvas");

// ==================== CONFIG ====================

const W = 1000;
const HEADER_H = 160;
const ROW_H = 190;
const PADDING = 30;
const THUMB_W = 260;
const THUMB_H = 146;
const FOOT_H = 90;

const APIS_JSON_URL =
  "https://raw.githubusercontent.com/eshitax/shadowx-apis/refs/heads/main/apis.json";

const CACHE_DIR = path.join(__dirname, "cache");

let API_LIST = [];
let API_LIST_LAST_FETCH = 0;
const API_LIST_TTL = 5 * 60 * 1000;

// ==================== API HELPERS ====================

async function getApiList() {
  const now = Date.now();

  if (API_LIST.length && now - API_LIST_LAST_FETCH < API_LIST_TTL) {
    return API_LIST;
  }

  try {
    const { data } = await axios.get(APIS_JSON_URL, {
      timeout: 10000
    });

    let list = [];

    if (Array.isArray(data)) {
      list = data;
    } else if (data && typeof data === "object") {
      if (Array.isArray(data.apis)) {
        list = data.apis;
      } else if (Array.isArray(data.urls)) {
        list = data.urls;
      } else if (Array.isArray(data.api)) {
        list = data.api;
      } else {
        list = Object.values(data).filter(
          value => typeof value === "string"
        );
      }
    }

    list = list
      .filter(url => typeof url === "string" && /^https?:\/\//i.test(url))
      .map(url => url.replace(/\/+$/, ""));

    if (list.length) {
      API_LIST = [...new Set(list)];
      API_LIST_LAST_FETCH = now;
    }
  } catch (error) {
    console.log("JIHAD MUSIC API list error:", error.message);
  }

  return API_LIST;
}

async function tryAllApis(buildPath) {
  const apis = await getApiList();

  if (!apis.length) {
    throw new Error("API list unavailable. Please try again later.");
  }

  let lastError;

  for (const base of apis) {
    try {
      console.log("JIHAD MUSIC: Trying API:", base);

      const { data } = await axios.get(`${base}${buildPath}`, {
        timeout: 25000
      });

      if (data && data.success === true && data.download?.downloadUrl) {
        console.log("JIHAD MUSIC: API connected:", base);
        return { data, base };
      }

      lastError = new Error("API did not return a download URL");
    } catch (error) {
      lastError = error;
      console.log("JIHAD MUSIC API failed:", base, error.message);
    }
  }

  throw lastError || new Error("All download APIs failed");
}

// ==================== TEXT HELPERS ====================

function cleanText(text) {
  if (!text) return "";

  const chars = {
    "𝗮": "a", "𝗯": "b", "𝗰": "c", "𝗱": "d",
    "𝗲": "e", "𝗳": "f", "𝗴": "g", "𝗵": "h",
    "𝗶": "i", "𝗷": "j", "𝗸": "k", "𝗹": "l",
    "𝗺": "m", "𝗻": "n", "𝗼": "o", "𝗽": "p",
    "𝗾": "q", "𝗿": "r", "𝘀": "s", "𝘁": "t",
    "𝘂": "u", "𝘃": "v", "𝘄": "w", "𝘅": "x",
    "𝘆": "y", "𝘇": "z"
  };

  return Array.from(String(text))
    .map(char => chars[char] || char)
    .join("");
}

function formatViews(number) {
  if (number === undefined || number === null || number === "") {
    return "0";
  }

  if (typeof number === "string") {
    return number;
  }

  if (number >= 1e9) return (number / 1e9).toFixed(1) + "B";
  if (number >= 1e6) return (number / 1e6).toFixed(1) + "M";
  if (number >= 1e3) return (number / 1e3).toFixed(1) + "K";

  return String(number);
}

function truncate(text, maxLength) {
  text = String(text || "");

  return text.length > maxLength
    ? text.slice(0, maxLength - 3) + "..."
    : text;
}

function wrapText(ctx, text, maxWidth) {
  const words = String(text || "").split(/\s+/);
  const lines = [];
  let line = "";

  for (const word of words) {
    const testLine = line ? `${line} ${word}` : word;

    if (ctx.measureText(testLine).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = testLine;
    }
  }

  if (line) lines.push(line);

  return lines;
}

// ==================== MODULE ====================

module.exports = {
  config: {
    name: "sing",
    aliases: ["music"],
    version: "3.2",
    author: "Jihad",
    countDown: 3,
    role: 0,
    category: "media",
    shortDescription: "Search and download music",
    guide: {
      en:
        "{pn} <song name>\n" +
        "{pn} <song name> -a\n\n" +
        "Reply with 1-6 to select a song.\n" +
        "Type next or prev to change page.\n" +
        "Use -a to download the first result automatically."
    }
  },

  // ==================== SEARCH ====================

  onStart: async function ({ message, args, event }) {
    const raw = args.join(" ").trim();

    if (!raw) {
      return message.reply(
        "🎵 JIHAD MUSIC\n\n" +
        "Please provide a song name!\n\n" +
        "Example:\n" +
        ".sing Believer\n" +
        ".sing Believer -a"
      );
    }

    const isAuto = /(?:^|\s)-a(?:\s|$)/i.test(raw);
    const query = raw.replace(/(?:^|\s)-a(?=\s|$)/gi, " ").trim();

    if (!query) {
      return message.reply("❌ Please provide a song name.");
    }

    try {
      const searchResults = await yts(query);
      const videos = searchResults?.videos || [];

      if (!videos.length) {
        return message.reply("❌ No results found. Try another song name.");
      }

      const allResults = videos.slice(0, 24).map((video, index) => ({
        index: index + 1,
        title: video.title || "Unknown Title",
        channel: video.author?.name || "Unknown Artist",
        duration: video.timestamp || "N/A",
        views: video.views || 0,
        thumbnail: video.thumbnail || "",
        url: video.url || ""
      }));

      // ==================== AUTO DOWNLOAD ====================

      if (isAuto) {
        return handleDownload(
          allResults[0].url,
          message,
          null,
          allResults[0]
        );
      }

      // ==================== SEARCH RESULTS ====================

      const itemsPerPage = 6;
      const totalPages = Math.ceil(allResults.length / itemsPerPage);

      const imageBuffer = await generateSearchImage(
        allResults.slice(0, itemsPerPage),
        query,
        1,
        totalPages
      );

      await fs.ensureDir(CACHE_DIR);

      const imagePath = path.join(
        CACHE_DIR,
        `jihad_music_${Date.now()}.jpg`
      );

      await fs.writeFile(imagePath, imageBuffer);

      const sent = await message.reply({
        attachment: fs.createReadStream(imagePath)
      });

      if (!global.GoatBot) global.GoatBot = {};

      if (!global.GoatBot.onReply) {
        global.GoatBot.onReply = new Map();
      }

      global.GoatBot.onReply.set(sent.messageID, {
        commandName: "sing",
        messageID: sent.messageID,
        author: event.senderID,
        allResults,
        currentPage: 1,
        totalPages,
        query,
        itemsPerPage
      });

      setTimeout(() => {
        fs.remove(imagePath).catch(() => {});
      }, 30000);

    } catch (error) {
      console.error("JIHAD MUSIC search error:", error);

      return message.reply(
        `❌ Search failed.\nReason: ${truncate(error.message, 150)}`
      );
    }
  },

  // ==================== REPLY HANDLER ====================

  onReply: async function ({ event, message, Reply, api }) {
    const {
      author,
      allResults,
      currentPage,
      totalPages,
      itemsPerPage,
      messageID
    } = Reply;

    /*
     * Original warning preserved.
     * অন্য কেউ সিলেক্ট করলেও গান ডাউনলোড হবে।
     */
    const warningMessage =
      "⚠️ এই সার্চটি শুধু যিনি করেছেন, তিনি ব্যবহার করতে পারবেন।";

    // Requester's ID is preserved for reference.
    const requesterID = String(author);
    const currentUserID = String(event.senderID);

    // Allow everyone to select songs and change pages.
    // No early return for users other than the requester.
    if (requesterID !== currentUserID) {
      console.log(
        "JIHAD MUSIC: Other user selected a song. Original warning preserved:",
        warningMessage
      );
    }

    const input = String(event.body || "").trim().toLowerCase();

    // ==================== NEXT PAGE ====================

    if (["next", "n", ">"].includes(input)) {
      if (currentPage >= totalPages) {
        return message.reply("📌 You are already on the last page.");
      }

      return updateUI(message, api, Reply, currentPage + 1);
    }

    // ==================== PREVIOUS PAGE ====================

    if (["prev", "p", "<"].includes(input)) {
      if (currentPage <= 1) {
        return message.reply("📌 You are already on the first page.");
      }

      return updateUI(message, api, Reply, currentPage - 1);
    }

    // ==================== SONG SELECTION ====================

    if (!/^[1-6]$/.test(input)) {
      return message.reply(
        "🎵 JIHAD MUSIC\n\n" +
        "Reply with 1-6 to select a song.\n" +
        "Type next or prev to change page."
      );
    }

    const number = Number(input);
    const start = (currentPage - 1) * itemsPerPage;
    const actualIndex = start + number - 1;

    if (actualIndex >= allResults.length) {
      return message.reply(
        "❌ Invalid selection. Choose a number shown on the image."
      );
    }

    const selected = allResults[actualIndex];

    if (!selected.url) {
      return message.reply("❌ This video's URL is unavailable.");
    }

    // Remove the old search image message after selection.
    try {
      await api.unsendMessage(messageID);
    } catch (_) {}

    return handleDownload(
      selected.url,
      message,
      null,
      selected
    );
  }
};

// ==================== DOWNLOAD HANDLER ====================

async function handleDownload(url, message, waitMessageID, metadata) {
  let filePath;

  try {
    if (!url) throw new Error("Video URL is missing.");

    await fs.ensureDir(CACHE_DIR);

    let title = metadata.title || "Unknown Title";
    let channel = metadata.channel || "Unknown Artist";
    let duration = metadata.duration || "N/A";
    let views = metadata.views || 0;

    const apiPath =
      `/api/yt?url=${encodeURIComponent(url)}` +
      `&type=mp3&quality=128`;

    const { data, base } = await tryAllApis(apiPath);

    const downloadUrl = data.download.downloadUrl;
    const details = data.metadata || {};

    if (details.title) title = details.title;
    if (details.author?.name) channel = details.author.name;
    if (details.timestamp) duration = details.timestamp;
    if (details.views) views = details.views;

    filePath = path.join(
      CACHE_DIR,
      `jihad_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.mp3`
    );

    const response = await axios.get(downloadUrl, {
      responseType: "stream",
      timeout: 60000,
      maxRedirects: 5,
      headers: {
        "User-Agent": "Mozilla/5.0",
        Accept: "*/*"
      }
    });

    const writer = fs.createWriteStream(filePath);

    await new Promise((resolve, reject) => {
      response.data.pipe(writer);
      writer.on("finish", resolve);
      writer.on("error", reject);
      response.data.on("error", reject);
    });

    const stats = await fs.stat(filePath);

    if (!stats.size) {
      throw new Error("The downloaded audio file is empty.");
    }

    const sizeMB = (stats.size / (1024 * 1024)).toFixed(2);

    if (waitMessageID) {
      try {
        await message.unsend(waitMessageID);
      } catch (_) {}
    }

    await message.reply({
      body:
        `ᴊɪʜᴀᴅ ᴍᴜsɪᴄ 🎵🖤\n\n` +
        `🎶 ${title}\n` +
        `🎤 ${channel}\n` +
        `⏱️ ${duration}\n` +
        `👁️ ${formatViews(views)} views\n` +
        `📦 ${sizeMB} MB\n` +
        `🔧 API: ${base}\n\n` +
        `💠 Developer: Jihad`,
      attachment: fs.createReadStream(filePath)
    });

  } catch (error) {
    console.error("JIHAD MUSIC download error:", error);

    if (waitMessageID) {
      try {
        await message.unsend(waitMessageID);
      } catch (_) {}
    }

    await message.reply(
      `❌ Download failed.\n\n` +
      `Reason: ${truncate(error.message, 180)}\n\n` +
      `Try again later or choose another song.`
    );

  } finally {
    if (filePath) {
      setTimeout(() => {
        fs.remove(filePath).catch(() => {});
      }, 15000);
    }
  }
}

// ==================== IMAGE GENERATOR ====================

async function generateSearchImage(results, query, page, totalPages) {
  const totalHeight = HEADER_H + results.length * ROW_H + FOOT_H;

  const canvas = createCanvas(W, totalHeight);
  const ctx = canvas.getContext("2d");

  // Background
  const gradient = ctx.createLinearGradient(0, 0, 0, totalHeight);

  gradient.addColorStop(0, "#00152b");
  gradient.addColorStop(1, "#002b50");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W, totalHeight);

  // Header
  ctx.fillStyle = "rgba(0, 70, 120, 0.45)";
  ctx.fillRect(0, 0, W, HEADER_H);

  ctx.fillStyle = "#00c8ff";
  ctx.font = "bold 46px Arial";
  ctx.fillText("♪ JIHAD MUSIC", PADDING, 85);

  ctx.fillStyle = "#d8f4ff";
  ctx.font = "24px Arial";

  const cleanQueryText = cleanText(query);

  const displayQuery =
    cleanQueryText.length > 55
      ? cleanQueryText.slice(0, 52) + "..."
      : cleanQueryText;

  ctx.fillText(
    `Results for: ${displayQuery} (Page ${page}/${totalPages})`,
    PADDING,
    125
  );

  ctx.strokeStyle = "#005080";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(PADDING, HEADER_H - 10);
  ctx.lineTo(W - PADDING, HEADER_H - 10);
  ctx.stroke();

  // Results
  for (let i = 0; i < results.length; i++) {
    const result = results[i];
    const y = HEADER_H + i * ROW_H;

    if (i % 2 === 0) {
      ctx.fillStyle = "rgba(0, 90, 150, 0.18)";
      ctx.fillRect(0, y, W, ROW_H);
    }

    // Number
    ctx.fillStyle = "#00c8ff";
    ctx.font = "bold 38px Arial";
    ctx.fillText(String((page - 1) * 6 + i + 1), PADDING, y + 85);

    // Thumbnail
    const thumbX = PADDING + 60;
    const thumbY = y + (ROW_H - THUMB_H) / 2;

    try {
      if (!result.thumbnail) {
        throw new Error("Thumbnail missing");
      }

      const image = await loadImage(result.thumbnail);

      ctx.drawImage(
        image,
        thumbX,
        thumbY,
        THUMB_W,
        THUMB_H
      );

    } catch (_) {
      ctx.fillStyle = "#003566";
      ctx.fillRect(thumbX, thumbY, THUMB_W, THUMB_H);

      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 20px Arial";
      ctx.textAlign = "center";

      ctx.fillText(
        "NO IMAGE",
        thumbX + THUMB_W / 2,
        thumbY + THUMB_H / 2
      );

      ctx.textAlign = "left";
    }

    ctx.strokeStyle = "#0077aa";
    ctx.lineWidth = 2;

    ctx.strokeRect(
      thumbX,
      thumbY,
      THUMB_W,
      THUMB_H
    );

    // Song details
    const textX = thumbX + THUMB_W + 20;
    const maxWidth = W - textX - PADDING;

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 22px Arial";

    const titleLines = wrapText(
      ctx,
      cleanText(result.title),
      maxWidth
    ).slice(0, 3);

    let titleY = y + 35;

    for (const line of titleLines) {
      ctx.fillText(line, textX, titleY);
      titleY += 28;
    }

    const channelY = Math.min(
      titleY + 5,
      y + ROW_H - 55
    );

    ctx.fillStyle = "#00c8ff";
    ctx.font = "18px Arial";

    const channelText = truncate(
      cleanText(result.channel),
      35
    );

    ctx.fillText(
      `${channelText} • ${result.duration}`,
      textX,
      channelY
    );

    ctx.fillStyle = "#8aabbf";
    ctx.font = "16px Arial";

    ctx.fillText(
      `${formatViews(result.views)} views`,
      textX,
      channelY + 25
    );

    if (i < results.length - 1) {
      ctx.strokeStyle = "#003566";
      ctx.lineWidth = 1;

      ctx.beginPath();
      ctx.moveTo(PADDING, y + ROW_H);
      ctx.lineTo(W - PADDING, y + ROW_H);
      ctx.stroke();
    }
  }

  // Footer
  const footerY = totalHeight - FOOT_H + 25;

  ctx.fillStyle = "#d8f4ff";
  ctx.textAlign = "center";
  ctx.font = "20px Arial";

  ctx.fillText(
    "📌 Reply 1-6 to Download • Type 'next' or 'prev' for more",
    W / 2,
    footerY
  );

  ctx.fillStyle = "#8aabbf";
  ctx.font = "15px Arial";

  ctx.fillText(
    "Developer: Jihad",
    W / 2,
    footerY + 30
  );

  ctx.textAlign = "left";

  return canvas.toBuffer("image/jpeg", {
    quality: 0.92
  });
}

// ==================== PAGE UPDATE ====================

async function updateUI(message, api, Reply, newPage) {
  let imagePath;

  try {
    const start = (newPage - 1) * Reply.itemsPerPage;

    const pageResults = Reply.allResults.slice(
      start,
      start + Reply.itemsPerPage
    );

    const imageBuffer = await generateSearchImage(
      pageResults,
      Reply.query,
      newPage,
      Reply.totalPages
    );

    await fs.ensureDir(CACHE_DIR);

    imagePath = path.join(
      CACHE_DIR,
      `jihad_music_${Date.now()}.jpg`
    );

    await fs.writeFile(imagePath, imageBuffer);

    try {
      await api.unsendMessage(Reply.messageID);
    } catch (_) {}

    const sent = await message.reply({
      attachment: fs.createReadStream(imagePath)
    });

    if (!global.GoatBot) global.GoatBot = {};
    if (!global.GoatBot.onReply) {
      global.GoatBot.onReply = new Map();
    }

    global.GoatBot.onReply.set(sent.messageID, {
      ...Reply,
      currentPage: newPage,
      messageID: sent.messageID
    });

    setTimeout(() => {
      fs.remove(imagePath).catch(() => {});
    }, 30000);

  } catch (error) {
    console.error("JIHAD MUSIC page error:", error);

    if (imagePath) {
      fs.remove(imagePath).catch(() => {});
    }

    return message.reply(
      `❌ Could not load the next page.\n${truncate(error.message, 150)}`
    );
  }
}
