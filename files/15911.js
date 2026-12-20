// code from goatstore
// api: https://store.agi.bd
const fs = require("fs");
const path = require("path");

const DATA_DIR = path.join(__dirname, "cache");
const DATA_FILE = path.join(DATA_DIR, "antiout.json");

function readSettings() {
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
  } catch {
    return {};
  }
}
function writeSettings(data) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

module.exports = {
  config: {
    name: "antiout",
    aliases: ["autorejoin"],
    version: "2.0.0",
    author: "saju_islam",
    countDown: 3,
    role: 1,
    category: "box chat",
    shortDescription: { en: "Toggle auto-rejoin for members who leave" },
    guide: { en: "{pn} on/off/status" }
  },

  onStart: async function ({ api, event, args, message }) {
    const tid = String(event.threadID);
    const action = String(args[0] || "status").toLowerCase();
    const data = readSettings();

    if (!["on", "off", "status"].includes(action)) {
      return message.reply("Usage: antiout on | off | status");
    }
    if (action === "status") {
      return message.reply(`🔐 Anti-Out: ${data[tid] ? "ON" : "OFF"}`);
    }
    if (action === "on") data[tid] = true;
    else delete data[tid];

    try {
      writeSettings(data);
      return message.reply(`✅ Anti-Out ${action === "on" ? "enabled" : "disabled"} for this group.`);
    } catch (err) {
      console.error("[antiout] settings write failed:", err);
      return message.reply("❌ Could not save settings. Check file permissions.");
    }
  }
};
