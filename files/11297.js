// code from goatstore
// api: https://store.agi.bd
"use strict";

const DELAY = 15_000;
const SHORT_DELAY = 5_000;
const processing = new Set();

const chains = new Map();
function runSequential(threadID, task) {
  const prev = chains.get(threadID) || Promise.resolve();
  const next = prev.then(task).catch(() => {});
  chains.set(threadID, next);
  return next;
}

const applyRuns = new Map();

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

function fmtDuration(ms) {
  const total = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h) return `${h}س ${m}د`;
  if (m) return `${m}د ${s}ث`;
  return `${s}ث`;
}

// ═══════════════════ التصميم (نفس ستايل TOJI SYSTEM) ═══════════════════
// ملاحظة: حذفت أركان الإطار لأنها تظهر مكسورة في ماسنجر لايت
const BAR = "━━━━━━━━━━━━━━━━━━━━";
const SEP = "   ════════ ◈ ════════";

function frame(icon, sub, body) {
  return (
`          ♛ 𝐓𝐎𝐉𝐈 𝐒𝐘𝐒𝐓𝐄𝐌 ♛
${BAR}
   ${icon} 𝐍𝐀𝐌𝐄 𝐋𝐎𝐂𝐊 ${icon}
       ✦ ${sub} ✦
${BAR}

${body}

       ♛ 𝐏𝐎𝐖𝐄𝐑𝐄𝐃 𝐁𝐘 𝐓𝐎𝐉𝐈 ♛`
  );
}

function helpText(p) {
  return frame("🛡️", "𝐆𝐔𝐈𝐃𝐄",
`       📝 طريقة الاستخدام

${SEP}

   🔒 ${p}lockname 🔥 {userName}
      ↳ قفل الكنيات وحمايتها للجميع

   🔓 ${p}lockname unlock
      ↳ إيقاف الحماية

${SEP}

   💡 {userName} = اسم العضو
   💡 {userID} = معرّف العضو`);
}

function enabledText(count, p) {
  return frame("🔥", "𝐀𝐂𝐓𝐈𝐕𝐀𝐓𝐄𝐃",
`       🛡️ تم تفعيل الحماية بنجاح

${SEP}

   🟢 الحالة : نشط
   🔒 الحماية : مفعّلة
   👁️ المراقبة : نشطة
   👥 عدد الأعضاء : ${count}
   ⏱️ مدة التطبيق : ~${fmtDuration(count * DELAY)}

${SEP}

   ✨ جارٍ تطبيق الأسماء على الأعضاء
   👑 أي تغيير لاحق سيُرجَع تلقائياً

   🔓 للإيقاف : ${p}lockname unlock`);
}

function completedText(done, total) {
  return frame("💠", "𝐂𝐎𝐌𝐏𝐋𝐄𝐓𝐄𝐃",
`       ✅ اكتمل تطبيق الأسماء

${SEP}

   🟢 الحالة : مستقرة
   🔒 الحماية : تعمل
   👁️ المراقبة : نشطة
   👥 الأعضاء المعالجون : ${done}/${total}

${SEP}

   🏆 مجموعتكم الآن تحت الحماية
   🔥 لن يُسمح بتغيير الكنيات`);
}

function disabledText(p) {
  return frame("⚡", "𝐃𝐈𝐒𝐀𝐁𝐋𝐄𝐃",
`       🔓 تم إيقاف الحماية بنجاح

${SEP}

   🔴 الحالة : متوقف
   🔓 الحماية : معطّلة
   👁️ المراقبة : متوقفة
   ⚡ المستوى : بدون حماية

${SEP}

   🕊️ يمكن تغيير الكنيات الآن
   🔒 لإعادة التفعيل : ${p}lockname <الكنية>`);
}

// ═══════════════════ المنطق ═══════════════════
async function getActiveLock(threadsData, threadID) {
  const data = await threadsData.get(threadID);
  data.data = data.data || {};
  const lock = data.data.nickLock;
  return lock?.enabled ? { data, lock } : null;
}

async function checkShortCut(nickname, uid, usersData) {
  try {
    let userName = "";
    for (let i = 0; i < 3; i++) {
      userName = await usersData.getName(uid);
      if (userName && userName.trim() !== "") break;
      await sleep(1000);
    }

    if (/\{userName\}/gi.test(nickname)) {
      nickname = nickname.replace(/\{userName\}/gi, userName || "Member");
    }
    if (/\{userID\}/gi.test(nickname)) {
      nickname = nickname.replace(/\{userID\}/gi, uid);
    }
  } catch (e) {}
  return nickname;
}

module.exports = {
  config: {
    name: "lockname",
    version: "7.5",
    author: "TOJI",
    countDown: 0,
    role: 2,
    description: {
      en: "Lock nicknames and auto-restore with strict 15s delay."
    },
    category: "box chat",
    guide: {
      en: {
        body:
          "{pn} <nickname>: قفل الكنية وحفظها للكل\n" +
          "{pn} unlock: إيقاف الحماية"
      }
    }
  },

  onStart: async function ({ args, message, event, api, usersData, threadsData, prefix }) {
    const p = prefix || "/";
    const threadID = event.threadID;
    const botID = api.getCurrentUserID();

    const data = await threadsData.get(threadID);
    data.data = data.data || {};

    // 🔓 إيقاف الحماية
    if (args[0]?.toLowerCase() === "unlock") {
      applyRuns.delete(threadID);
      data.data.nickLock = null;
      await threadsData.set(threadID, { data: data.data });

      return message.reply(disabledText(p));
    }

    const template = args.join(" ");
    if (!template) return message.reply(helpText(p));

    let info;
    try {
      info = await api.getThreadInfo(threadID);
    } catch (e) {
      return message.reply("❌ تعذر جلب معلومات المجموعة، حاول مرة أخرى.");
    }

    if (!info) return message.reply("❌ لم يتم العثور على بيانات المجموعة.");

    const members = [...new Set([...(info.participantIDs || []), botID])];
    const nickMap = {};

    const token = Symbol("lockRun");
    applyRuns.set(threadID, token);

    // 🛡️ تفعيل الحماية فوراً
    data.data.nickLock = {
      enabled: true,
      template,
      users: nickMap
    };
    await threadsData.set(threadID, { data: data.data });

    await message.reply(enabledText(members.length, p));

    // تطبيق الأسماء على الأعضاء
    for (const uid of members) {
      if (applyRuns.get(threadID) !== token) return;

      try {
        const finalName = await checkShortCut(template, uid, usersData);
        await api.changeNickname(finalName, threadID, uid);
        nickMap[uid] = finalName;

        const active = await getActiveLock(threadsData, threadID);
        if (active && applyRuns.get(threadID) === token) {
          active.lock.users = active.lock.users || {};
          active.lock.users[uid] = finalName;
          await threadsData.set(threadID, { data: active.data.data });
        }
      } catch (e) {}

      await sleep(DELAY);
    }

    if (applyRuns.get(threadID) !== token) return;
    applyRuns.delete(threadID);

    return message.reply(completedText(Object.keys(nickMap).length, members.length));
  },

  onEvent: async function ({ event, api, threadsData, usersData }) {
    const threadID = event.threadID;
    if (!threadID) return;

    if (
      event.logMessageType !== "log:user-nickname" &&
      event.logMessageType !== "log:subscribe"
    ) return;

    try {
      if (!(await getActiveLock(threadsData, threadID))) return;

      const botID = api.getCurrentUserID();

      // 1. مراقبة تغييرات الكنيات
      if (event.logMessageType === "log:user-nickname") {
        const logData = event.logMessageData || {};
        const uid = logData.participant_id;
        const authorID = event.author;

        if (!uid || authorID === botID) return;

        const key = `nick_${threadID}_${uid}`;
        if (processing.has(key)) return;
        processing.add(key);

        runSequential(threadID, async () => {
          try {
            if (!(await getActiveLock(threadsData, threadID))) return;
            await sleep(DELAY);

            const active = await getActiveLock(threadsData, threadID);
            if (!active) return;

            const expectedName =
              active.lock.users?.[uid] ||
              (await checkShortCut(active.lock.template, uid, usersData));

            await api.changeNickname(expectedName, threadID, uid);
          } catch (e) {
          } finally {
            processing.delete(key);
          }
        });
      }

      // 2. الأعضاء الجدد والعائدون
      if (
        event.logMessageType === "log:subscribe" &&
        event.logMessageData?.addedParticipants
      ) {
        for (const member of event.logMessageData.addedParticipants) {
          const uid = member.userFbId;
          if (!uid || uid === botID) continue;

          const key = `sub_${threadID}_${uid}`;
          if (processing.has(key)) continue;
          processing.add(key);

          runSequential(threadID, async () => {
            try {
              if (!(await getActiveLock(threadsData, threadID))) return;
              await sleep(DELAY);

              const active = await getActiveLock(threadsData, threadID);
              if (!active) return;

              const { data, lock } = active;
              const isReturning = !!lock.users?.[uid];

              const targetName =
                lock.users?.[uid] ||
                (await checkShortCut(lock.template, uid, usersData));

              lock.users = lock.users || {};
              lock.users[uid] = targetName;
              await threadsData.set(threadID, { data: data.data });

              if (isReturning) {
                await api.changeNickname("", threadID, uid);
                await sleep(SHORT_DELAY);
              }

              await api.changeNickname(targetName, threadID, uid);
            } catch (e) {
            } finally {
              processing.delete(key);
            }
          });
        }
      }
    } catch (e) {}
  }
};
