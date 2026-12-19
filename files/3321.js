// code from goatstore
// api: https://store.agi.bd
const { createCanvas, loadImage } = require("canvas");
const fs = require("fs-extra");
const path = require("path");
const os = require("os");
const moment = require("moment-timezone");

const BRAND = "🪶 Aʀɪʏᴀɴ ➝ 🌷🩶💋";

module.exports = {
  config: {
    name: "up",
    version: "15.0",
    author: "ARIYAN",
    countDown: 5,
    role: 0,
    description: "Ultra Fast Premium Bot System Status",
    category: "system",
    guide: "{pn}"
  },

  onStart: async function ({ api, event, message, usersData }) {
    const ownerID = "61595801918962";
    let imagePath;

    try {
      const wait = await message.reply("⚙️ apnr dirim puron hobe wait korun 🐤!");

      // ওনারের প্রোফাইল পিকচার ফেচ করা
      let avatarImg = null;
      try {
        const avatarUrl = await usersData.getAvatarUrl(ownerID);
        if (avatarUrl) {
          avatarImg = await loadImage(avatarUrl);
        }
      } catch (e) {
        console.error("Avatar load error:", e);
      }

      // সিস্টেম ডাটা ক্যালকুলেশন
      const uptime = process.uptime();
      const hours = Math.floor(uptime / 3600);
      const mins = Math.floor((uptime % 3600) / 60);
      const secs = Math.floor(uptime % 60);

      const totalRAM = (os.totalmem() / (1024 ** 3)).toFixed(2);
      const usedRAM = ((os.totalmem() - os.freemem()) / (1024 ** 3)).toFixed(2);
      const cpuCores = os.cpus().length;
      const platform = os.platform().toUpperCase();
      const arch = os.arch();
      const timeNow = moment().tz("Asia/Dhaka").format("hh:mm:ss A");

      const width = 800;
      const height = 800;
      const canvas = createCanvas(width, height);
      const ctx = canvas.getContext("2d");

      // ব্যাকগ্রাউন্ড ডার্ক নিওন গ্রেডিয়েন্ট
      const bg = ctx.createLinearGradient(0, 0, width, height);
      bg.addColorStop(0, "#05050f");
      bg.addColorStop(0.5, "#0d0a26");
      bg.addColorStop(1, "#05050f");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // ব্যাকগ্রাউন্ড পার্টিকেলস বা ডট ইফেক্ট
      ctx.fillStyle = "rgba(0, 255, 255, 0.25)";
      for (let i = 0; i < 40; i++) {
        const px = (i * 137) % width;
        const py = (i * 93) % height;
        ctx.beginPath();
        ctx.arc(px, py, 2, 0, Math.PI * 2);
        ctx.fill();
      }

      // নিওন বর্ডার ফ্রেম
      ctx.strokeStyle = "#00FFFF";
      ctx.lineWidth = 12;
      ctx.shadowBlur = 20;
      ctx.shadowColor = "#00FFFF";
      ctx.strokeRect(30, 30, width - 60, height - 60);
      ctx.shadowBlur = 0;

      // টাইটেল
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "bold 50px Arial";
      ctx.textAlign = "left";
      ctx.fillText("CORE ENGINE", 70, 115);
      ctx.fillStyle = "#00FFFF";
      ctx.fillText("MONITOR", 70, 175);

      // ওনার প্রোফাইল (HD Circle - Right Top)
      ctx.save();
      ctx.beginPath();
      ctx.arc(630, 140, 85, 0, Math.PI * 2);
      ctx.clip();
      if (avatarImg) {
        ctx.drawImage(avatarImg, 545, 55, 170, 170);
      } else {
        ctx.fillStyle = "#1e1b4b";
        ctx.fillRect(545, 55, 170, 170);
      }
      ctx.restore();

      // প্রোফাইল সার্কেল বর্ডার
      ctx.beginPath();
      ctx.arc(630, 140, 90, 0, Math.PI * 2);
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#00FFFF";
      ctx.shadowBlur = 12;
      ctx.shadowColor = "#00FFFF";
      ctx.stroke();
      ctx.shadowBlur = 0;

      // ওনার নাম
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "bold 20px Arial";
      ctx.textAlign = "center";
      ctx.fillText("ARIYAN AHMED", 630, 255);

      // সিস্টেম ইনফো লিস্ট (up3 এর স্টাইল অনুযায়ী)
      const stats = [
        { l: "⏱️ UPTIME", v: `${hours}h ${mins}m ${secs}s` },
        { l: "💾 USED RAM", v: `${usedRAM} GB / ${totalRAM} GB` },
        { l: "🖥️ PLATFORM", v: `${platform} (${arch})` },
        { l: "⚙️ CPU CORES", v: `${cpuCores} Cores` },
        { l: "⏰ TIMEZONE", v: `Asia/Dhaka` }
      ];

      stats.forEach((s, idx) => {
        const y = 330 + (idx * 68);
        
        // বক্স ব্যাকগ্রাউন্ড
        ctx.fillStyle = "rgba(0, 255, 255, 0.08)";
        ctx.beginPath();
        ctx.roundRect(70, y - 38, 660, 52, 10);
        ctx.fill();

        // লেবেল
        ctx.fillStyle = "#00FFFF";
        ctx.font = "bold 24px Arial";
        ctx.textAlign = "left";
        ctx.fillText(`>> ${s.l}`, 95, y - 4);

        // ভ্যালু
        ctx.fillStyle = "#FFFFFF";
        ctx.font = "bold 24px Arial";
        ctx.textAlign = "right";
        ctx.fillText(s.v, 705, y - 4);
      });

      // ফুটার ব্র্যান্ডিং
      ctx.fillStyle = "#FF007F";
      ctx.font = "bold 18px Arial";
      ctx.textAlign = "center";
      ctx.fillText(`DESIGNED BY ${BRAND}`, width / 2, 730);

      // ক্যাশ ফোল্ডারে সেভ করা
      const cacheDir = path.join(__dirname, "cache");
      await fs.ensureDir(cacheDir);
      imagePath = path.join(cacheDir, `up_${Date.now()}.png`);

      await fs.writeFile(imagePath, canvas.toBuffer("image/png"));

      // ওয়েটিং ম্যাসেজ রিমুভ করা
      try {
        await api.unsendMessage(wait.messageID);
      } catch (e) {}

      // ইমেজ পাঠানো
      return message.reply(
        {
          body: "🚀 999+din up hobe dirim 😞🥀!",
          attachment: fs.createReadStream(imagePath)
        },
        () => {
          fs.remove(imagePath).catch(() => {});
        }
      );

    } catch (err) {
      console.error("[UP ERROR]", err);
      if (imagePath) await fs.remove(imagePath).catch(() => {});
      return message.reply("❌ জানু, সিস্টেম ডাটা লোড করতে সমস্যা হয়েছে!");
    }
  }
};
