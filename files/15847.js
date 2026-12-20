// code from goatstore
// api: https://store.agi.bd
const fs = require("fs");
const path = require("path");
const axios = require("axios");
const { pipeline } = require("stream/promises");

// منع التداخل في نفس المجموعة
const processingGroups = new Set();
// كولداون لكل مجموعة (لمنع اللوب والسبام)
const lastRestore = new Map();

const RESTORE_DELAY = 15000;   // انتظار قبل الاستعادة
const RETRY_DELAY = 5000;      // انتظار قبل المحاولة الثانية
const COOLDOWN = 60000;        // أقل فترة بين استعادتين
const DOWNLOAD_TIMEOUT = 20000;

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function downloadAndSaveImage(imageUrl, savePath) {
  const response = await axios({
    url: imageUrl,
    method: "GET",
    responseType: "stream",
    timeout: DOWNLOAD_TIMEOUT
  });
  // pipeline يغلق الملفات تلقائياً عند الخطأ
  await pipeline(response.data, fs.createWriteStream(savePath));
}

function removeFile(filePath) {
  if (!filePath) return;
  fs.unlink(filePath, () => {});
}

module.exports = {
  config: {
    name: "lockimg",
    aliases: ["imglock", "antilogo"],
    version: "3.0",
    author: "TOJI",
    countDown: 5,
    role: 2,
    shortDescription: "قفل صورة المجموعة",
    longDescription: "يمنع أي شخص من تغيير صورة المجموعة مع نظام إعادة تلقائي آمن",
    category: "box chat",
    guide: "{pn} on: تفعيل قفل الصورة الحالية\n{pn} off: إيقاف القفل"
  },

  onStart: async function ({ event, api, threadsData, message, args }) {
    const threadID = event.threadID;
    const data = (await threadsData.get(threadID)) || {};

    data.data = data.data || {};
    data.data.lockimg = data.data.lockimg || {};

    const action = args[0] ? args[0].toLowerCase() : "";

    // ───── إيقاف الحماية ─────
    if (action === "off") {
      removeFile(data.data.lockimg.imagePath);
      data.data.lockimg.enabled = false;
      data.data.lockimg.imagePath = null;
      lastRestore.delete(threadID);

      await threadsData.set(threadID, data.data, "data");

      return message.reply(
`          ♛ 𝐓𝐎𝐉𝐈 𝐒𝐘𝐒𝐓𝐄𝐌 ♛
╭━━━━━━━━━━━━━━━━━━╮
   ⚡ 𝐈𝐌𝐀𝐆𝐄 𝐋𝐎𝐂𝐊 ⚡
       ✦ 𝐃𝐈𝐒𝐀𝐁𝐋𝐄𝐃 ✦
╰━━━━━━━━━━━━━━━━━━╯

       🔓 تم إيقاف الحماية بنجاح

   ════════ ◈ ════════

   🔴 الحالة : متوقف
   🔓 الحماية : معطّلة
   🖼️ النظام : IMAGE GUARD
   ⚡ المستوى : بدون حماية

   ════════ ◈ ════════

   🕊️ يمكن تغيير صورة المجموعة الآن
   👑 انتهى نظام الحماية

       ♛ 𝐏𝐎𝐖𝐄𝐑𝐄𝐃 𝐁𝐘 𝐓𝐎𝐉𝐈 ♛`
      );
    }

    // ───── تفعيل الحماية ─────
    if (action === "on") {
      try {
        const threadInfo = await api.getThreadInfo(threadID);
        const currentImage = threadInfo.imageSrc;

        if (!currentImage) {
          return message.reply(
            "❌ لا توجد صورة للمجموعة حاليا.\n🖼️ ضع صورة أولا ثم أعد تفعيل القفل."
          );
        }

        const cacheDir = path.join(__dirname, "cache");
        if (!fs.existsSync(cacheDir)) {
          fs.mkdirSync(cacheDir, { recursive: true });
        }

        const imagePath = path.join(cacheDir, `lockimg_${threadID}.jpg`);

        // تحميل وحفظ النسخة الأصلية
        await downloadAndSaveImage(currentImage, imagePath);

        data.data.lockimg.enabled = true;
        data.data.lockimg.imagePath = imagePath;
        lastRestore.delete(threadID);

        await threadsData.set(threadID, data.data, "data");

        return message.reply(
`          ♛ 𝐓𝐎𝐉𝐈 𝐒𝐘𝐒𝐓𝐄𝐌 ♛
╭━━━━━━━━━━━━━━━━━━╮
   🔥 𝐈𝐌𝐀𝐆𝐄 𝐋𝐎𝐂𝐊 🔥
       ✦ 𝐀𝐂𝐓𝐈𝐕𝐀𝐓𝐄𝐃 ✦
╰━━━━━━━━━━━━━━━━━━╯

       🛡️ تم تفعيل الحماية بنجاح

   ════════ ◈ ════════

   🟢 الحالة : نشط
   🔒 الحماية : مفعّلة
   🖼️ النظام : IMAGE GUARD
   ⚡ المستوى : حماية تلقائية

   ════════ ◈ ════════

   👑 صورتكم الآن تحت الحماية
   🔥 لن يُسمح بتغيير صورة المجموعة

       ♛ 𝐏𝐎𝐖𝐄𝐑𝐄𝐃 𝐁𝐘 𝐓𝐎𝐉𝐈 ♛`
        );
      } catch (err) {
        console.error("[lockimg] enable failed:", err.message);
        return message.reply(
          "❌ حدث خطأ أثناء تفعيل القفل.\n⚠️ تأكد من وجود صورة للمجموعة وحاول مجددا."
        );
      }
    }

    // ───── رسالة الاستخدام ─────
    return message.reply(
`♛ 𝐓𝐎𝐉𝐈 𝐒𝐘𝐒𝐓𝐄𝐌 ♛
━━━━━━━━━━━━━━━━━━
🖼️ 𝐈𝐌𝐀𝐆𝐄 𝐆𝐔𝐀𝐑𝐃

🔒 .lockimg on
   تفعيل حماية صورة المجموعة

🔓 .lockimg off
   إيقاف حماية صورة المجموعة

━━━━━━━━━━━━━━━━━━
👑 𝐏𝐎𝐖𝐄𝐑𝐄𝐃 𝐁𝐘 𝐓𝐎𝐉𝐈 ♛`
    );
  },

  onEvent: async function ({ event, api, threadsData }) {
    if (!event || !event.threadID) return;
    if (event.logMessageType !== "log:thread-image") return;

    const { threadID, author } = event;

    // 1) تجاهل تغيير البوت نفسه (يمنع اللوب اللانهائي)
    let botID = null;
    try { botID = String(api.getCurrentUserID()); } catch (e) {}
    if (botID && String(author) === botID) return;

    // 2) منع التداخل والكولداون
    if (processingGroups.has(threadID)) return;
    if (Date.now() - (lastRestore.get(threadID) || 0) < COOLDOWN) return;

    let lock;
    try {
      const data = await threadsData.get(threadID);
      lock = data?.data?.lockimg;
    } catch (e) {
      console.error("[lockimg] read data failed:", e.message);
      return;
    }

    if (!lock?.enabled || !lock.imagePath) return;
    if (!fs.existsSync(lock.imagePath)) return;

    processingGroups.add(threadID);
    lastRestore.set(threadID, Date.now());

    try {
      await sleep(RESTORE_DELAY);

      try {
        await api.changeGroupImage(fs.createReadStream(lock.imagePath), threadID);
      } catch (e1) {
        console.error("[lockimg] restore attempt 1 failed:", e1.message || e1);
        await sleep(RETRY_DELAY);
        await api.changeGroupImage(fs.createReadStream(lock.imagePath), threadID);
      }
    } catch (e2) {
      console.error("[lockimg] restore failed:", e2.message || e2);
    } finally {
      // تحديث وقت الكولداون بعد الانتهاء الفعلي
      lastRestore.set(threadID, Date.now());
      processingGroups.delete(threadID);
    }
  }
};
