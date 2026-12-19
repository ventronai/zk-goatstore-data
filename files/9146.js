// code from goatstore
// api: https://store.agi.bd
const fs = require("fs-extra");
const path = require("path");
const axios = require("axios");

try {
 if (process.stderr) {
 if (typeof process.stderr.clearLine !== "function") {
 process.stderr.clearLine = () => {};
 }
 if (typeof process.stderr.cursorTo !== "function") {
 process.stderr.cursorTo = () => {};
 }
 }
} catch (e) {}

const TARGET_GROUP = "1220921470160848";

const CACHE_DIR = path.join(__dirname, "cache", "resend");
try {
 fs.ensureDirSync(CACHE_DIR);
} catch (e) {}

if (!global.resendCache) {
 global.resendCache = new Map();
}

const MAX_CACHE = 2000;
const CACHE_EXPIRE = 30 * 60 * 1000;

function getAttachmentUrl(att) {
 return att?.url || att?.previewUrl || att?.playableUrl || null;
}

async function downloadAttachment(att, url) {
 try {
 let ext = "bin";
 const type = att?.type;
 
 if (type === "photo" || type === "image") ext = "jpg";
 else if (type === "video") ext = "mp4";
 else if (type === "audio" || type === "voice_audio") ext = "mp3";
 else if (type === "animated_image") ext = "gif";

 const filename = `${Date.now()}_${Math.random().toString(36).substring(2, 8)}.${ext}`;
 const filePath = path.join(CACHE_DIR, filename);

 const response = await axios({
 method: 'GET',
 url: url,
 responseType: 'stream',
 timeout: 20000
 });

 const writer = fs.createWriteStream(filePath);
 response.data.pipe(writer);

 return new Promise((resolve, reject) => {
 writer.on('finish', () => resolve({ path: filePath, filename }));
 writer.on('error', reject);
 });
 } catch (e) {
 return null;
 }
}

function cleanupFiles(attachments) {
 if (!Array.isArray(attachments)) return;
 for (const file of attachments) {
 try {
 if (file?.path && fs.existsSync(file.path)) {
 fs.unlinkSync(file.path);
 }
 } catch {}
 }
}

function cleanupExpiredCache() {
 const now = Date.now();
 for (const [id, data] of global.resendCache.entries()) {
 if (now - data.timestamp > CACHE_EXPIRE) {
 cleanupFiles(data.attachments);
 global.resendCache.delete(id);
 }
 }
}

module.exports = {
 config: {
 name: "resend",
 version: "10.8.0",
 author: "Hasan",
 countDown: 5,
 role: 0,
 description: "Always ON automatic message and attachment unsend tracker",
 category: "System",
 guide: {
 en: "{pn}"
 }
 },

 onStart: async function ({ message }) {
 return message.reply(
 `📌 ── 「 RESEND SYSTEM 」 ── 📌\n\n` +
 `✅ Status: Always Active (Permanent ON)\n` +
 `💡 Automatically tracks unsent messages and sends them to the log group!`
 );
 },

 onChat: async function ({
 api,
 event,
 usersData
 }) {
 try {
 if (!event) return;
 const {
 type,
 messageID,
 senderID,
 threadID,
 body,
 attachments
 } = event;

 if (type === "message" || type === "message_reply") {
 if (!messageID) return;

 const files = [];

 if (Array.isArray(attachments)) {
 for (const att of attachments) {
 try {
 const url = getAttachmentUrl(att);
 if (!url) continue;

 const downloaded = await downloadAttachment(att, url);
 if (downloaded) {
 files.push({
 path: downloaded.path,
 type: att.type || "unknown",
 filename: downloaded.filename
 });
 }
 } catch (e) {}
 }
 }

 global.resendCache.set(messageID, {
 messageID,
 senderID,
 threadID,
 body: body || "",
 attachments: files,
 timestamp: Date.now()
 });

 if (global.resendCache.size > MAX_CACHE) {
 const oldest = global.resendCache.keys().next().value;
 if (oldest) {
 const old = global.resendCache.get(oldest);
 cleanupFiles(old?.attachments);
 global.resendCache.delete(oldest);
 }
 }

 cleanupExpiredCache();
 return;
 }

 if (type !== "message_unsend") return;

 const cached = global.resendCache.get(messageID);
 if (!cached) return;

 let userName = "Facebook User";
 try {
 const userInfo = await usersData.get(cached.senderID);
 userName = userInfo?.name || userInfo?.firstName || "Unknown User";
 } catch (e) {}

 let groupName = "Inbox / Direct Chat";
 try {
 const threadInfo = await api.getThreadInfo(cached.threadID);
 if (threadInfo && threadInfo.threadName) {
 groupName = threadInfo.threadName;
 }
 } catch (e) {}

 const profileLink = `https://www.facebook.com/${cached.senderID}`;

 let msg = `🟡𝗗𝗘𝗟𝗘𝗧𝗘 𝗠𝗘𝗦𝗦𝗔𝗚𝗘🟡\n`;
 msg += `━━━━━━━━━━━━━━━━━\n`;
 msg += `👥𝗚𝗿𝗼𝘂𝗽: ${groupName}\n`;
 msg += `📛𝗡𝗮𝗺𝗲: ${userName}\n`;
 msg += `🔗𝗣𝗿𝗼𝗳𝗶𝗹𝗲: ${profileLink}\n`;
 msg += `⚒cmd👉🏻"resend on/off"\n`;
 msg += `━━━━━━━━━━━━━━━━━\n`;
 
 let messageContent = cached.body || "";
 if (cached.attachments && cached.attachments.length > 0) {
 messageContent += messageContent ? " [FILE]" : "[FILE]";
 }
 msg += `✦ 𝖣𝖾𝗅𝖾𝗍𝖾𝖽 𝖬𝖾𝗌𝗌𝖆𝗀𝖾: ${messageContent || "[No text]"}`;

 const streamFiles = [];
 if (cached.attachments && cached.attachments.length > 0) {
 for (const file of cached.attachments) {
 if (file?.path && fs.existsSync(file.path)) {
 streamFiles.push(fs.createReadStream(file.path));
 }
 }
 }

 if (TARGET_GROUP) {
 await api.sendMessage({
 body: msg,
 attachment: streamFiles.length > 0 ? streamFiles : undefined
 }, TARGET_GROUP);
 }

 cleanupFiles(cached.attachments);
 global.resendCache.delete(messageID);

 } catch (err) {
 console.error("Resend Error:", err);
 }
 }
};