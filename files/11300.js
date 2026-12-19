// code from goatstore
// api: https://store.agi.bd
// ===== TTY PATCH =====
if (!process.stderr.clearLine) process.stderr.clearLine = () => {};
if (!process.stderr.cursorTo) process.stderr.cursorTo = () => {};
if (!process.stdout.clearLine) process.stdout.clearLine = () => {};
if (!process.stdout.cursorTo) process.stdout.cursorTo = () => {};
// =====================

const fs = require("fs");
const path = require("path");
const nickPath = path.join(__dirname, "botnick.json");

// ফাইল না থাকলে বানায় নিবে
if (!fs.existsSync(nickPath)) {
  fs.writeFileSync(nickPath, "{}", "utf8");
}

function loadNick() {
  try {
    return JSON.parse(fs.readFileSync(nickPath, "utf8"));
  } catch { 
    return {}; 
  }
}

function saveNick(data) {
  fs.writeFileSync(nickPath, JSON.stringify(data, null, 2), "utf8");
}

module.exports.config = {
  name: "botnick",
  aliases: ["nick", "name"],
  version: "1.0.0",
  author: "RAYHAN",
  countDown: 1,
  role: 0,
  description: "Bot er nam set koro",
  category: "chat",
  guide: {
    en: "botnick set বাবু\nbotnick show\nbotnick del"
  }
};

module.exports.onStart = async function({ api, event, args }) {
  let sub = args[0]?.toLowerCase();
  let threadID = event.threadID;
  let data = loadNick();

  if (!sub) return api.sendMessage(
`👑 BOTNICK SYSTEM
──────────────
set নাম - Bot er nam set koro
show - Current nam dekho
del - Nam delete koro
──────────────
Example: botnick set বাবু`, threadID, event.messageID);

  // SET
  if (sub === "set") {
    let nick = args.slice(1).join(" ").trim();
    if (!nick) return api.sendMessage("❌ Nam dao: botnick set বাবু", threadID, event.messageID);
    data[threadID] = nick;
    saveNick(data);
    return api.sendMessage(`✅ Done! Ekhon theke amar nam: ${nick}`, threadID, event.messageID);
  }

  // SHOW
  if (sub === "show") {
    let nick = data[threadID] || "Bot";
    return api.sendMessage(`📝 Amar current nam: ${nick}`, threadID, event.messageID);
  }

  // DEL
  if (sub === "del" || sub === "delete") {
    delete data[threadID];
    saveNick(data);
    return api.sendMessage(`🗑️ Nam delete hoise. Ekhon default: Bot`, threadID, event.messageID);
  }
};

module.exports.onChat = async function({ api, event }) {
  if (!event.body || event.senderID == api.getCurrentUserID()) return;
  let data = loadNick();
  let nick = data[event.threadID] || "Bot";
  let body = event.body.toLowerCase();
  
  // Bot ke mention korle reply dibe
  if (body.includes(nick.toLowerCase()) || body.includes("bot")) {
    const replies = [
      "Ji bos bolen? 👀",
      "Hmm shuni",
      "Dakcho keno? 😏",
      "Ami ekhane bos"
    ];
    return api.sendMessage(replies[Math.floor(Math.random() * replies.length)], event.threadID, event.messageID);
  }
};