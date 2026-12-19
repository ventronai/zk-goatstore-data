// code from goatstore
// api: https://store.agi.bd
const moment = require("moment-timezone");
const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");
const { downloadVideo } = require("sagor-video-downloader");

const TZ = "Asia/Dhaka";
const CACHE_DIR = path.join(__dirname, "cache", "autotimer");
const STATE_FILE = path.join(CACHE_DIR, "state.json");
const CHECK_INTERVAL = 15000;

let interval = null;
let running = false;
let prayerTimes = {};
let prayerDate = "";
let hourlyIndex = 0;
const sent = new Set();

const PRAYER_VIDEOS = {
  Fajr: "https://files.catbox.moe/ee9khu.mp4",
  Dhuhr: "https://files.catbox.moe/c5qbek.mp4",
  Asr: "https://files.catbox.moe/vcgbxq.mp4",
  Maghrib: "https://files.catbox.moe/y8pnz7.mp4",
  Isha: "https://files.catbox.moe/rpnut9.mp4"
};

const VIDEO_LINKS = [
  "https://vm.tiktok.com/ZSgjEsuVY/",
  "https://vm.tiktok.com/ZSgjoJSTf/",
  "https://vm.tiktok.com/ZSgjETWbr/",
  "https://vm.tiktok.com/ZSgjETe5S/",
  "https://vm.tiktok.com/ZSgjorety/",
  "https://vm.tiktok.com/ZSgjo2GHV/",
  "https://vm.tiktok.com/ZSgjoNAYo/",
  "https://vm.tiktok.com/ZSgjobepV/",
  "https://vm.tiktok.com/ZSgjoUQ7m/",
  "https://vm.tiktok.com/ZSgjoDSma/",
  "https://vm.tiktok.com/ZSg61d42X/",
  "https://vm.tiktok.com/ZSg6156Cr/",
  "https://vm.tiktok.com/ZSg61DbyV/",
  "https://vm.tiktok.com/ZSg61rF7Q/",
  "https://vm.tiktok.com/ZSg61n5hw/"
];

const PRAYER_NAMES = { Fajr: "Fajr", Dhuhr: "Dhuhr", Asr: "Asr", Maghrib: "Maghrib", Isha: "Isha" };

async function loadState() { await fs.ensureDir(CACHE_DIR); try { const s = await fs.readJson(STATE_FILE); hourlyIndex = s.hourlyIndex % VIDEO_LINKS.length; } catch { hourlyIndex = 0; } }
async function saveState() { await fs.writeJson(STATE_FILE, { hourlyIndex }, { spaces: 2 }); }
async function getPrayerTimes() { const date = moment().tz(TZ).format("DD-MM-YYYY"); const res = await axios.get("https://api.aladhan.com/v1/timings/" + date, { params: { latitude: 23.8103, longitude: 90.4125, method: 1, school: 1 } }); return res.data.data.timings; }
async function refreshPrayerTimes() { try { prayerTimes = await getPrayerTimes(); prayerDate = moment().tz(TZ).format("YYYY-MM-DD"); } catch {} }
function validFile(f) { try { return fs.existsSync(f) && fs.statSync(f).size > 0; } catch { return false; } }
async function downloadDirect(url, dest) { const r = await axios.get(url, { responseType: "stream" }); await new Promise((res, rej) => { const w = fs.createWriteStream(dest); r.data.pipe(w); w.on("finish", res); w.on("error", rej); }); return dest; }
function extractResult(r) { if (typeof r === "string" || Buffer.isBuffer(r)) return r; if (r && typeof r === "object") return r.filePath || r.filepath || r.path || r.videoUrl || r.url || null; return null; }
async function getPrayerVideo(k) { const d = path.join(CACHE_DIR, "prayer_" + k + ".mp4"); if (validFile(d)) return d; return downloadDirect(PRAYER_VIDEOS[k], d); }
async function getHourlyVideo(i) { const d = path.join(CACHE_DIR, "hourly_" + (i+1) + ".mp4"); if (await fs.pathExists(d)) await fs.remove(d); const result = await downloadVideo(VIDEO_LINKS[i]); const ex = extractResult(result); if (Buffer.isBuffer(ex)) { await fs.writeFile(d, ex); return d; } if (typeof ex === "string" && validFile(ex)) { await fs.copyFile(ex, d); return d; } if (typeof ex === "string" && ex.startsWith("http")) return downloadDirect(ex, d); throw new Error("no video"); }
async function sendToGroups(api, body, file) { const threads = await api.getThreadList(200, null, ["INBOX"]); const groups = threads.filter(t => t.isGroup); for (const th of groups) { try { await api.sendMessage({ body, attachment: fs.createReadStream(file) }, th.threadID); } catch {} await new Promise(r => setTimeout(r, 1200)); } }
function findPrayer(now) { for (const [n, v] of Object.entries(prayerTimes)) { if (String(v).slice(0,5) === now.format("HH:mm")) return n; } return null; }

module.exports = {
  config: { name: "autotimer", version: "7.0.2", author: "ariYa'n bb'z", role: 2, category: "system" },
  onStart: async function({ message, args }) {
    const cmd = (args[0] || "status").toLowerCase();
    if (cmd === "reload") { for (const f of await fs.readdir(CACHE_DIR)) { if (f.endsWith(".mp4")) await fs.remove(path.join(CACHE_DIR, f)); } return message.reply("Cache clear done"); }
    return message.reply("AutoTimer ON - Next video: " + (hourlyIndex+1));
  },
  onLoad: function({ api }) {
    if (interval) return;
    fs.ensureDirSync(CACHE_DIR);
    (async () => {
      await loadState(); await refreshPrayerTimes();
      interval = setInterval(async () => {
        if (running) return; running = true;
        let sel = null;
        try {
          const now = moment().tz(TZ); const date = now.format("YYYY-MM-DD"); const min = now.format("HH:mm");
          if (date !== prayerDate) await refreshPrayerTimes();
          const prayer = findPrayer(now); const key = date + "_" + min;
          if (sent.has(key)) return;
          let body, file;
          if (prayer) { body = prayer + " Namaz Time - " + now.format("hh:mm A"); file = await getPrayerVideo(prayer); }
          else if (now.minute() === 0) { sel = hourlyIndex; body = "Hourly Reminder - " + now.format("hh:mm A"); file = await getHourlyVideo(sel); }
          else return;
          await sendToGroups(api, body, file); sent.add(key);
          if (sel !== null) { hourlyIndex = (sel + 1) % VIDEO_LINKS.length; await saveState(); }
        } catch (e) { console.log(e.message); if (sel !== null) { hourlyIndex = (sel + 1) % VIDEO_LINKS.length; await saveState(); } }
        finally { running = false; }
      }, CHECK_INTERVAL);
    })();
  }
};