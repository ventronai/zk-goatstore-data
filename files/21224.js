// code from goatstore
// api: https://store.agi.bd
exports.config = {
 name: "fork",
 version: "3.0.0",
 author: "𝐌𝐚𝐑𝐮𝐅",
 countDown: 5,
 role: 0,
 shortDescription: "Fork Link",
 longDescription: "Responds when fork or repository is mentioned.",
 category: "config",
 guide: { en: "Type 'fork' or 'repository'" }
};

const last = {};
const cool = 10000;
const REPO_LINK = "মুড়ি খা গা 🥂💋";

exports.onStart = async function () {};

exports.onChat = async function ({ event, api }) {
 const threadID = event.threadID;
 const text = (event.body || "").trim().toLowerCase();

 if (!text) return;
 if (text!== "fork" && text!== "repository" && text!== "repo" && text!== "github") return;

 if (last[threadID] && Date.now() - last[threadID] < cool) return;
 last[threadID] = Date.now();

 const msg =
`━━━━━━━━━━━━━━━━━━━━
💫___Fork চাহিয়া লজ্জা পাইবেন নাহহ -!😌🌸
━━━━━━━━━━━━━━━━━━━━
👉___কিন্তু এতই Fork নেওয়ার ইচ্ছা থাকলে আকাশ ভাইয়ের Fork নিতে পারেন -!😘🔥
━━━━━━━━━━━━━━━━━━━━
https://github.com/EryXenX/GoatBot-Pro.git
━━━━━━━━━━━━━━━━━━━━`;

 return api.sendMessage(msg, threadID, event.messageID);
};