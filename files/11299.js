// code from goatstore
// api: https://store.agi.bd
"use strict";

// ═══════════════════ الإعدادات ═══════════════════
const TIME_UNIT = 1000; // 1000 = ثانية حقيقية
const INTERVALS = [60, 80, 100]; // الفواصل بالثواني، تتكرر بالترتيب (كما في النسخة الأصلية)
const JITTER = 3; // انحراف عشوائي صغير ± ثوانٍ
const SEND_FIRST_NOW = false; // false = أول رسالة بعد الفاصل الأول (كالأصل)
const TYPING_ENABLED = false; // مؤشر الكتابة معطّل: طلب فيسبوك typ.php يرجع 404 مع مكتبة fb-chat-api
const TYPING_MIN = 2500; // مدة "جاري الكتابة" بالمللي ثانية (عشوائية بين الحدّين)
const TYPING_MAX = 4000;
const MAX_COUNT = 0; // أقصى عدد رسائل لمهمة واحدة (0 = بلا سقف، مثل .fox 1000 ...)
const MAX_TEXT = 1500; // أقصى طول لنص الرسالة الواحدة
const MAX_VARIANTS = 10; // أقصى عدد رسائل متناوبة
const VARIANT_SEPARATOR = "||"; // فاصل الرسائل المتناوبة
// ─── الوضع التفاعلي (يرسل حسب كلام الناس) ───
const BURST_SIZE = 3; // عدد الرسائل في كل دفعة ثم يهدأ البوت (ثابت مهما كثر كلام الناس)
const REACT_FIRST_MIN = 10; // تأخير أول رسالة في الدفعة بالثواني (عشوائي بين الحدّين)
const REACT_FIRST_MAX = 20;
const REACT_WORDS = ["react", "تفاعل", "ذكي"]; // تشغيل الوضع التفاعلي صراحةً
const LOOP_WORDS = ["loop", "دائم"]; // إرسال متواصل بالتوقيت بغض النظر عن كلام الناس
const REACTIVE_WHEN_NO_COUNT = true; // true = الأمر بدون عدد يعمل تفاعلياً
// ─── الحماية ضد الحظر ───
const MAX_ACTIVE_TASKS = 5; // أقصى عدد مجموعات تعمل معاً
const DAILY_LIMIT = 0; // أقصى رسائل في اليوم لكل الحساب (0 = بلا حد)
const MAX_ERRORS = 3; // أخطاء متتالية قبل إيقاف المهمة
const COOLDOWN_SEC = 30 * 60; // فترة التهدئة عند اشتباه فيسبوك بسبام
const SPAM_REGEX = /spam|block|restrict|checkpoint|temporar|limit|suspend/i;

// ═══════════════════ الحالة العامة (تصمد أمام إعادة تحميل الأمر) ═══════════════════
function getState() {
  if (!global.foxState)
    global.foxState = { tasks: {}, cooldownUntil: 0, daily: { day: "", count: 0 } };
  return global.foxState;
}

// ═══════════════════ دوال مساعدة ═══════════════════
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

function fmtDuration(ms) {
  const total = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h) return `${h}س ${m}د ${s}ث`;
  if (m) return `${m}د ${s}ث`;
  return `${s}ث`;
}

function preview(text, max = 60) {
  const t = text.replace(/\s+/g, " ");
  return t.length > max ? t.slice(0, max) + "…" : t;
}

function errorText(err) {
  let raw = "";
  try { raw = JSON.stringify(err) || ""; } catch (e) {}
  return `${err && err.message ? err.message : ""} ${raw} ${String(err)}`;
}

// ═══════════════════ التصميم (نفس ستايل TOJI SYSTEM) ═══════════════════
// ملاحظة: حذفت أركان الإطار ╭╮╰╯ لأنها تظهر مكسورة في ماسنجر لايت
const BAR = "━━━━━━━━━━━━━━━━━━━━";
const SEP = "   ════════ ◈ ════════";

function frame(icon, sub, body) {
  return (
`          ♛ 𝐓𝐎𝐉𝐈 𝐒𝐘𝐒𝐓𝐄𝐌 ♛
${BAR}
   ${icon} 𝐅𝐎𝐗 𝐒𝐘𝐒𝐓𝐄𝐌 ${icon}
       ✦ ${sub} ✦
${BAR}

${body}

       ♛ 𝐏𝐎𝐖𝐄𝐑𝐄𝐃 𝐁𝐘 𝐓𝐎𝐉𝐈 ♛`
  );
}

function checkDaily(state) {
  const day = new Date().toDateString();
  if (state.daily.day !== day) state.daily = { day, count: 0 };
}

function dailyLimitReached(state) {
  checkDaily(state);
  return DAILY_LIMIT > 0 && state.daily.count >= DAILY_LIMIT;
}

function dailyLabel(state) {
  return `${state.daily.count}/${DAILY_LIMIT > 0 ? DAILY_LIMIT : "∞"}`;
}

// المللي ثانية المتبقية حتى منتصف الليل (تصفير العداد اليومي)
function msUntilNextDay() {
  const now = new Date();
  const next = new Date(now);
  next.setHours(24, 0, 0, 0);
  return next - now;
}

function nextDelay(task) {
  const base = INTERVALS[task.step % INTERVALS.length];
  task.step++;
  return Math.max(1, base + rand(-JITTER, JITTER)) * TIME_UNIT;
}

function burstFirstDelay() {
  return rand(REACT_FIRST_MIN, REACT_FIRST_MAX) * TIME_UNIT;
}

function buildText(task) {
  const raw = task.messages[task.sent % task.messages.length];
  return raw.replace(/\{n\}/gi, String(task.sent + 1));
}

function limitLabel(task) {
  return task.limit ? `${task.limit} رسالة` : "♾️ غير محدود";
}

// رسالة الإيقاف / الانتهاء
function summaryText(task, sub, headline, prefix) {
  return frame("🦊", sub,
`       ${headline}

${SEP}

   🔴 الحالة : متوقف
   📨 المُرسل : ${task.sent} رسالة
   ⏳ مدة التشغيل : ${fmtDuration(Date.now() - task.startedAt)}

${SEP}

   ✨ للتشغيل من جديد : ${prefix}fox <الرسالة>`);
}

function stopTask(task) {
  const state = getState();
  task.stopped = true;
  if (task.timer) clearTimeout(task.timer);
  task.timer = null;
  if (state.tasks[task.threadID] === task) delete state.tasks[task.threadID];
}

function schedule(api, task, ms) {
  if (task.stopped || task.paused) return;
  if (task.timer) clearTimeout(task.timer);
  task.nextAt = Date.now() + ms;
  task.timer = setTimeout(() => tick(api, task), ms);
}

// إيقاف تلقائي مع إشعار (محاولة واحدة، بدون إعادة)
async function autoFinish(api, task, sub, headline) {
  stopTask(task);
  try {
    await api.sendMessage(summaryText(task, sub, headline, task.prefix), task.threadID);
  } catch (e) {}
}

// بلوغ الحد اليومي: لا نوقف المهمة، بل تنتظر التصفير وتستأنف تلقائياً
async function handleDailyLimit(api, task, state) {
  const day = state.daily.day;
  if (task.limitNoticeDay !== day) {
    task.limitNoticeDay = day; // إشعار واحد فقط في اليوم لكل مهمة
    try {
      await api.sendMessage(
        frame("🚧", "𝐃𝐀𝐈𝐋𝐘 𝐋𝐈𝐌𝐈𝐓",
`       🚧 بلغ الحساب الحد اليومي الآمن

${SEP}

   📊 الحد : ${DAILY_LIMIT} رسالة
   ⏳ سيستأنف fox تلقائياً بعد منتصف الليل${task.reactive ? "\n   👂 ويعود عند كلام الناس" : ""}`),
        task.threadID
      );
    } catch (e) {}
  }
  if (task.stopped) return;

  if (task.reactive) {
    // الوضع التفاعلي: يهدأ ولا يعود إلا عند كلام جديد بعد التصفير
    task.idle = true;
    task.burstSent = 0;
    task.activityPending = false;
    task.nextAt = 0;
  }
  else {
    schedule(api, task, msUntilNextDay() + TIME_UNIT);
  }
}

// مؤشر الكتابة: إن كان api.sendMessage معدّلاً في utils.js (يُظهر المؤشر بنفسه) فلا نكرره هنا
async function startTyping(api, task) {
  if (!TYPING_ENABLED || api.__typingPatched) return null;
  let stop = null;
  try {
    if (typeof api.sendTypingIndicator === "function") {
      const res = api.sendTypingIndicator(
        task.threadID,
        () => { },
        typeof task.isGroup === "boolean" ? task.isGroup : undefined
      );
      if (typeof res === "function") stop = res;
    }
  } catch (e) {}
  await sleep(rand(TYPING_MIN, TYPING_MAX) * TIME_UNIT / 1000);
  return stop || (() => { });
}

// ═══════════════════ دورة الإرسال ═══════════════════
async function tick(api, task) {
  task.timer = null;
  if (task.stopped || task.paused || task.busy) return;
  task.busy = true;

  const state = getState();
  let stopTyping = null;
  try {
    // فترة تهدئة عامة (اشتباه سبام): ننتظر دون أي إرسال
    if (state.cooldownUntil > Date.now()) {
      schedule(api, task, state.cooldownUntil - Date.now() + TIME_UNIT);
      return;
    }

    // الحد اليومي: انتظار التصفير بدل الإيقاف
    if (dailyLimitReached(state)) {
      await handleDailyLimit(api, task, state);
      return;
    }

    // "جاري الكتابة" ثم الإرسال (مع فحص الإيقاف بعد الانتظار)
    stopTyping = await startTyping(api, task);
    if (task.stopped || task.paused) return;

    await api.sendMessage(buildText(task), task.threadID);
    if (task.stopped) return;

    task.sent++;
    task.errors = 0;
    state.daily.count++;

    if (task.limit && task.sent >= task.limit) {
      await autoFinish(api, task, "𝐅𝐈𝐍𝐈𝐒𝐇𝐄𝐃", "🏁 اكتمل إرسال العدد المطلوب بنجاح");
      return;
    }

    // الوضع التفاعلي: بعد كل دفعة (3 رسائل) يهدأ البوت دائماً،
    // وكل كلام الناس أثناء الدفعة يُتجاهل. دفعة جديدة لا تبدأ إلا بكلام جديد بعد الهدوء.
    if (task.reactive) {
      task.burstSent++;
      if (task.burstSent >= BURST_SIZE) {
        task.burstSent = 0;
        task.idle = true;
        task.activityPending = false;
        task.nextAt = 0;
        return;
      }
    }
    schedule(api, task, nextDelay(task));
  }
  catch (err) {
    if (task.stopped) return;
    task.errors++;
    const raw = errorText(err);
    console.error("[FOX] فشل إرسال الرسالة:", raw.slice(0, 200));

    if (SPAM_REGEX.test(raw)) {
      // اشتباه حظر مؤقت: تهدئة لكل المهام
      state.cooldownUntil = Date.now() + COOLDOWN_SEC * TIME_UNIT;
      if (task.errors >= MAX_ERRORS)
        await autoFinish(api, task, "𝐒𝐓𝐎𝐏𝐏𝐄𝐃", "⚠️ فيسبوك يرفض الإرسال بشكل متكرر، تُرك الحساب يرتاح");
      else
        schedule(api, task, COOLDOWN_SEC * TIME_UNIT + TIME_UNIT);
    }
    else if (task.errors >= MAX_ERRORS) {
      await autoFinish(api, task, "𝐒𝐓𝐎𝐏𝐏𝐄𝐃", "⚠️ توقف fox بسبب أخطاء متكررة في الإرسال");
    }
    else {
      // تراجع تصاعدي: ضعف، ثم أربعة أضعاف...
      schedule(api, task, nextDelay(task) * Math.pow(2, task.errors));
    }
  }
  finally {
    if (stopTyping) { try { stopTyping(() => { }); } catch (e) {} }
    task.busy = false;
  }
}

// ═══════════════════ نصوص الواجهة ═══════════════════
function helpText(p) {
  return (
    `🦊 ━━━ fox ━━━ 🦊\n\n` +
    `📤 إرسال رسائل تلقائية بتوقيت متغير (${INTERVALS.join(" ← ")} ثانية)\n\n` +
    `▫️ ${p}fox <الرسالة>  ← بلا حدود: ${BURST_SIZE} رسائل فقط ثم يهدأ، ويعود عند أول كلام جديد\n` +
    `▫️ ${p}fox 1000 <الرسالة>  أو  ${p}fox <الرسالة> 1000  ← يرسل العدد المحدد بالتوقيت المتغير\n` +
    `▫️ ${p}fox loop <الرسالة>  ← إرسال متواصل بلا حدود بغض النظر عن كلام الناس\n` +
    `▫️ ${p}fox react 1000 <الرسالة>  ← تفاعلي بعدد محدد\n` +
    `▫️ ${p}fox رسالة1 ${VARIANT_SEPARATOR} رسالة2  ← رسائل بالتناوب\n` +
    `▫️ بالرد على رسالة: ${p}fox  ← يستخدم نص الرسالة\n` +
    `▫️ داخل النص: {n} يُستبدل برقم الرسالة\n\n` +
    `⏸️ ${p}fox pause  |  ▶️ ${p}fox resume\n` +
    `📊 ${p}fox status  |  🛑 ${p}fox stop\n` +
    `🧯 ${p}fox stopall  ← إيقاف كل المجموعات`
  );
}

// ═══════════════════ مراقبة كلام الناس (الوضع التفاعلي) ═══════════════════
// تستدعيها handlerAction.js عند وصول أي رسالة (قبل فلتر غير الأدمن)
global.foxOnActivity = function (event) {
  try {
    const task = getState().tasks[event.threadID];
    if (!task || !task.reactive || task.stopped) return;

    const sender = event.senderID || event.userID;
    if (!sender || sender === task.botID) return; // تجاهل رسائل حساب البوت نفسه فقط (يمنع الحلقة)
    // أي كلام من أي شخص (عضو أو أدمن، نص أو أمر أو صورة أو ملصق) يُحتسب نشاطاً

    if (dailyLimitReached(getState())) return; // الحد اليومي مستنفد: ننتظر التصفير

    // أثناء الإيقاف المؤقت: نتذكر فقط أن أحداً تكلّم (لاستخدامها عند المتابعة)
    if (task.paused) {
      if (task.idle) task.activityPending = true;
      return;
    }

    // لا يبدأ شيء إلا إذا كان البوت هادئاً (انتهت دفعته). أي كلام أثناء الدفعة يُتجاهل تماماً.
    if (!task.idle) return;

    task.idle = false;
    task.burstSent = 0;
    task.activityPending = false;
    schedule(task.api, task, burstFirstDelay());
  } catch (e) {}
};

// ═══════════════════ الأمر ═══════════════════
module.exports = {
  config: {
    name: "fox",
    aliases: ["fx", "f"],
    version: "4.2",
    author: "TOJI",
    countDown: 5,
    role: 2,
    shortDescription: "إرسال رسائل بتوقيت متغير مع مؤشر الكتابة وحماية ضد الحظر",
    longDescription: "إرسال الرسائل كل 60 ثم 80 ثم 100 ثانية مع إظهار جاري الكتابة، مع تحديد العدد، رسائل متناوبة، إيقاف مؤقت، وحالة، ونظام حماية ضد الحظر",
    category: "fun",
    guide: "{pn} <الرسالة> | {pn} <العدد> <الرسالة> | {pn} loop <الرسالة> | {pn} stop | {pn} status | {pn} pause | {pn} resume"
  },

  onStart: async ({ api, event, args, message, prefix }) => {
    const p = prefix || "/";
    const threadID = event.threadID;
    const state = getState();
    const action = (args[0] || "").toLowerCase();
    const forceReactive = REACT_WORDS.includes(action);
    const forceLoop = LOOP_WORDS.includes(action);
    const startArgs = (forceReactive || forceLoop) ? args.slice(1) : args;
    const task = state.tasks[threadID];

    // ─── إيقاف ───
    if (["stop", "إيقاف", "ايقاف"].includes(action)) {
      if (!task)
        return message.reply("😴 لا توجد مهمة fox نشطة في هذه المجموعة.");
      stopTask(task);
      return message.reply(summaryText(task, "𝐃𝐈𝐒𝐀𝐁𝐋𝐄𝐃", "🔓 تم إيقاف fox بنجاح", p));
    }

    // ─── إيقاف الكل ───
    if (["stopall", "إيقاف_الكل"].includes(action)) {
      const all = Object.values(state.tasks);
      all.forEach(stopTask);
      return message.reply(frame("🧯", "𝐒𝐓𝐎𝐏 𝐀𝐋𝐋",
`       🧯 تم إيقاف جميع المهام

${SEP}

   🔴 الحالة : متوقف
   📦 عدد المهام الموقوفة : ${all.length}`));
    }

    // ─── إيقاف مؤقت ───
    if (["pause", "ايقاف_مؤقت", "إيقاف_مؤقت"].includes(action)) {
      if (!task) return message.reply("😴 لا توجد مهمة fox نشطة في هذه المجموعة.");
      if (task.paused) return message.reply("⏸️ المهمة متوقفة مؤقتاً أصلاً.");
      task.paused = true;
      if (task.timer) clearTimeout(task.timer);
      task.timer = null;
      return message.reply(frame("⏸️", "𝐏𝐀𝐔𝐒𝐄𝐃",
`       ⏸️ تم الإيقاف المؤقت

${SEP}

   🟡 الحالة : متوقف مؤقتاً
   📨 المُرسل : ${task.sent} رسالة

${SEP}

   ▶️ للمتابعة : ${p}fox resume`));
    }

    // ─── متابعة ───
    if (["resume", "continue", "متابعة"].includes(action)) {
      if (!task) return message.reply("😴 لا توجد مهمة fox نشطة في هذه المجموعة.");
      if (!task.paused) return message.reply("▶️ المهمة تعمل أصلاً.");
      task.paused = false;

      const resumed = (extra) => frame("▶️", "𝐑𝐄𝐒𝐔𝐌𝐄𝐃",
`       ▶️ تمت المتابعة بنجاح

${SEP}

   🟢 الحالة : نشط
${extra}`);

      if (task.reactive && task.idle) {
        if (!task.activityPending)
          return message.reply(resumed("   😴 البوت ينتظر كلاماً جديداً في المجموعة ليبدأ الإرسال"));
        task.idle = false;
        task.activityPending = false;
        task.burstSent = 0;
        const w = burstFirstDelay();
        schedule(api, task, w);
        return message.reply(resumed(`   ⏭️ الرسالة التالية بعد : ${fmtDuration(w)}`));
      }
      const wait = nextDelay(task);
      schedule(api, task, wait);
      return message.reply(resumed(`   ⏭️ الرسالة التالية بعد : ${fmtDuration(wait)}`));
    }

    // ─── الحالة ───
    if (["status", "حالة", "الحالة"].includes(action)) {
      checkDaily(state);
      if (!task)
        return message.reply(frame("📊", "𝐒𝐓𝐀𝐓𝐔𝐒",
`       😴 لا توجد مهمة نشطة في هذه المجموعة

${SEP}

   📅 استهلاك اليوم : ${dailyLabel(state)}`));
      const coolLeft = state.cooldownUntil - Date.now();
      const stateLine = task.paused
        ? "⏸️ متوقفة مؤقتاً"
        : dailyLimitReached(state)
          ? "🚧 بانتظار تصفير الحد اليومي"
          : task.reactive && task.idle
            ? "😴 هادئ: ينتظر كلام الناس"
            : "🟢 قيد التشغيل";
      return message.reply(frame("📊", "𝐒𝐓𝐀𝐓𝐔𝐒",
`       ${stateLine}

${SEP}

` +
        (task.reactive ? `   🎯 الوضع : تفاعلي (دفعة ${task.burstSent}/${BURST_SIZE})\n` : `   🎯 الوضع : بالتوقيت\n`) +
        `   📨 المُرسل : ${task.sent} / ${task.limit || "♾️"}\n` +
        (task.paused || (task.reactive && task.idle) ? "" : `   ⏭️ التالية بعد : ${fmtDuration(task.nextAt - Date.now())}\n`) +
        `   ⏳ مدة التشغيل : ${fmtDuration(Date.now() - task.startedAt)}\n` +
        `   📅 استهلاك اليوم : ${dailyLabel(state)}\n` +
        `   🛡️ الحماية : ${coolLeft > 0 ? `🧊 تهدئة (${fmtDuration(coolLeft)})` : "✅ سليمة"}`));
    }

    // ─── بلا معطيات: المساعدة (إلا إذا كان رداً على رسالة) ───
    const hasReplyText = event.messageReply && typeof event.messageReply.body === "string" && event.messageReply.body.trim();
    if (startArgs.length === 0 && !hasReplyText)
      return message.reply(helpText(p));

    // ─── تحليل العدد: في أول الجملة أو آخرها ───
    let limit = null;
    const msgArgs = [...startArgs];
    if (msgArgs.length && /^\d+$/.test(msgArgs[0])) {
      limit = Number(msgArgs.shift());
    }
    else if (msgArgs.length && /^\d+$/.test(msgArgs[msgArgs.length - 1])) {
      limit = Number(msgArgs.pop());
    }

    if (limit !== null && (!Number.isSafeInteger(limit) || limit < 1))
      return message.reply("⚠️ يجب أن يكون العدد أكبر من الصفر.");
    if (limit !== null && MAX_COUNT > 0 && limit > MAX_COUNT)
      return message.reply(`⚠️ العدد الأقصى للمهمة الواحدة هو ${MAX_COUNT}.`);

    // الوضع: بدون عدد = تفاعلي، مع عدد = إرسال بالتوقيت حتى يكتمل العدد
    const reactive = forceReactive || (!forceLoop && limit === null && REACTIVE_WHEN_NO_COUNT);

    let raw = msgArgs.join(" ").trim();
    if (!raw && hasReplyText) raw = event.messageReply.body.trim();
    if (!raw) return message.reply("⚠️ يرجى كتابة النص المراد إرساله.");

    const messages = raw.split(VARIANT_SEPARATOR).map(s => s.trim()).filter(Boolean).slice(0, MAX_VARIANTS);
    for (const m of messages) {
      if (m.length > MAX_TEXT)
        return message.reply(`❌ الرسالة طويلة جداً (الحد ${MAX_TEXT} حرف).`);
      // رسائل البوت نفسه تُعالَج كأوامر: رسالة تبدأ برمز الأوامر قد تسبب حلقة
      if (m.startsWith(p))
        return message.reply(`❌ لا يمكن أن تبدأ الرسالة بالرمز «${p}» لأنها ستُنفَّذ كأمر.`);
    }

    // الحدود الآمنة
    const otherTasks = Object.values(state.tasks).filter(t => t.threadID !== threadID).length;
    if (otherTasks >= MAX_ACTIVE_TASKS)
      return message.reply(`🚦 بلغ البوت الحد الآمن (${MAX_ACTIVE_TASKS} مجموعات تعمل معاً). أوقف مهمة أولاً.`);

    // استبدال أي مهمة قديمة في نفس المحادثة (كالنسخة الأصلية)
    const replaced = !!task;
    if (task) stopTask(task);

    const newTask = {
      threadID, messages, limit, prefix: p,
      isGroup: event.isGroup, api, reactive,
      botID: api.getCurrentUserID(),
      burstSent: 0, idle: false, activityPending: false,
      sent: 0, step: 0, errors: 0,
      startedAt: Date.now(), nextAt: 0,
      timer: null, stopped: false, paused: false, busy: false
    };
    state.tasks[threadID] = newTask;

    const first = reactive ? burstFirstDelay() : (SEND_FIRST_NOW ? TIME_UNIT : nextDelay(newTask));
    schedule(api, newTask, first);

    const coolLeft = state.cooldownUntil - Date.now();
    return message.reply(frame("🦊", "𝐀𝐂𝐓𝐈𝐕𝐀𝐓𝐄𝐃",
`       🛡️ تم تشغيل fox بنجاح

${SEP}

   🟢 الحالة : نشط
   🎯 الوضع : ${reactive ? "تفاعلي" : "بالتوقيت"}
` +
      (replaced ? `   🔄 تم استبدال المهمة السابقة\n` : "") +
      (messages.length > 1
        ? `   📚 الرسائل : ${messages.length} بالتناوب\n`
        : `   💬 الرسالة : «${preview(messages[0])}»\n`) +
      `   🔢 العدد : ${limitLabel(newTask)}\n` +
      `   ⏱️ التوقيت : ${INTERVALS.join(" ← ")} ثانية\n` +
      (reactive
        ? `   📦 الدفعة : ${BURST_SIZE} رسائل ثم يهدأ\n` +
          `   👂 يعود عند أول كلام جديد في المجموعة\n`
        : "") +
      `   🛡️ الحماية : حد يومي + تهدئة تلقائية\n` +
      (dailyLimitReached(state) ? `   🚧 الحد اليومي مستنفد، تبدأ الرسائل بعد التصفير\n` : "") +
      (coolLeft > 0 ? `   🧊 فترة تهدئة، تبدأ الرسائل بعد ${fmtDuration(coolLeft)}\n` : "") +
      `   ⏭️ أول رسالة بعد : ${fmtDuration(first)}

${SEP}

   🛑 للإيقاف : ${p}fox stop
   📊 للحالة : ${p}fox status`));
  }
};
