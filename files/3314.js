// code from goatstore
// api: https://store.agi.bd
"use strict";

// ═══════════════════ الإعدادات ═══════════════════
const DELAY = 15_000;            // 15 ثانية قبل إرجاع أي كنية
const SCAN_INTERVAL = 15_000;    // فحص دوري لكل مجموعة مقفولة
const SCAN_JITTER = 800;         // انحراف عشوائي صغير لتجنب النمط الثابت
const TICK = 1_000;              // نبضة المجدول الداخلي
const THREAD_GAP = 1_500;        // فاصل بين فحص مجموعة وأخرى
const REJOIN_DELAY = 15_000;     // انتظار بعد عودة عضو قبل إرجاع كنيته
const GAP = 15_000;              // فاصل بين كل عملية إرجاع وأخرى
const RESTORE_GRACE = 45_000;    // بعد الإرجاع يتجاهل الفحص أي اختلاف لهذه المدة
const CALL_TIMEOUT = 30_000;     // أقصى انتظار لطلب واحد
const MAX_FAILS = 3;             // إخفاقات متتالية قبل التهدئة
const FAIL_PAUSE = 5 * 60_000;   // تهدئة بعد الإخفاقات المتتالية
const SPAM_PAUSE = 30 * 60_000;  // تهدئة عند اشتباه فيسبوك بسبام/حظر
const SPAM_REGEX = /spam|block|restrict|checkpoint|temporar|limit|suspend/i;
const FLAP_MAX = 0;              // 0 = بلا حد
const FLAP_WINDOW = 10 * 60_000;
const SYNC_INTERVAL = 2 * 60_000; // إعادة تحميل المجموعات المقفولة من القاعدة
const HEARTBEAT_MAX = 120_000;   // إن مرّت هذه المدة بلا نبضة يُعاد تشغيل الفاحص
const FAIL_COOLDOWN = 5 * 60_000; // بعد فشل إرجاع عضو لا نعيد محاولته قبل هذه المدة

// ═══════════════════ الحالة (في الذاكرة فقط) ═══════════════════
const pending = new Map();       // key -> { due, force }
const chains = new Map();        // طابور تسلسلي لكل مجموعة
const lastSeen = new Map();      // آخر كنية شوهدت لكل عضو
const breakers = new Map();      // threadID -> { fails, pausedUntil }
const flapLog = new Map();
const diffSince = new Map();     // key -> أول وقت رُصد فيه اختلاف
const restoredAt = new Map();    // key -> وقت آخر إرجاع ناجح
const failedAt = new Map();      // key -> وقت آخر فشل إرجاع
const scanInfo = new Map();      // threadID -> { fails, skipUntil, lastScan, nextAt }
const memberSets = new Map();    // threadID -> Set(أعضاء المجموعة)
const activeThreads = new Set(); // المجموعات المقفولة
const assignRuns = new Map();
let scannerGen = 0;              // رقم جيل الفاحص الحالي لهذه النسخة
let lastBeat = 0;                // آخر نبضة للفاحص

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

function runSequential(threadID, task) {
  const prev = chains.get(threadID) || Promise.resolve();
  const next = prev.then(task).catch(() => {});
  chains.set(threadID, next);
  next.then(() => { if (chains.get(threadID) === next) chains.delete(threadID); });
  return next;
}

function getBreaker(threadID) {
  let b = breakers.get(threadID);
  if (!b) { b = { fails: 0, pausedUntil: 0 }; breakers.set(threadID, b); }
  return b;
}

function getScan(threadID) {
  let s = scanInfo.get(threadID);
  if (!s) { s = { fails: 0, skipUntil: 0, lastScan: 0, nextAt: 0 }; scanInfo.set(threadID, s); }
  return s;
}

// طلب فحص فوري (مثلاً عند دخول أعضاء)
function requestScan(threadID, inMs = 3000) {
  const s = getScan(threadID);
  s.skipUntil = 0;
  s.nextAt = Math.min(s.nextAt || Infinity, Date.now() + inMs);
}

function errorText(err) {
  let raw = "";
  try { raw = JSON.stringify(err) || ""; } catch (e) {}
  return `${err && err.message ? err.message : ""} ${raw} ${String(err)}`;
}

function withTimeout(promise, ms, label) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(label || "timeout")), ms);
    Promise.resolve(promise).then(
      v => { clearTimeout(timer); resolve(v); },
      e => { clearTimeout(timer); reject(e); }
    );
  });
}

function changeNick(api, nickname, threadID, uid) {
  return new Promise((resolve, reject) => {
    let done = false;
    const timer = setTimeout(() => {
      if (!done) { done = true; reject(new Error("changeNickname timeout")); }
    }, CALL_TIMEOUT);

    const finish = err => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      err ? reject(err) : resolve();
    };

    try {
      const r = api.changeNickname(nickname, threadID, uid, finish);
      if (r && typeof r.then === "function") r.then(() => finish(null), finish);
    } catch (e) {
      finish(e);
    }
  });
}

// فحص حي لعضو: هل هو في المجموعة وما كنيته؟
// يرجع: { present, nick } أو null إن تعذر التحقق
async function inspectMember(api, threadID, uid, tries, gapMs) {
  let last = null;
  for (let i = 0; i < tries; i++) {
    try {
      const fresh = await withTimeout(api.getThreadInfo(threadID), CALL_TIMEOUT, "getThreadInfo timeout");
      const ids = Array.isArray(fresh?.participantIDs) ? fresh.participantIDs.map(String) : [];
      if (ids.length) {
        last = { present: ids.includes(uid), nick: (fresh.nicknames || {})[uid] || "" };
        if (last.present) return last;
      }
    } catch (e) { /* نتجاهل */ }
    if (i < tries - 1) await sleep(gapMs);
  }
  return last;
}

// تركيب الكنية من القالب: {userName} اسم العضو، {userID} معرّفه
async function renderNick(template, uid, usersData) {
  if (!/\{(userName|userID)\}/i.test(template)) return template;
  let name = "";
  if (/\{userName\}/i.test(template) && usersData && typeof usersData.getName === "function") {
    for (let i = 0; i < 3 && !name; i++) {
      try {
        name = String((await withTimeout(usersData.getName(uid), 10_000, "getName timeout")) || "").trim();
      } catch (e) { name = ""; }
      if (!name && i < 2) await sleep(1000);
    }
  }
  return template
    .replace(/\{userName\}/gi, name || "Member")
    .replace(/\{userID\}/gi, String(uid));
}

function flapAllowed(key) {
  if (FLAP_MAX <= 0) return true;
  const now = Date.now();
  const list = (flapLog.get(key) || []).filter(t => now - t < FLAP_WINDOW);
  flapLog.set(key, list);
  return list.length < FLAP_MAX;
}

function logFlap(key) {
  if (FLAP_MAX <= 0) return;
  const list = flapLog.get(key) || [];
  list.push(Date.now());
  flapLog.set(key, list);
}

function clearMemberState(threadID, uid) {
  const key = `${threadID}_${uid}`;
  lastSeen.delete(key);
  diffSince.delete(key);
  restoredAt.delete(key);
  failedAt.delete(key);
  flapLog.delete(key);
}

function clearThreadMemory(threadID) {
  const prefix = `${threadID}_`;
  for (const m of [lastSeen, flapLog, diffSince, restoredAt, failedAt])
    for (const k of [...m.keys()]) if (k.startsWith(prefix)) m.delete(k);
  breakers.delete(threadID);
  scanInfo.delete(threadID);
  memberSets.delete(threadID);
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

function scannerAlive() {
  return !!scannerGen && global.__locknnGen === scannerGen && Date.now() - lastBeat < HEARTBEAT_MAX;
}

// ═══════════════════ التصميم (نفس ستايل TOJI SYSTEM) ═══════════════════
const BAR = "━━━━━━━━━━━━━━━━━━━━";
const SEP = "   ════════ ◈ ════════";

function frame(icon, sub, body) {
  return (
`          ♛ 𝐓𝐎𝐉𝐈 𝐒𝐘𝐒𝐓𝐄𝐌 ♛
${BAR}
   ${icon} 𝐍𝐈𝐂𝐊 𝐋𝐎𝐂𝐊 ${icon}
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

   🔒 ${p}locknn on
      ↳ حفظ الكنيات الحالية وحمايتها

   🔥 ${p}locknn on <كنية>
      ↳ تعيين الكنية لكل الأعضاء + حمايتها
      ↳ وتُعطى تلقائياً لكل عضو جديد
      ↳ يدعم {userName} لاسم كل عضو

   🆕 ${p}locknn default <كنية>
      ↳ تغيير كنية الأعضاء الجدد (off للإلغاء)

   🔎 ${p}locknn scan
      ↳ فحص فوري وعرض النتيجة

   🔓 ${p}locknn off
      ↳ إيقاف الحماية

   📊 ${p}locknn status
      ↳ عرض حالة الحماية`);
}

function enabledText(total, withNick, hasDefault, p, assignCount = 0) {
  return frame("🔥", "𝐀𝐂𝐓𝐈𝐕𝐀𝐓𝐄𝐃",
`       🛡️ تم تفعيل حماية الكنيات بنجاح

${SEP}

   🟢 الحالة : نشط
   🔒 الحماية : مفعّلة (دائمة)
   👁️ المراقبة : نشطة
   🔎 الفحص التلقائي : يعمل الآن (كل 15 ثانية)
   👥 الأعضاء المحميون : ${total}
   🏷️ أصحاب الكنيات : ${withNick}
   🆕 الأعضاء الجدد : ${hasDefault ? "تُعيَّن لهم الكنية تلقائياً ✅" : "تُحفظ كنيتهم الحالية"}
   ♻️ العائدون : تُرجَع لهم كنيتهم المحفوظة تلقائياً ✅
` + (assignCount ? `   ⏳ تعيين الكنيات : جارٍ لـ ${assignCount} عضو (15 ثانية بين كل عضو)\n` : "") + `   ⚡ المستوى : حماية تلقائية
   ⏱️ الإرجاع : بعد 15 ثانية من أي تغيير

${SEP}

   👑 كنيات مجموعتكم الآن تحت الحماية
   🔥 أي تغيير أو حذف سيُرجَع تلقائياً للأبد

   📊 للحالة : ${p}locknn status
   🔓 للإيقاف : ${p}locknn off`);
}

function assignDoneText(r, p) {
  return frame("✅", "𝐃𝐎𝐍𝐄",
`       🏷️ انتهى تعيين الكنيات

${SEP}

   👥 تم تعيينها : ${r.done}
   ⏭️ مطبّقة أصلاً : ${r.skipped}
` + (r.failed ? `   ⚠️ فشل : ${r.failed}\n` : "") +
    (r.aborted ? `   🧊 توقف التعيين مؤقتاً لحماية الحساب، أعد الأمر لاحقاً لإكمال الباقي\n` : "") +
`   🛡️ الحماية : مفعّلة (دائمة)

${SEP}

   📊 للحالة : ${p}locknn status`);
}

function defaultSetText(on) {
  return frame("🆕", on ? "𝐃𝐄𝐅𝐀𝐔𝐋𝐓 𝐒𝐄𝐓" : "𝐃𝐄𝐅𝐀𝐔𝐋𝐓 𝐎𝐅𝐅",
`       ${on ? "✅ تم حفظ كنية الأعضاء الجدد" : "🔓 تم إلغاء كنية الأعضاء الجدد"}

${SEP}

   ${on
     ? "👥 كل عضو يدخل المجموعة سيحصل عليها تلقائياً"
     : "👥 الأعضاء الجدد ستُحفظ كنيتهم الحالية"}`);
}

function disabledText(meta, p) {
  return frame("⚡", "𝐃𝐈𝐒𝐀𝐁𝐋𝐄𝐃",
`       🔓 تم إيقاف الحماية بنجاح

${SEP}

   🔴 الحالة : متوقف
   🔓 الحماية : معطّلة
   👁️ المراقبة : متوقفة
   🔎 الفحص الدوري : متوقف
` +
    (meta?.since ? `   ⏳ مدة الحماية : ${fmtDuration(Date.now() - meta.since)}\n` : "") +
`   ♻️ مرات الإرجاع : ${meta?.restored || 0}
   ⚡ المستوى : بدون حماية

${SEP}

   🕊️ يمكن تغيير الكنيات الآن
   🔒 لإعادة التفعيل : ${p}locknn on`);
}

function statusText(o, p) {
  return frame("📊", "𝐒𝐓𝐀𝐓𝐔𝐒",
`       🛡️ حالة حماية الكنيات

${SEP}

   🟢 الحالة : نشط
   🔒 الحماية : مفعّلة (دائمة)
   🔎 الفحص التلقائي : ${o.scannerOn ? "يعمل ✅" : "يُعاد تشغيله ⚠️"}
   👥 الأعضاء المحميون : ${o.total}
   🏷️ أصحاب الكنيات : ${o.withNick}
   🆕 كنية الأعضاء الجدد : ${o.hasDefault ? "محددة ✅" : "غير محددة"}
` +
    (o.meta?.since ? `   ⏳ منذ : ${fmtDuration(Date.now() - o.meta.since)}\n` : "") +
`   ♻️ مرات الإرجاع : ${o.meta?.restored || 0}
   🔎 آخر فحص : ${o.lastScan ? `منذ ${fmtDuration(Date.now() - o.lastScan)}` : "لم يتم بعد"}
   🔁 إرجاع قيد الانتظار : ${o.queued ? `نعم ⏳ (${o.queued})` : "لا ✅"}` + (o.assigning ? `\n   ⏳ تعيين الكنيات للجميع : جارٍ` : "") + `
   🛡️ حماية الـ API : ${o.pausedLeft > 0 ? `🧊 تهدئة (${fmtDuration(o.pausedLeft)})` : "✅ سليمة"}

${SEP}

   🔓 للإيقاف : ${p}locknn off`);
}

function scanText(r, p) {
  return frame("🔎", "𝐒𝐂𝐀𝐍",
`       🔎 نتيجة الفحص الفوري

${SEP}

   👥 الأعضاء المفحوصون : ${r.total}
   ⚠️ اختلافات مرصودة : ${r.mismatched}
   ♻️ عائدون مكتشفون : ${r.rejoined}
   🔁 إرجاعات مجدولة : ${r.queued}

${SEP}

   ⏱️ الإرجاع بعد 15 ثانية لكل عضو
   📊 للحالة : ${p}locknn status`);
}

// ═══════════════════ قاعدة البيانات ═══════════════════
async function isLocked(threadsData, threadID) {
  return !!(await threadsData.get(threadID, "settings.locknn"));
}

async function countRestore(threadsData, threadID) {
  try {
    const meta = (await threadsData.get(threadID, "data.locknnMeta")) || {};
    meta.restored = (meta.restored || 0) + 1;
    await threadsData.set(threadID, meta, "data.locknnMeta");
  } catch (e) {}
}

// قائمة الأعضاء تُحفظ في القاعدة: كي يُكتشف العائدون حتى لو أُعيد تشغيل البوت
async function loadMembers(threadsData, threadID) {
  try {
    const stored = await threadsData.get(threadID, "data.locknnMembers");
    if (Array.isArray(stored) && stored.length) return new Set(stored.map(String));
  } catch (e) {}
  return null;
}

async function saveMembers(threadsData, threadID, set) {
  try { await threadsData.set(threadID, [...set], "data.locknnMembers"); } catch (e) {}
}

function sameSet(a, b) {
  if (!a || !b || a.size !== b.size) return false;
  for (const x of a) if (!b.has(x)) return false;
  return true;
}

// ═══════════════════ جدولة الإرجاع (مشتركة بين الأحداث والفحص) ═══════════════════
// opts.force: للعائدين والجدد: لا نثق بتطابق الكنية في بيانات فيسبوك (قد تكون قديمة) ونطبّقها دائماً
// محاولة واحدة فقط لكل إرجاع (بلا إعادة محاولة)
function scheduleRestore(api, threadsData, threadID, uid, due, opts = {}) {
  uid = String(uid);
  const key = `${threadID}_${uid}`;
  const force = !!opts.force;

  // إرجاع منتظر لنفس العضو: لا نكرره، لكن نرقّيه (إجباري/أبكر) إن لزم
  const existing = pending.get(key);
  if (existing) {
    if (force) existing.force = true;
    if (due < existing.due) existing.due = due;
    return false;
  }

  if (!flapAllowed(key)) {
    console.warn("[locknn] flap limit reached for", key);
    return false;
  }

  const state = { due, force };
  pending.set(key, state);

  runSequential(threadID, async () => {
    try {
      while (state.due > Date.now()) await sleep(Math.min(state.due - Date.now(), 1000));

      const breaker = getBreaker(threadID);
      const pauseLeft = breaker.pausedUntil - Date.now();
      if (pauseLeft > 0) await sleep(pauseLeft);

      if (!(await isLocked(threadsData, threadID))) return;

      const latest = await threadsData.get(threadID, "data.lockedNicknames");
      if (!latest || !(uid in latest)) return;
      const expected = latest[uid] || "";

      if (!state.force && (lastSeen.get(key) ?? "") === expected) return;

      // تحقق واحد فقط من وجود العضو وكنيته
      const info = await inspectMember(api, threadID, uid, 1, 0);
      if (info) {
        if (!info.present) return; // ليس في المجموعة: لا نرسل شيئاً ولا نحسبه فشلاً
        lastSeen.set(key, info.nick);
        if (!state.force && info.nick === expected) { diffSince.delete(key); return; }
        if (!expected && !info.nick) return; // لا كنية محفوظة ولا كنية حالية
      } else {
        const set = memberSets.get(threadID);
        if (set && !set.has(uid)) return;
      }

      // محاولة واحدة فقط، بلا إعادة
      let ok = false;
      let spam = false;
      try {
        await changeNick(api, expected, threadID, uid);
        ok = true;
      } catch (e) {
        const raw = errorText(e);
        if (SPAM_REGEX.test(raw)) {
          spam = true;
          breaker.pausedUntil = Date.now() + SPAM_PAUSE;
          console.error("[locknn] spam suspicion, pausing thread", threadID);
        } else {
          console.error("[locknn] restore failed:", raw.slice(0, 200));
        }
      }

      if (ok) {
        console.log(`[locknn] restored ${uid} in ${threadID}${state.force ? " (rejoin/new)" : ""}`);
        breaker.fails = 0;
        lastSeen.set(key, expected);
        restoredAt.set(key, Date.now());
        failedAt.delete(key);
        diffSince.delete(key);
        logFlap(key);
        if (!info || info.nick !== expected) await countRestore(threadsData, threadID);
      } else {
        failedAt.set(key, Date.now()); // لا نعيد المحاولة قبل انتهاء FAIL_COOLDOWN
        diffSince.delete(key);
        if (!spam) {
          breaker.fails++;
          if (breaker.fails >= MAX_FAILS && breaker.pausedUntil < Date.now()) {
            breaker.pausedUntil = Date.now() + FAIL_PAUSE;
            breaker.fails = 0;
            console.error("[locknn] repeated failures, pausing thread", threadID);
          }
        }
      }

      pending.delete(key);
      await sleep(GAP);
    } catch (e) {
      console.error("[locknn] task error:", (e && e.message) || e);
    } finally {
      pending.delete(key);
    }
  });

  return true;
}

// ═══════════════════ الفحص الدوري ═══════════════════
// opts.manual: فحص يدوي (يتخطى انتظار التأكيد بفحصين ويتجاوز تهدئة الفحص)
async function scanThread(api, threadsData, usersData, threadID, opts = {}) {
  const manual = !!opts.manual;
  const res = { status: "ok", total: 0, mismatched: 0, queued: 0, rejoined: 0 };
  const st = getScan(threadID);
  if (manual) st.skipUntil = 0;
  const now = Date.now();
  if (st.skipUntil > now) return { ...res, status: "skipped" };

  if (!(await isLocked(threadsData, threadID))) {
    activeThreads.delete(threadID);
    return { ...res, status: "unlocked" };
  }

  const breaker = getBreaker(threadID);
  if (breaker.pausedUntil > now) return { ...res, status: "paused" };

  let info;
  try {
    info = await withTimeout(api.getThreadInfo(threadID), CALL_TIMEOUT, "getThreadInfo timeout");
  } catch (e) {
    st.fails++;
    const raw = errorText(e);
    console.error("[locknn] scan failed:", raw.slice(0, 200));
    if (SPAM_REGEX.test(raw)) {
      st.skipUntil = Date.now() + SPAM_PAUSE;
    } else if (st.fails >= MAX_FAILS) {
      st.skipUntil = Date.now() + FAIL_PAUSE;
      st.fails = 0;
    }
    return { ...res, status: "failed" };
  }

  const rawMembers = info?.participantIDs;
  if (!Array.isArray(rawMembers) || rawMembers.length === 0) return { ...res, status: "failed" };
  st.fails = 0;
  st.lastScan = Date.now();

  const memberList = rawMembers.map(String);
  res.total = memberList.length;
  const nowSet = new Set(memberList);

  // القائمة السابقة: من الذاكرة، وإلا من القاعدة (يغطي إعادة تشغيل البوت)
  let prevSet = memberSets.get(threadID);
  if (!prevSet) prevSet = await loadMembers(threadsData, threadID);
  memberSets.set(threadID, nowSet);
  if (!sameSet(prevSet, nowSet)) await saveMembers(threadsData, threadID, nowSet);

  // من غادر منذ الفحص السابق: ننظف حالته حتى لا تخدع بياناته القديمة الفحص عند عودته
  if (prevSet) {
    for (const uid of prevSet) if (!nowSet.has(uid)) clearMemberState(threadID, uid);
  }

  const nicks = info.nicknames || {};
  const saved = (await threadsData.get(threadID, "data.lockedNicknames")) || {};
  const def = (await threadsData.get(threadID, "data.locknnDefault")) || "";

  let changed = false;
  const newUids = [];
  const toSchedule = []; // { uid, force, delay }

  for (const uid of memberList) {
    const key = `${threadID}_${uid}`;
    const cur = nicks[uid] || "";
    lastSeen.set(key, cur);

    // عضو جديد كلياً (لم تُحفظ له كنية قط)
    let isNew = false;
    if (!(uid in saved)) {
      saved[uid] = def ? await renderNick(def, uid, usersData) : cur;
      changed = true;
      newUids.push(uid);
      isNew = !!def;
    }

    const expected = saved[uid] || "";

    // عائد: كان غائباً في الفحص السابق وله كنية محفوظة
    const rejoined = !!prevSet && !prevSet.has(uid) && !newUids.includes(uid);
    if (rejoined) {
      res.rejoined++;
      restoredAt.delete(key);
      failedAt.delete(key);
      diffSince.delete(key);
    }

    // العائد يُجدول له الإرجاع دائماً (حتى لو بدت كنيته مطابقة، فقد تكون بيانات فيسبوك قديمة)
    if (rejoined && expected) {
      toSchedule.push({ uid, force: true, delay: DELAY });
      continue;
    }

    if (cur === expected) {
      diffSince.delete(key);
      continue;
    }
    res.mismatched++;

    if (pending.has(key)) continue;

    // فشل إرجاعه قريباً: لا نعيد المحاولة حتى ينتهي الانتظار (يمنع التكرار والسبام)
    if (Date.now() - (failedAt.get(key) || 0) < FAIL_COOLDOWN) continue;

    if (Date.now() - (restoredAt.get(key) || 0) < RESTORE_GRACE) {
      diffSince.delete(key);
      continue;
    }

    if (isNew) {
      toSchedule.push({ uid, force: true, delay: DELAY });
      continue;
    }

    if (manual) {
      toSchedule.push({ uid, force: false, delay: DELAY });
      continue;
    }

    // اختلاف عن المحفوظ: لا نتحرك إلا إذا استمر عبر فحصين متتاليين (≈15 ثانية)
    const since = diffSince.get(key);
    if (!since) { diffSince.set(key, Date.now()); continue; }
    if (Date.now() - since < DELAY - 2000) continue;

    toSchedule.push({ uid, force: false, delay: 0 });
  }

  // نحفظ الجديد أولاً (قبل الجدولة) ونندمج مع أحدث نسخة حتى لا نمحو كتابات التعيين الجماعي
  if (changed) {
    const latest = (await threadsData.get(threadID, "data.lockedNicknames")) || {};
    for (const uid of newUids) if (!(uid in latest)) latest[uid] = saved[uid];
    await threadsData.set(threadID, latest, "data.lockedNicknames");
  }

  for (const t of toSchedule)
    scheduleRestore(api, threadsData, threadID, t.uid, Date.now() + t.delay, { force: t.force });

  res.queued = toSchedule.length;
  return res;
}

async function loadActiveThreads(threadsData) {
  try {
    const all = await threadsData.getAll();
    for (const t of all || []) {
      if (t?.threadID && t.settings?.locknn) activeThreads.add(String(t.threadID));
    }
  } catch (e) {
    console.error("[locknn] failed to load active threads:", (e && e.message) || e);
  }
}

function startScanner(api, threadsData, usersData) {
  const gen = (global.__locknnGen = (global.__locknnGen || 0) + 1);
  scannerGen = gen;
  lastBeat = Date.now();
  let lastSync = 0;

  (async () => {
    while (global.__locknnGen === gen) {
      try {
        await sleep(TICK);
        lastBeat = Date.now();

        // مزامنة دورية: تضمن أن كل مجموعة مقفولة في القاعدة تُفحص (بمهلة كي لا يتجمد شيء)
        if (Date.now() - lastSync > SYNC_INTERVAL) {
          lastSync = Date.now();
          await withTimeout(loadActiveThreads(threadsData), 20_000, "sync timeout").catch(() => {});
        }

        for (const threadID of [...activeThreads]) {
          if (global.__locknnGen !== gen) return;
          const st = getScan(threadID);
          if (st.nextAt > Date.now()) continue;
          st.nextAt = Date.now() + SCAN_INTERVAL + rand(-SCAN_JITTER, SCAN_JITTER);
          try {
            await scanThread(api, threadsData, usersData, threadID);
          } catch (e) {
            console.error("[locknn] scan error:", (e && e.message) || e);
          }
          lastBeat = Date.now();
          await sleep(THREAD_GAP);
        }
      } catch (e) {
        console.error("[locknn] scanner loop error:", (e && e.message) || e);
        await sleep(SCAN_INTERVAL);
      }
    }
  })().catch(e => console.error("[locknn] scanner stopped:", (e && e.message) || e));
}

// يضمن أن الفاحص يعمل (يُستدعى من التحميل والأوامر والأحداث): إن لم يكن حياً يُشغَّل من جديد
function ensureScanner(api, threadsData, usersData) {
  if (!scannerAlive()) startScanner(api, threadsData, usersData);
}

// ═══════════════════ تعيين الكنية لكل الأعضاء ═══════════════════
async function assignAll(api, threadsData, usersData, threadID, template, members, currentNicks, token) {
  const r = { done: 0, skipped: 0, failed: 0, aborted: false, cancelled: false };

  for (const uid of members) {
    if (assignRuns.get(threadID) !== token || !(await isLocked(threadsData, threadID))) {
      r.cancelled = true;
      return r;
    }

    const breaker = getBreaker(threadID);
    if (breaker.pausedUntil > Date.now()) { r.aborted = true; return r; }

    const key = `${threadID}_${uid}`;
    try {
      const name = await renderNick(template, uid, usersData);

      if ((currentNicks[uid] || "") === name) {
        r.skipped++;
        continue;
      }

      await changeNick(api, name, threadID, uid);

      const cur = (await threadsData.get(threadID, "data.lockedNicknames")) || {};
      cur[uid] = name;
      await threadsData.set(threadID, cur, "data.lockedNicknames");
      lastSeen.set(key, name);
      restoredAt.set(key, Date.now());
      diffSince.delete(key);
      breaker.fails = 0;
      r.done++;
    } catch (e) {
      r.failed++;
      const raw = errorText(e);
      console.error("[locknn] assign failed:", raw.slice(0, 200));
      if (SPAM_REGEX.test(raw)) {
        breaker.pausedUntil = Date.now() + SPAM_PAUSE;
        r.aborted = true;
        return r;
      }
      breaker.fails++;
      if (breaker.fails >= MAX_FAILS) {
        breaker.pausedUntil = Date.now() + FAIL_PAUSE;
        breaker.fails = 0;
        r.aborted = true;
        return r;
      }
    }

    await sleep(GAP);
  }
  return r;
}

// ═══════════════════ الأمر ═══════════════════
module.exports = {
  config: {
    name: "locknn",
    version: "8.1",
    author: "TOJI",
    countDown: 5,
    role: 2,
    category: "box chat",
    shortDescription: { en: "قفل واسترجاع الكنيات" },
    longDescription: { en: "حماية دائمة للكنيات: فحص كل 15 ثانية وإرجاع أي تغيير أو حذف تلقائياً (يشمل العائدين)" },
    guide: { en: "{pn} on [كنية للجميع] | off | status | scan | default <كنية|off>" }
  },

  onLoad: async function ({ api, threadsData, usersData }) {
    try { ensureScanner(api, threadsData, usersData); } catch (e) {}
  },

  onStart: async function ({ message, args, event, threadsData, usersData, api, prefix }) {
    const p = prefix || "/";
    const threadID = String(event.threadID);
    const input = (args[0] || "").toLowerCase();

    try {
      ensureScanner(api, threadsData, usersData);

      // ─── تفعيل ───
      if (input === "on") {
        let threadInfo;
        try {
          threadInfo = await withTimeout(api.getThreadInfo(threadID), CALL_TIMEOUT, "getThreadInfo timeout");
        } catch (e) {
          return message.reply("❌ تعذر جلب معلومات المجموعة، حاول مرة أخرى.");
        }
        if (!threadInfo) return message.reply("❌ لم يتم العثور على بيانات المجموعة.");

        const nicknames = threadInfo.nicknames || {};
        const members = (threadInfo.participantIDs || []).map(String);
        const defaultNick = args.slice(1).join(" ").trim();

        const saved = {};
        for (const uid of members) saved[uid] = nicknames[uid] || "";
        for (const uid of Object.keys(nicknames)) if (!(uid in saved)) saved[uid] = nicknames[uid] || "";

        const withNick = Object.values(saved).filter(Boolean).length;

        clearThreadMemory(threadID);
        await threadsData.set(threadID, saved, "data.lockedNicknames");
        await threadsData.set(threadID, defaultNick, "data.locknnDefault");
        await threadsData.set(threadID, { since: Date.now(), restored: 0 }, "data.locknnMeta");
        await threadsData.set(threadID, members, "data.locknnMembers");
        await threadsData.set(threadID, true, "settings.locknn");

        for (const [uid, nick] of Object.entries(saved)) lastSeen.set(`${threadID}_${uid}`, nick);
        memberSets.set(threadID, new Set(members));
        activeThreads.add(threadID);
        requestScan(threadID, 1500); // أول فحص تلقائي خلال ثوانٍ

        const token = Symbol("assign");
        assignRuns.delete(threadID);
        if (defaultNick) assignRuns.set(threadID, token);

        const reply = await message.reply(
          enabledText(Object.keys(saved).length, withNick, !!defaultNick, p, defaultNick ? members.length : 0)
        );

        if (defaultNick) {
          assignAll(api, threadsData, usersData, threadID, defaultNick, members, nicknames, token)
            .then(r => { if (!r.cancelled) return message.send(assignDoneText(r, p)); })
            .catch(e => console.error("[locknn] assign error:", (e && e.message) || e))
            .finally(() => { if (assignRuns.get(threadID) === token) assignRuns.delete(threadID); });
        }
        return reply;
      }

      // ─── كنية الأعضاء الجدد ───
      if (input === "default") {
        if (!(await isLocked(threadsData, threadID)))
          return message.reply(
            `😴 لا توجد حماية مفعّلة في هذه المجموعة.\n` +
            `🔒 فعّلها أولاً: ${p}locknn on`
          );
        const value = args.slice(1).join(" ").trim();
        if (!value) return message.reply(helpText(p));

        if (value.toLowerCase() === "off") {
          await threadsData.set(threadID, "", "data.locknnDefault");
          return message.reply(defaultSetText(false));
        }
        await threadsData.set(threadID, value, "data.locknnDefault");
        return message.reply(defaultSetText(true));
      }

      // ─── فحص فوري ───
      if (input === "scan") {
        if (!(await isLocked(threadsData, threadID)))
          return message.reply(
            `😴 لا توجد حماية مفعّلة في هذه المجموعة.\n` +
            `🔒 فعّلها أولاً: ${p}locknn on`
          );
        activeThreads.add(threadID);
        const r = await scanThread(api, threadsData, usersData, threadID, { manual: true });
        getScan(threadID).nextAt = Date.now() + SCAN_INTERVAL; // لا نكرر الفحص فوراً
        if (r.status === "paused")
          return message.reply("🧊 الحساب في فترة تهدئة لحمايته، سيستأنف الفحص تلقائياً بعد انتهائها.");
        if (r.status !== "ok")
          return message.reply("❌ تعذر الفحص الآن، سيعيد البوت المحاولة تلقائياً.");
        return message.reply(scanText(r, p));
      }

      // ─── إيقاف ───
      if (input === "off") {
        const meta = await threadsData.get(threadID, "data.locknnMeta");
        await threadsData.set(threadID, false, "settings.locknn");
        assignRuns.delete(threadID);
        activeThreads.delete(threadID);
        clearThreadMemory(threadID);
        return message.reply(disabledText(meta, p));
      }

      // ─── الحالة ───
      if (input === "status" || input === "حالة") {
        if (!(await isLocked(threadsData, threadID)))
          return message.reply(
            `😴 لا توجد حماية مفعّلة على كنيات هذه المجموعة.\n` +
            `🔒 للتفعيل: ${p}locknn on`
          );
        const saved = (await threadsData.get(threadID, "data.lockedNicknames")) || {};
        const def = await threadsData.get(threadID, "data.locknnDefault");
        return message.reply(statusText({
          total: Object.keys(saved).length,
          withNick: Object.values(saved).filter(Boolean).length,
          hasDefault: !!def,
          meta: await threadsData.get(threadID, "data.locknnMeta"),
          lastScan: scanInfo.get(threadID)?.lastScan || 0,
          queued: [...pending.keys()].filter(k => k.startsWith(`${threadID}_`)).length,
          assigning: assignRuns.has(threadID),
          scannerOn: scannerAlive(),
          pausedLeft: (breakers.get(threadID)?.pausedUntil || 0) - Date.now()
        }, p));
      }

      return message.reply(helpText(p));
    } catch (e) {
      console.error("[locknn] command error:", (e && e.message) || e);
      return message.reply("❌ حدث خطأ غير متوقع، حاول مرة أخرى.");
    }
  },

  onEvent: async function ({ event, threadsData, usersData, api }) {
    try { ensureScanner(api, threadsData, usersData); } catch (e) {}

    const type = event.logMessageType;
    if (type !== "log:user-nickname" && type !== "log:subscribe" && type !== "log:unsubscribe") return;

    if (!event.threadID) return;
    const threadID = String(event.threadID);
    const author = event.author;
    const data = event.logMessageData || {};

    try {
      // ─── عضو غادر / طُرد: ننظف حالته ونحدّث قائمة الأعضاء ───
      if (type === "log:unsubscribe") {
        const left = data.leftParticipantFbId;
        if (!left) return;
        const uid = String(left);
        const set = memberSets.get(threadID);
        if (set) set.delete(uid);
        clearMemberState(threadID, uid);
        return;
      }

      // ─── أعضاء أُضيفوا / عادوا: إرجاع الكنية المحفوظة (بعد 15 ثانية) ───
      if (type === "log:subscribe") {
        if (!(await isLocked(threadsData, threadID))) return;
        activeThreads.add(threadID);

        const added = Array.isArray(data.addedParticipants) ? data.addedParticipants : [];
        const saved = (await threadsData.get(threadID, "data.lockedNicknames")) || {};
        let set = memberSets.get(threadID);
        if (!set) { set = (await loadMembers(threadsData, threadID)) || new Set(); memberSets.set(threadID, set); }

        let needScan = false;
        for (const a of added) {
          const uid = String(a?.userFbId || a?.userID || a?.id || "");
          if (!uid) continue;
          set.add(uid);
          clearMemberState(threadID, uid); // نمسح الحالة القديمة حتى لا يُتجاهل الإرجاع
          if (uid in saved) {
            scheduleRestore(api, threadsData, threadID, uid, Date.now() + REJOIN_DELAY, { force: true });
          } else {
            needScan = true; // عضو جديد كلياً: الفحص يعيّن له الكنية
          }
        }
        if (needScan || added.length === 0) requestScan(threadID, 3000);
        return;
      }

      // ─── تغيير كنية ───
      const { participant_id: rawUid, nickname } = data;
      if (!rawUid) return;
      const uid = String(rawUid);
      const key = `${threadID}_${uid}`;
      const current = nickname || "";

      lastSeen.set(key, current);

      let botID = null;
      try { botID = String(api.getCurrentUserID()); } catch (e) {}
      if (botID && author && String(author) === botID) return;

      if (!(await isLocked(threadsData, threadID))) return;
      activeThreads.add(threadID);

      const saved = await threadsData.get(threadID, "data.lockedNicknames");
      if (!saved || !(uid in saved)) return;

      if (current === (saved[uid] || "")) return;

      scheduleRestore(api, threadsData, threadID, uid, Date.now() + DELAY);
    } catch (e) {
      console.error("[locknn] event error:", (e && e.message) || e);
    }
  }
};
