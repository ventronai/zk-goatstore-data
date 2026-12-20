// code from goatstore
// api: https://store.agi.bd
const fs = require("fs-extra");
const path = require("path");
const axios = require("axios");

// টার্গেট লগ গ্রুপ আইডি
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
 version: "10.2.0",
 author: "HR ID OY",
 countDown: 5,
 role: 1,
 description: "Send unsent messages and attachments to the log group",
 category: "System",
 guide: {
 en: "{pn} on\n{pn} off\n{pn}"
 }
 },

 onStart: async function ({ message, event, args, threadsData, role }) {
 if (role < 1) {
 return message.reply("❌ এই command ব্যবহার করার permission তোমার নেই।");
 }

 const threadID = event.threadID;
 const data = await threadsData.get(threadID, "data", {});
 const enabled = data?.resend !== false;

 if (!args[0]) {
 return message.reply(
 `📌 RESEND STATUS\n\n` +
 `Status: ${enabled ? "✅ ON" : "❌ OFF"}\n\n` +
 `• resend on\n` +
 `• resend off`
 );
 }

 const input = String(args[0]).toLowerCase();

 if (input === "on") {
 await threadsData.set(threadID, true, "data.resend");
 return message.reply("✅ Resend system ON করা হয়েছে।");
 }

 if (input === "off") {
 await threadsData.set(threadID, false, "data.resend");
 return message.reply("❌ Resend system OFF করা হয়েছে।");
 }

 return message.reply("⚠️ ব্যবহার:\n\nresend on\nresend off");
 },

 onChat: async function ({
 api,
 event,
 usersData,
 threadsData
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

 // ================================
 // CACHE MESSAGE
 // ================================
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

 // ================================
 // UNSEND
 // ================================
 if (type !== "message_unsend") return;

 const data = await threadsData.get(threadID, "data", {});
 if (data?.resend === false) return;

 const cached = global.resendCache.get(messageID);
 if (!cached) return;

 const originalSenderID = cached.senderID || senderID;
 const originalThreadID = cached.threadID || threadID;

 let userName = "Unknown User";
 let groupName = "Unknown Group";

 try {
 const user = await usersData.get(originalSenderID);
 if (user?.name) userName = user.name;
 } catch {}

 if (userName === "Unknown User") {
 try {
 const info = await api.getUserInfo(originalSenderID);
 if (info?.[originalSenderID]?.name) {
 userName = info[originalSenderID].name;
 }
 } catch {}
 }

 try {
 const info = await api.getThreadInfo(originalThreadID);
 groupName = info?.threadName || "Unnamed Group";
 } catch {}

 let msgText = `🚨 **Unsent Message Detected!**\n\n` +
 `👤 **User:** ${userName} (${originalSenderID})\n` +
 `👥 **Group:** ${groupName} (${originalThreadID})\n`;

 if (cached.body) {
 msgText += `💬 **Message:** ${cached.body}`;
 } else {
 msgText += `💬 **Message:** [No text / Media only]`;
 }

 const streamFiles = [];
 if (Array.isArray(cached.attachments) && cached.attachments.length > 0) {
 for (const file of cached.attachments) {
 try {
 if (file?.path && fs.existsSync(file.path)) {
 streamFiles.push(fs.createReadStream(file.path));
 }
 } catch {}
 }
 }

 await api.sendMessage({
 body: msgText,
 attachment: streamFiles.length > 0 ? streamFiles : undefined
 }, TARGET_GROUP);

 cleanupFiles(cached.attachments);
 global.resendCache.delete(messageID);

 } catch (err) {}
 }
};