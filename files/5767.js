// code from goatstore
// api: https://store.agi.bd
const { createCanvas, loadImage } = require("canvas");
const fs = require("fs-extra");
const path = require("path");
const axios = require("axios");

const LIVE_SESSIONS = new Map();
const BRAND_NAME = "🪶 Aʀɪʏᴀɴ ➝ 🌷🩶💋";

module.exports = {
  config: {
    name: "top",
    version: "8.1",
    author: "ARIYAN",
    role: 0,
    shortDescription: {
      en: "Top Balance & Rank Leaderboard"
    },
    longDescription: {
      en: "Show top richest users and ranks with ultra-premium glowing neon dashboard."
    },
    category: "RANK",
    guide: {
      en: "{pn}\n{pn} live\n{pn} stop"
    }
  },

  onStart: async function ({ api, event, usersData, message, args }) {
    const { threadID, messageID } = event;
    const mode = (args[0] || "").toLowerCase();

    if (mode === "stop") {
      const session = LIVE_SESSIONS.get(threadID);

      if (!session) {
        return message.reply("⚠️ No live leaderboard is running.");
      }

      clearInterval(session.interval);

      try {
        if (session.messageID) {
          await api.unsendMessage(session.messageID);
        }
      } catch (e) {}

      LIVE_SESSIONS.delete(threadID);

      return message.reply("🛑 Live leaderboard stopped.");
    }

    if (mode === "live") {
      if (LIVE_SESSIONS.has(threadID)) {
        return message.reply("⚡ Live leaderboard is already running.");
      }

      api.setMessageReaction("⏳", messageID, () => {}, true);

      try {
        const result = await createLeaderboard(api, usersData);

        const sent = await message.reply({
          body:
            "✨ OK \n" +
            "⚡ Auto updating every 10 seconds",
          attachment: fs.createReadStream(result.filePath)
        });

        cleanupFile(result.filePath);

        api.setMessageReaction("✅", messageID, () => {}, true);

        const session = {
          messageID: sent.messageID,
          interval: null,
          updating: false
        };

        session.interval = setInterval(async () => {
          if (session.updating) return;

          session.updating = true;

          try {
            const latest = await createLeaderboard(api, usersData);

            try {
              await api.unsendMessage(session.messageID);
            } catch (e) {}

            const newMessage = await api.sendMessage(
              {
                body:
                  "✨ OK \n" +
                  "⚡ Auto updating every 10 seconds",
                attachment: fs.createReadStream(latest.filePath)
              },
              threadID
            );

            cleanupFile(latest.filePath);

            session.messageID = newMessage.messageID;
          } catch (error) {
            console.error("Live leaderboard error:", error);
          }

          session.updating = false;
        }, 10000);

        LIVE_SESSIONS.set(threadID, session);

        setTimeout(() => {
          const current = LIVE_SESSIONS.get(threadID);

          if (current === session) {
            clearInterval(session.interval);
            LIVE_SESSIONS.delete(threadID);

            try {
              api.unsendMessage(session.messageID);
            } catch (e) {}
          }
        }, 30 * 60 * 1000);

        return;
      } catch (error) {
        console.error(error);

        api.setMessageReaction("❌", messageID, () => {}, true);

        return message.reply(
          "❌ Failed to create live leaderboard."
        );
      }
    }

    api.setMessageReaction("⏳", messageID, () => {}, true);

    try {
      const result = await createLeaderboard(api, usersData);

      api.setMessageReaction("🏆", messageID, () => {}, true);

      return message.reply(
        {
          body: "✨ TOP BALANCE & RANK  ✨",
          attachment: fs.createReadStream(result.filePath)
        },
        () => {
          cleanupFile(result.filePath);
        }
      );
    } catch (error) {
      console.error("Leaderboard error:", error);

      api.setMessageReaction("❌", messageID, () => {}, true);

      return message.reply(
        "❌ Failed to generate leaderboard."
      );
    }
  }
};

async function createLeaderboard(api, usersData) {
  const allUsers = await usersData.getAll();

  const validUsers = allUsers.filter(user => {
    if (!user || !user.userID) return false;
    const money = Number(user.money);
    return Number.isFinite(money) || money === Infinity;
  });

  const topUsers = validUsers
    .sort((a, b) => {
      const moneyA = Number(a.money);
      const moneyB = Number(b.money);

      if (moneyA === Infinity && moneyB !== Infinity) return -1;
      if (moneyB === Infinity && moneyA !== Infinity) return 1;

      return moneyB - moneyA;
    })
    .slice(0, 17);

  const userInfoCache = {};

  await Promise.all(
    topUsers.map(async user => {
      try {
        const result = await api.getUserInfo(user.userID);
        const info = result?.[user.userID] || result || {};

        userInfoCache[user.userID] = {
          name: info.name || user.name || "Facebook user",
          thumbSrc: info.thumbSrc || null
        };
      } catch (error) {
        userInfoCache[user.userID] = {
          name: user.name || "Facebook user",
          thumbSrc: null
        };
      }
    })
  );

  const avatarCache = {};

  await Promise.all(
    topUsers.map(async user => {
      const info = userInfoCache[user.userID];
      if (!info?.thumbSrc) return;

      try {
        const response = await axios.get(info.thumbSrc, {
          responseType: "arraybuffer",
          timeout: 10000
        });
        avatarCache[user.userID] = await loadImage(Buffer.from(response.data));
      } catch (error) {
        avatarCache[user.userID] = null;
      }
    })
  );

  const width = 800;
  const height = 1850;

  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");

  drawBackground(ctx, width, height);
  drawHeader(ctx, width);
  drawTopThree(ctx, topUsers, avatarCache, userInfoCache, width);
  drawRankingList(ctx, topUsers, avatarCache, userInfoCache, width);
  drawFooter(ctx, width, height);

  const cacheDir = path.join(__dirname, "cache");

  if (!fs.existsSync(cacheDir)) {
    fs.mkdirSync(cacheDir, { recursive: true });
  }

  const filePath = path.join(
    cacheDir,
    `top_${Date.now()}_${Math.random().toString(36).slice(2)}.png`
  );

  fs.writeFileSync(filePath, canvas.toBuffer("image/png"));

  return {
    filePath,
    users: topUsers
  };
}

function drawBackground(ctx, width, height) {
  ctx.fillStyle = "#05050f";
  ctx.fillRect(0, 0, width, height);

  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, "#08051a");
  bg.addColorStop(0.4, "#0f0c29");
  bg.addColorStop(0.8, "#1a0b2e");
  bg.addColorStop(1, "#05050f");

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  ctx.globalAlpha = 0.08;
  for (let x = 0; x < width; x += 35) {
    ctx.strokeStyle = "#ff007f";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }

  for (let y = 0; y < height; y += 35) {
    ctx.strokeStyle = "#00f0ff";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  const glow1 = ctx.createRadialGradient(width / 2, 220, 10, width / 2, 220, 450);
  glow1.addColorStop(0, "rgba(255, 0, 127, 0.25)");
  glow1.addColorStop(1, "rgba(255, 0, 127, 0)");
  ctx.fillStyle = glow1;
  ctx.fillRect(0, 0, width, 600);

  const glow2 = ctx.createRadialGradient(150, 1200, 20, 150, 1200, 350);
  glow2.addColorStop(0, "rgba(0, 240, 255, 0.2)");
  glow2.addColorStop(1, "rgba(0, 240, 255, 0)");
  ctx.fillStyle = glow2;
  ctx.fillRect(0, 800, width, 600);
}

function drawHeader(ctx, width) {
  ctx.textAlign = "center";

  // Top Subtitle Tag with TOP RANK focus
  ctx.font = "bold 16px Arial";
  ctx.fillStyle = "#00f0ff";
  ctx.shadowColor = "#00f0ff";
  ctx.shadowBlur = 10;
  ctx.fillText("✨ OFFICIAL TOP RANK & BALANCE LEADERBOARD ✨", width / 2, 45);
  ctx.shadowBlur = 0;

  // Main Title
  ctx.font = "bold 46px Arial";
  ctx.fillStyle = "#ffffff";
  ctx.shadowColor = "#ff007f";
  ctx.shadowBlur = 25;
  ctx.fillText("TOP RANK & RICHES", width / 2, 105);

  ctx.shadowColor = "#00f0ff";
  ctx.shadowBlur = 15;
  ctx.font = "bold 38px Arial";
  ctx.fillStyle = "#ff00aa";
  ctx.fillText("👑 HALL OF FAME 👑", width / 2, 155);
  ctx.shadowBlur = 0;

  const lineGrad = ctx.createLinearGradient(50, 185, width - 50, 185);
  lineGrad.addColorStop(0, "rgba(0, 240, 255, 0)");
  lineGrad.addColorStop(0.5, "#ff007f");
  lineGrad.addColorStop(1, "rgba(0, 240, 255, 0)");

  ctx.strokeStyle = lineGrad;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(50, 185);
  ctx.lineTo(width - 50, 185);
  ctx.stroke();
}

function drawTopThree(ctx, topUsers, avatarCache, userInfoCache, width) {
  const positions = [
    {
      index: 1,
      x: 180,
      y: 310,
      radius: 65,
      color: "#00f0ff",
      glow: "#00f0ff",
      rank: "2",
      badgeBg: "#00f0ff"
    },
    {
      index: 0,
      x: width / 2,
      y: 285,
      radius: 82,
      color: "#ffd700",
      glow: "#ffaa00",
      rank: "1",
      badgeBg: "#ffd700"
    },
    {
      index: 2,
      x: 620,
      y: 310,
      radius: 65,
      color: "#ff007f",
      glow: "#ff007f",
      rank: "3",
      badgeBg: "#ff007f"
    }
  ];

  for (const pos of positions) {
    const user = topUsers[pos.index];
    if (!user) continue;

    const info = userInfoCache[user.userID] || {};

    drawGlowingAvatar(ctx, avatarCache[user.userID], pos.x, pos.y, pos.radius, pos.color, pos.glow);

    ctx.save();
    ctx.shadowColor = pos.glow;
    ctx.shadowBlur = 15;
    ctx.beginPath();
    ctx.arc(pos.x + pos.radius * 0.72, pos.y - pos.radius * 0.72, 19, 0, Math.PI * 2);
    ctx.fillStyle = pos.badgeBg;
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#05050f";
    ctx.font = "bold 16px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(pos.rank, pos.x + pos.radius * 0.72, pos.y - pos.radius * 0.72);
    ctx.textBaseline = "alphabetic";

    let name = info.name || user.name || "Facebook user";
    if (name.length > 16) {
      name = name.substring(0, 14) + "...";
    }

    ctx.font = pos.index === 0 ? "bold 22px Arial" : "bold 19px Arial";
    ctx.fillStyle = "#ffffff";
    ctx.shadowColor = "#ffffff";
    ctx.shadowBlur = 8;
    ctx.fillText(name, pos.x, pos.y + pos.radius + 32);
    ctx.shadowBlur = 0;

    // Top Balance & Rank text label under name
    ctx.font = "bold 14px Arial";
    ctx.fillStyle = "#a8c7e8";
    ctx.fillText(`TOP RANK #${pos.rank}`, pos.x, pos.y + pos.radius + 54);

    ctx.font = "bold 18px Arial";
    ctx.fillStyle = pos.color;
    ctx.shadowColor = pos.glow;
    ctx.shadowBlur = 10;
    ctx.fillText(`$${formatNumber(user.money)}`, pos.x, pos.y + pos.radius + 78);
    ctx.shadowBlur = 0;
  }
}

function drawRankingList(ctx, topUsers, avatarCache, userInfoCache, width) {
  const startY = 525;
  const itemHeight = 68;
  const gap = 11;

  ctx.textAlign = "left";
  ctx.font = "bold 16px Arial";
  ctx.fillStyle = "#00f0ff";
  ctx.fillText("⚡ TOP RANK STANDINGS & BALANCE", 40, 495);

  ctx.textAlign = "right";
  ctx.fillStyle = "#ff007f";
  ctx.fillText("BALANCE", width - 40, 495);

  const balances = topUsers.map(user => {
    const value = Number(user.money);
    if (value === Infinity) return Infinity;
    if (!Number.isFinite(value) || value < 0) return 0;
    return value;
  });

  const finiteBalances = balances.filter(v => Number.isFinite(v) && v > 0);
  const maxFiniteBalance = Math.max(...finiteBalances, 1);
  const minFiniteBalance = Math.min(...finiteBalances, 1);

  for (let i = 3; i < topUsers.length; i++) {
    const user = topUsers[i];
    const y = startY + (i - 3) * (itemHeight + gap);

    drawCard(ctx, 35, y, width - 70, itemHeight, i);

    ctx.textAlign = "left";
    ctx.font = "bold 18px Arial";
    ctx.fillStyle = i % 2 === 0 ? "#00f0ff" : "#ff00aa";
    ctx.fillText(`#${i + 1}`, 55, y + 41);

    const avatarX = 95;
    const avatarY = y + 34;
    const avatarRadius = 21;
    drawSmallAvatar(ctx, avatarCache[user.userID], avatarX, avatarY, avatarRadius);

    const info = userInfoCache[user.userID] || {};
    let name = info.name || user.name || "Facebook user";
    if (name.length > 16) {
      name = name.substring(0, 14) + "...";
    }

    ctx.font = "bold 17px Arial";
    ctx.fillStyle = "#ffffff";
    ctx.fillText(name, 135, y + 41);

    const barX = 290;
    const barY = y + 28;
    const barWidth = 230;
    const barHeight = 13;

    drawRoundedRect(ctx, barX, barY, barWidth, barHeight, 6, "rgba(255,255,255,0.06)");

    const money = Number(user.money);
    let ratio = 0;

    if (money === Infinity) {
      ratio = 1;
    } else if (Number.isFinite(money) && money > 0) {
      const maxLog = Math.log10(maxFiniteBalance + 1);
      const minLog = Math.log10(minFiniteBalance + 1);
      const currentLog = Math.log10(money + 1);

      if (maxLog > minLog) {
        ratio = (currentLog - minLog) / (maxLog - minLog);
      } else {
        ratio = 1;
      }
    }

    ratio = Math.max(0, Math.min(1, ratio));
    const activeWidth = money === Infinity ? barWidth : money > 0 ? Math.max(12, ratio * barWidth) : 4;

    const barGradient = ctx.createLinearGradient(barX, 0, barX + activeWidth, 0);
    barGradient.addColorStop(0, "#00f0ff");
    barGradient.addColorStop(0.5, "#a855f7");
    barGradient.addColorStop(1, "#ff007f");

    ctx.shadowColor = "#ff007f";
    ctx.shadowBlur = 8;
    drawRoundedRect(ctx, barX, barY, activeWidth, barHeight, 6, barGradient);
    ctx.shadowBlur = 0;

    ctx.textAlign = "right";
    ctx.font = "bold 17px Arial";
    ctx.fillStyle = money === Infinity ? "#ffd700" : "#00f0ff";
    ctx.fillText(`$${formatNumber(user.money)}`, width - 55, y + 41);
  }
}

function drawCard(ctx, x, y, width, height, index) {
  const gradient = ctx.createLinearGradient(x, y, x + width, y);
  gradient.addColorStop(0, "rgba(15, 12, 41, 0.85)");
  gradient.addColorStop(0.5, "rgba(26, 11, 46, 0.9)");
  gradient.addColorStop(1, "rgba(15, 23, 42, 0.85)");

  drawRoundedRect(ctx, x, y, width, height, 14, gradient);

  ctx.strokeStyle = index % 2 === 0 ? "rgba(0, 240, 255, 0.4)" : "rgba(255, 0, 127, 0.4)";
  ctx.lineWidth = 1.5;
  ctx.shadowColor = index % 2 === 0 ? "#00f0ff" : "#ff007f";
  ctx.shadowBlur = 6;

  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 14);
  ctx.stroke();
  ctx.shadowBlur = 0;
}

function drawGlowingAvatar(ctx, image, x, y, radius, borderColor, glowColor) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, radius + 8, 0, Math.PI * 2);
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 4;
  ctx.shadowColor = glowColor;
  ctx.shadowBlur = 20;
  ctx.stroke();
  ctx.shadowBlur = 0;

  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.clip();

  if (image) {
    ctx.drawImage(image, x - radius, y - radius, radius * 2, radius * 2);
  } else {
    ctx.fillStyle = "#1e1b4b";
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "bold 32px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("?", x, y);
  }
  ctx.restore();
}

function drawSmallAvatar(ctx, image, x, y, radius) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, radius + 2.5, 0, Math.PI * 2);
  ctx.strokeStyle = "#00f0ff";
  ctx.lineWidth = 2;
  ctx.shadowColor = "#00f0ff";
  ctx.shadowBlur = 8;
  ctx.stroke();
  ctx.shadowBlur = 0;

  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.clip();

  if (image) {
    ctx.drawImage(image, x - radius, y - radius, radius * 2, radius * 2);
  } else {
    ctx.fillStyle = "#1e1b4b";
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "bold 16px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("?", x, y);
  }
  ctx.restore();
}

function drawFooter(ctx, width, height) {
  ctx.textAlign = "center";

  ctx.font = "bold 18px Arial";
  ctx.fillStyle = "#00f0ff";
  ctx.shadowColor = "#00f0ff";
  ctx.shadowBlur = 10;
  ctx.fillText("◆ OFFICIAL TOP RANK & BALANCE SYSTEM ◆", width / 2, height - 70);
  ctx.shadowBlur = 0;

  ctx.font = "bold 15px Arial";
  ctx.fillStyle = "#ff007f";
  ctx.shadowColor = "#ff007f";
  ctx.shadowBlur = 8;
  ctx.fillText(`DESIGNED BY ${BRAND_NAME}`, width / 2, height - 42);
  ctx.shadowBlur = 0;
}

function drawRoundedRect(ctx, x, y, width, height, radius, fill) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();

  ctx.fillStyle = fill;
  ctx.fill();
}

function formatNumber(num) {
  const n = Number(num);

  if (n === Infinity) return "∞ Unlimited";
  if (n === -Infinity) return "−∞";
  if (Number.isNaN(n)) return "0";
  if (!Number.isFinite(n)) return "∞ Unlimited";

  if (n < 1000) return Math.floor(n).toString();

  const units = [
    { value: 1e63, name: "Vigintillion" },
    { value: 1e60, name: "Novemdecillion" },
    { value: 1e57, name: "Octodecillion" },
    { value: 1e54, name: "Septendecillion" },
    { value: 1e51, name: "Sexdecillion" },
    { value: 1e48, name: "Quindecillion" },
    { value: 1e45, name: "Quattuordecillion" },
    { value: 1e42, name: "Tredecillion" },
    { value: 1e39, name: "Duodecillion" },
    { value: 1e36, name: "Undecillion" },
    { value: 1e33, name: "Decillion" },
    { value: 1e30, name: "Nonillion" },
    { value: 1e27, name: "Octillion" },
    { value: 1e24, name: "Septillion" },
    { value: 1e21, name: "Sextillion" },
    { value: 1e18, name: "Quintillion" },
    { value: 1e15, name: "Quadrillion" },
    { value: 1e12, name: "Trillion" },
    { value: 1e9, name: "Billion" },
    { value: 1e6, name: "Million" },
    { value: 1e3, name: "Thousand" }
  ];

  for (const unit of units) {
    if (n >= unit.value) {
      const value = n / unit.value;
      return (
        value
          .toFixed(2)
          .replace(/\.00$/, "")
          .replace(/(\.\d)0$/, "$1") +
        " " +
        unit.name
      );
    }
  }

  return n.toString();
}

function cleanupFile(filePath) {
  setTimeout(() => {
    try {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    } catch (error) {}
  }, 5000);
            }
