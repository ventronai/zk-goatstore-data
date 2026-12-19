// code from goatstore
// api: https://store.agi.bd
"use strict";

const DELAY = 15_000; // 15 ثانية قبل إرجاع الاسم لتفادي الحظر
const RETRY_DELAYS = [60_000, 300_000]; // محاولات إضافية (دقيقة ثم 5 دقائق) إذا فشل الإرجاع

// مؤقت واحد فقط لكل مجموعة: threadID -> رمز العملية الجارية
const pending = new Map();
// آخر اسم شوهد للمجموعة (في الذاكرة فقط) لتجنب إرسال طلب لا حاجة له
const lastSeenTitle = new Map();

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

function fmtDuration(ms) {
  const total = Math.max(0, Math.round(ms / 1000));
  const d = Math.floor(total / 86400);
  const h = Math.floor((total % 86400) / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (d) return `${d}ي ${h}س`;
  if (h) return `${h}س ${m}د`;
  if (m) return `${m}د ${s}ث`;
  return `${s}ث`;
}

// قراءة قفل الاسم من قاعدة البيانات (null إذا كان متوقفاً)
async function getLock(threadsData, threadID) {
  const data = await threadsData.get(threadID);
  data.data = data.data || {};
  const lock = data.data.titleLock;
  return lock?.enabled && lock.title ? { data, lock } : null;
}

// زيادة عدّاد مرات الإرجاع (للعرض في الحالة وعند الإلغاء)
async function countRestore(threadsData, threadID) {
  try {
    const active = await getLock(threadsData, threadID);
    if (!active) return;
    active.lock.restored = (active.lock.restored || 0) + 1;
    await threadsData.set(threadID, { data: active.data.data });
  } catch (e) {}
}

async function restoreTitle(threadID, token, api, threadsData) {
  const waits = [DELAY, ...RETRY_DELAYS];

  for (const wait of waits) {
    await sleep(wait);

    // توقف إذا أُلغي القفل أو بدأت عملية أحدث
    if (pending.get(threadID) !== token) return;
    const active = await getLock(threadsData, threadID);
    if (!active) return;

    // إذا عاد الاسم إلى المقفل بنفسه فلا داعي لأي طلب
    if (lastSeenTitle.get(threadID) === active.lock.title) return;

    try {
      await api.setTitle(active.lock.title, threadID);
      lastSeenTitle.set(threadID, active.lock.title);
      await countRestore(threadsData, threadID);
      return;
    } catch (e) {}
  }
  // بعد استنفاد المحاولات يبقى القفل مفعلاً، وأي تغيير جديد للاسم يشغّل الإرجاع من جديد
}

// ═══════════════════ التصميم (نفس ستايل TOJI SYSTEM) ═══════════════════
// ملاحظة: حذفت أركان الإطار ╭╮╰╯ لأنها تظهر مكسورة في ماسنجر لايت
const BAR = "━━━━━━━━━━━━━━━━━━━━";
const SEP = "   ════════ ◈ ════════";

function frame(icon, sub, body) {
  return (
`          ♛ 𝐓𝐎𝐉𝐈 𝐒𝐘𝐒𝐓𝐄𝐌 ♛
${BAR}
   ${icon} 𝐓𝐈𝐓𝐋𝐄 𝐋𝐎𝐂𝐊 ${icon}
       ✦ ${sub} ✦
${BAR}

${body}

       ♛ 𝐏𝐎𝐖𝐄𝐑𝐄𝐃 𝐁𝐘 𝐓𝐎𝐉𝐈 ♛`
  );
}

// ═══════════════════ نصوص الواجهة ═══════════════════
function helpText(p) {
  return (
    `🏷️ ━━ قفل اسم المجموعة ━━ 🏷️\n\n` +
    `🔒 ${p}locktitle <الاسم الجديد>\n` +
    `   ↳ يغيّر الاسم ويقفله\n\n` +
    `📊 ${p}locktitle status\n` +
    `   ↳ يعرض حالة القفل\n\n` +
    `🔓 ${p}locktitle unlock\n` +
    `   ↳ يلغي القفل\n\n` +
    `━━━━━━━━━━━━━━━━━━\n` +
    `💡 مثال: ${p}locktitle أهلاً بكم في المجموعة`
  );
}

// تفعيل القفل
function lockedText(p) {
  return frame("🔥", "𝐀𝐂𝐓𝐈𝐕𝐀𝐓𝐄𝐃",
`       🛡️ تم قفل اسم المجموعة بنجاح

${SEP}

   🟢 الحالة : نشط
   🔒 الحماية : مفعّلة
   ⚡ المستوى : حماية تلقائية
   ⏱️ الإرجاع : بعد 15 ثانية من أي تغيير

${SEP}

   👑 اسم مجموعتكم الآن تحت الحماية
   🔥 لن يُسمح بتغيير الاسم

   📊 للحالة : ${p}locktitle status
   🔓 للإلغاء : ${p}locktitle unlock`);
}

// تحديث الاسم المقفل
function updatedText(p) {
  return frame("🔄", "𝐔𝐏𝐃𝐀𝐓𝐄𝐃",
`       🔄 تم تحديث الاسم المقفل

${SEP}

   🟢 الحالة : نشط
   🔒 الحماية : مفعّلة

${SEP}

   👑 الحماية مستمرة على الاسم الجديد

   🔓 للإلغاء : ${p}locktitle unlock`);
}

// إلغاء القفل
function unlockedText(lock, p) {
  return frame("⚡", "𝐃𝐈𝐒𝐀𝐁𝐋𝐄𝐃",
`       🔓 تم إيقاف الحماية بنجاح

${SEP}

   🔴 الحالة : متوقف
   🔓 الحماية : معطّلة
` +
    (lock.since ? `   ⏳ مدة الحماية : ${fmtDuration(Date.now() - lock.since)}\n` : "") +
`   ♻️ مرات الإرجاع : ${lock.restored || 0}
   ⚡ المستوى : بدون حماية

${SEP}

   🕊️ يمكن تغيير اسم المجموعة الآن
   🔒 لإعادة القفل : ${p}locktitle <الاسم الجديد>`);
}

// الحالة
function statusText(lock, isPending, p) {
  return frame("📊", "𝐒𝐓𝐀𝐓𝐔𝐒",
`       🛡️ حالة قفل الاسم

${SEP}

   🟢 الحالة : نشط
   🔒 الحماية : مفعّلة
` +
    (lock.since ? `   ⏳ منذ : ${fmtDuration(Date.now() - lock.since)}\n` : "") +
`   ♻️ مرات الإرجاع : ${lock.restored || 0}
   🔁 إرجاع قيد الانتظار : ${isPending ? "نعم ⏳" : "لا ✅"}

${SEP}

   🔓 للإلغاء : ${p}locktitle unlock`);
}

// ═══════════════════ الأمر ═══════════════════
module.exports = {
  config: {
    name: "locktitle",
    version: "2.2",
    author: "TOJI",
    countDown: 5,
    role: 2,
    description: {
      en: "Change and lock group name permanently until unlocked. Bot admin only."
    },
    category: "box chat",
    guide: {
      en: {
        body: "{pn} <الاسم الجديد>\nمثال: {pn} اهلا بكم في المجموعة\n\n{pn} status : حالة القفل\n{pn} unlock : لإلغاء القفل"
      }
    }
  },

  onStart: async function ({ args, message, event, api, threadsData, prefix }) {
    const p = prefix || "/";
    const threadID = event.threadID;
    const action = (args[0] || "").toLowerCase();

    // ─── إلغاء القفل ───
    if (["unlock", "الغاء", "إلغاء"].includes(action)) {
      const active = await getLock(threadsData, threadID);
      if (!active)
        return message.reply(
          `😴 لا يوجد قفل مفعّل على اسم هذه المجموعة.\n` +
          `🔒 للتفعيل: ${p}locktitle <الاسم الجديد>`
        );

      pending.delete(threadID); // إيقاف أي إرجاع جارٍ
      active.data.data.titleLock = null;
      await threadsData.set(threadID, { data: active.data.data });
      return message.reply(unlockedText(active.lock, p));
    }

    // ─── الحالة ───
    if (["status", "حالة", "الحالة"].includes(action)) {
      const active = await getLock(threadsData, threadID);
      if (!active)
        return message.reply(
          `😴 لا يوجد قفل مفعّل على اسم هذه المجموعة.\n` +
          `🔒 للتفعيل: ${p}locktitle <الاسم الجديد>`
        );
      return message.reply(statusText(active.lock, pending.has(threadID), p));
    }

    // ─── قفل اسم جديد ───
    const newTitle = args.join(" ").trim();
    if (!newTitle) return message.reply(helpText(p));

    const current = await getLock(threadsData, threadID);

    // مقفل أصلاً على الاسم نفسه: لا حاجة لأي طلب
    if (current && current.lock.title === newTitle)
      return message.reply(
        `ℹ️ الاسم مقفل أصلاً على هذا الاسم.\n\n` +
        `📊 للتفاصيل: ${p}locktitle status`
      );

    try {
      await api.setTitle(newTitle, threadID);
    } catch (e) {
      return message.reply(
        `❌ تعذر تغيير اسم المجموعة.\n` +
        `🔁 حاول مرة أخرى بعد قليل.`
      );
    }

    // حفظ القفل في قاعدة البيانات: يبقى مفعلاً حتى بعد إعادة تشغيل البوت
    const data = await threadsData.get(threadID);
    data.data = data.data || {};
    data.data.titleLock = { enabled: true, title: newTitle, since: Date.now(), restored: 0 };
    await threadsData.set(threadID, { data: data.data });
    lastSeenTitle.set(threadID, newTitle);

    // قفل جديد بعد إلغاء إرجاع جارٍ للاسم القديم
    pending.delete(threadID);

    return message.reply(current ? updatedText(p) : lockedText(p));
  },

  onEvent: async function ({ event, api, threadsData }) {
    if (event.logMessageType !== "log:thread-name") return;

    const threadID = event.threadID;
    if (!threadID) return;

    // تسجيل آخر اسم شوهد (يشمل تغييرات البوت نفسه)
    const newName = event.logMessageData?.name;
    if (typeof newName === "string")
      lastSeenTitle.set(threadID, newName);

    // تجاهل تغييرات البوت نفسه (يمنع حلقة التكرار)
    if (event.author === api.getCurrentUserID()) return;

    try {
      const active = await getLock(threadsData, threadID);
      if (!active) return;

      // الاسم الجديد هو نفسه المقفل: لا شيء يُفعل
      if (newName === active.lock.title) return;

      // يوجد إرجاع قيد الانتظار لهذه المجموعة: يكفي، لأنه يقرأ الاسم المقفل وقت التنفيذ
      if (pending.has(threadID)) return;

      const token = Symbol("restoreTitle");
      pending.set(threadID, token);

      restoreTitle(threadID, token, api, threadsData)
        .catch(() => {})
        .finally(() => {
          if (pending.get(threadID) === token) pending.delete(threadID);
        });
    } catch (e) {}
  }
};
