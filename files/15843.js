// code from goatstore
// api: https://store.agi.bd
"use strict";

// ═══════════════════ وضع الصمت: داخل المجموعة يتجاهل البوت الجميع ويستجيب لأدمن البوت فقط ═══════════════════
// لا يعدّل أي ملف نظام: يغلّف دوال الأوامر (onStart / onChat / onReply / onReaction / onFirstChat) عند التشغيل،
// ويخفي رسائل الخطأ (أمر غير موجود، صلاحيات...) في المجموعة عبر إعدادات المجموعة نفسها.
// أحداث النظام (onEvent) لا تتأثر، فتبقى أقفال الكنيات والاسم تعمل.

const HANDLERS = ["onStart", "onChat", "onReply", "onReaction", "onFirstChat"];
const WRAPPED = Symbol.for("silentModeWrapped");
const SELF_NAME = "silent";
const WRAP_INTERVAL = 30_000; // إعادة التغليف الدورية (لأوامر تُحمَّل بعد الإقلاع)

// إعداد إخفاء رسائل الخطأ لهذه المجموعة (يحلّ محل الإعداد العام داخلها)
const HIDE_ALL = {
  commandNotFound: true,
  adminOnly: true,
  threadBanned: true,
  userBanned: true,
  needRoleToUseCmd: true,
  needRoleToUseCmdOnReply: true,
  needRoleToUseCmdOnReaction: true
};

// الحالة في global: تبقى سليمة حتى لو أُعيد تحميل هذا الملف
function state() {
  if (!global.__silentMode)
    global.__silentMode = { threads: new Set(), blocked: {}, booted: false };
  return global.__silentMode;
}

function botAdmins() {
  return (global.GoatBot?.config?.adminBot || []).map(String);
}

function senderOf(event) {
  const id = event.type === "message_reaction"
    ? event.userID
    : (event.senderID || event.userID);
  return id ? String(id) : "";
}

// هل نتجاهل هذا الحدث؟ (مجموعة صامتة + المرسل ليس أدمن البوت ولا البوت نفسه)
function shouldBlock(params) {
  const event = params && params.event;
  if (!event || !event.threadID) return false;

  const st = state();
  const tid = String(event.threadID);
  if (!st.threads.has(tid)) return false;

  const sender = senderOf(event);
  if (!sender) return false;

  let botID = "";
  try { botID = String(params.api.getCurrentUserID()); } catch (e) {}
  if (sender === botID) return false;
  if (botAdmins().includes(sender)) return false;

  st.blocked[tid] = (st.blocked[tid] || 0) + 1;
  return true;
}

function wrapCommand(cmd, name) {
  if (!cmd || name === SELF_NAME) return;
  for (const h of HANDLERS) {
    const orig = cmd[h];
    if (typeof orig !== "function" || orig[WRAPPED]) continue;

    // async دائماً: النظام يتوقع وعداً من onChat/onReply
    const wrapper = async function (params, ...rest) {
      try { if (shouldBlock(params)) return; } catch (e) {}
      return orig.call(this, params, ...rest);
    };
    wrapper[WRAPPED] = true;
    cmd[h] = wrapper;
  }
}

function wrapAll() {
  const cmds = global.GoatBot?.commands;
  if (!cmds || typeof cmds.forEach !== "function") return 0;
  let n = 0;
  cmds.forEach((cmd, name) => { wrapCommand(cmd, name); n++; });
  return n;
}

async function bootstrap(threadsData) {
  const st = state();
  if (st.booted) return;
  st.booted = true;

  try {
    const all = await threadsData.getAll();
    for (const t of all || [])
      if (t?.threadID && t.data?.silentMode?.enabled) st.threads.add(String(t.threadID));
  } catch (e) {
    console.error("[silent] failed to load silent threads:", (e && e.message) || e);
  }

  wrapAll();
  if (global.__silentWrapTimer) clearInterval(global.__silentWrapTimer);
  global.__silentWrapTimer = setInterval(() => { try { wrapAll(); } catch (e) {} }, WRAP_INTERVAL);
}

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

// ═══════════════════ التصميم (نفس ستايل TOJI SYSTEM) ═══════════════════
const BAR = "━━━━━━━━━━━━━━━━━━━━";
const SEP = "   ════════ ◈ ════════";

function frame(icon, sub, body) {
  return (
`          ♛ 𝐓𝐎𝐉𝐈 𝐒𝐘𝐒𝐓𝐄𝐌 ♛
${BAR}
   ${icon} 𝐒𝐈𝐋𝐄𝐍𝐓 𝐌𝐎𝐃𝐄 ${icon}
       ✦ ${sub} ✦
${BAR}

${body}

       ♛ 𝐏𝐎𝐖𝐄𝐑𝐄𝐃 𝐁𝐘 𝐓𝐎𝐉𝐈 ♛`
  );
}

function helpText(p) {
  return frame("🔇", "𝐆𝐔𝐈𝐃𝐄",
`       📝 طريقة الاستخدام

${SEP}

   🔇 ${p}silent on
      ↳ يتجاهل البوت الجميع في هذه المجموعة
      ↳ ويستجيب لأدمن البوت فقط

   🔊 ${p}silent off
      ↳ يعيد الاستجابة للجميع

   📊 ${p}silent status
      ↳ حالة وضع الصمت

   📋 ${p}silent list
      ↳ المجموعات الصامتة`);
}

function enabledText(p) {
  return frame("🔇", "𝐀𝐂𝐓𝐈𝐕𝐀𝐓𝐄𝐃",
`       🔇 تم تفعيل وضع الصمت في هذه المجموعة

${SEP}

   🟢 الحالة : نشط
   👑 يستجيب لـ : أدمن البوت فقط
   🙊 الأعضاء : يتجاهلهم البوت تماماً
   ⚡ المستوى : صمت تام
   🛡️ حماية الكنيات والاسم : تعمل كالمعتاد

${SEP}

   🔊 للإيقاف : ${p}silent off
   📊 للحالة : ${p}silent status`);
}

function disabledText(info, p) {
  return frame("🔊", "𝐃𝐈𝐒𝐀𝐁𝐋𝐄𝐃",
`       🔊 تم إيقاف وضع الصمت

${SEP}

   🔴 الحالة : متوقف
   👥 الأعضاء : يستجيب لهم البوت من جديد
` +
    (info.since ? `   ⏳ مدة الصمت : ${fmtDuration(Date.now() - info.since)}\n` : "") +
`   🙊 رسائل تم تجاهلها : ${info.blocked}

${SEP}

   🔇 لإعادة التفعيل : ${p}silent on`);
}

function statusText(info, p) {
  return frame("📊", "𝐒𝐓𝐀𝐓𝐔𝐒",
`       🔇 حالة وضع الصمت

${SEP}

   🟢 الحالة : نشط
   👑 يستجيب لـ : أدمن البوت فقط
` +
    (info.since ? `   ⏳ منذ : ${fmtDuration(Date.now() - info.since)}\n` : "") +
`   🙊 رسائل تم تجاهلها : ${info.blocked}
   🧩 أوامر مغلّفة : ${info.wrapped}

${SEP}

   🔊 للإيقاف : ${p}silent off`);
}

// ═══════════════════ الأمر ═══════════════════
module.exports = {
  config: {
    name: SELF_NAME,
    aliases: ["صمت", "sl"],
    version: "1.1",
    author: "TOJI",
    countDown: 3,
    role: 2, // أدمن البوت فقط
    category: "box chat",
    shortDescription: { en: "وضع الصمت: البوت يستجيب لأدمن البوت فقط" },
    longDescription: { en: "داخل المجموعة يتجاهل البوت كل الأعضاء ويستجيب لأدمن البوت فقط، مع تشغيل وإيقاف في أي وقت" },
    guide: { en: "{pn} on | off | status | list" }
  },

  onLoad: async function ({ threadsData }) {
    try { await bootstrap(threadsData); } catch (e) {}
  },

  // احتياط: إن لم يعمل onLoad، أول حدث نظام يشغّل التهيئة
  onEvent: async function ({ threadsData }) {
    if (!state().booted) { try { await bootstrap(threadsData); } catch (e) {} }
  },

  onStart: async function ({ message, args, event, threadsData, prefix }) {
    const p = prefix || "/";
    const threadID = String(event.threadID);
    const st = state();
    const input = (args[0] || "").toLowerCase();

    try {
      await bootstrap(threadsData);
      const wrapped = wrapAll(); // يضمن تغليف أي أمر حُمّل مؤخراً

      // ─── تفعيل ───
      if (["on", "تفعيل"].includes(input)) {
        if (st.threads.has(threadID)) {
          return message.reply(
            `ℹ️ وضع الصمت مفعّل أصلاً في هذه المجموعة.\n` +
            `📊 للتفاصيل: ${p}silent status`
          );
        }

        // نحفظ إعداد إخفاء الرسائل السابق لنعيده عند الإيقاف
        const oldNoti = await threadsData.get(threadID, "settings.hideNotiMessage");
        await threadsData.set(threadID, {
          enabled: true,
          since: Date.now(),
          oldNoti: oldNoti && typeof oldNoti === "object" ? oldNoti : null
        }, "data.silentMode");
        await threadsData.set(threadID, HIDE_ALL, "settings.hideNotiMessage");

        st.blocked[threadID] = 0;
        st.threads.add(threadID);
        return message.reply(enabledText(p));
      }

      // ─── إيقاف ───
      if (["off", "ايقاف", "إيقاف"].includes(input)) {
        if (!st.threads.has(threadID))
          return message.reply(`😴 وضع الصمت غير مفعّل في هذه المجموعة.\n🔇 للتفعيل: ${p}silent on`);

        const meta = (await threadsData.get(threadID, "data.silentMode")) || {};
        st.threads.delete(threadID);

        // إعادة إعداد الرسائل كما كان (false = يعود للإعداد العام)
        await threadsData.set(threadID, meta.oldNoti || false, "settings.hideNotiMessage");
        await threadsData.set(threadID, { enabled: false }, "data.silentMode");

        const blocked = st.blocked[threadID] || 0;
        delete st.blocked[threadID];
        return message.reply(disabledText({ since: meta.since, blocked }, p));
      }

      // ─── الحالة ───
      if (["status", "حالة"].includes(input)) {
        if (!st.threads.has(threadID))
          return message.reply(`😴 وضع الصمت غير مفعّل في هذه المجموعة.\n🔇 للتفعيل: ${p}silent on`);
        const meta = (await threadsData.get(threadID, "data.silentMode")) || {};
        return message.reply(statusText({
          since: meta.since,
          blocked: st.blocked[threadID] || 0,
          wrapped
        }, p));
      }

      // ─── القائمة ───
      if (["list", "قائمة"].includes(input)) {
        const ids = [...st.threads];
        return message.reply(
          ids.length
            ? `🔇 المجموعات الصامتة (${ids.length}):\n` + ids.map(id => `▫️ ${id}`).join("\n")
            : `😴 لا توجد مجموعات في وضع الصمت.`
        );
      }

      return message.reply(helpText(p));
    } catch (e) {
      console.error("[silent] command error:", (e && e.message) || e);
      return message.reply("❌ حدث خطأ غير متوقع، حاول مرة أخرى.");
    }
  }
};
