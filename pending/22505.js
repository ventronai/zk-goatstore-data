const axios = require("axios");
const fs = require("fs");
const path = require("path");

const API_URL = "https://smmrx.bond/api/v2";
const BRAND = "SmmRx";
const DEFAULT_KEY = "";
const CONFIG_FILE = path.join(__dirname, "smm_config.json");
const PER_PAGE = 20;
const CACHE_MS = 5 * 60 * 1000;
const CURRENCY = "৳";
const WOW = ["😮", "😲"];

let cache = { time: 0, data: [] };

module.exports.config = {
  name: "smm",
  version: "2.1.0",
  hasPermssion: 1,
  credits: "SmmRx",
  description: "SmmRx Dashboard - services, categories, order & status",
  commandCategory: "tools",
  usages: "smm | smm -s | smm -c | smm -<keyword> | smm -o | smm -st",
  cooldowns: 5,
  dependencies: { axios: "" }
};

function loadCfg() {
  let saved = {};
  try { saved = JSON.parse(fs.readFileSync(CONFIG_FILE, "utf8")); } catch (e) {}
  return { key: saved.key || DEFAULT_KEY };
}
function saveCfg(cfg) {
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(cfg, null, 2));
  cache = { time: 0, data: [] };
}
const isAdmin = id => (global.config?.ADMINBOT || []).map(String).includes(String(id));

async function apiCall(params, keyOverride) {
  const key = keyOverride || loadCfg().key;
  const res = await axios.post(
    API_URL,
    new URLSearchParams({ key, ...params }).toString(),
    { headers: { "Content-Type": "application/x-www-form-urlencoded" }, timeout: 30000 }
  );
  return res.data;
}

async function getServices() {
  if (cache.data.length && Date.now() - cache.time < CACHE_MS) return cache.data;
  const d = await apiCall({ action: "services" });
  if (!Array.isArray(d)) throw new Error(d?.error || "Invalid API response");
  cache = { time: Date.now(), data: d };
  return d;
}

const STATUS_ICON = {
  "pending": "⏳", "in progress": "🔄", "processing": "🔄", "completed": "✅",
  "partial": "⚠️", "canceled": "❌", "cancelled": "❌", "refunded": "💸", "fail": "❌", "failed": "❌"
};

const money = n => `${CURRENCY}${Number(n).toLocaleString("en-US", { maximumFractionDigits: 4 })}`;
const num = n => Number(n).toLocaleString("en-US");
const cut = (t, n) => (String(t).length > n ? String(t).slice(0, n - 3) + "..." : String(t));
const platformOf = sv => (String(sv.category || "").split(/\s+/)[0] || "").trim();

function paginate(list, page) {
  const total = Math.max(1, Math.ceil(list.length / PER_PAGE));
  page = Math.min(Math.max(1, page), total);
  return { items: list.slice((page - 1) * PER_PAGE, page * PER_PAGE), page, total };
}

function parsePage(t, cur) {
  if (t === "next" || t === "n") return cur + 1;
  if (t === "prev" || t === "back" || t === "p") return cur - 1;
  const m = t.match(/^(?:p|page)\s*(\d+)$/);
  return m ? parseInt(m[1]) : null;
}

function buildCats(services, kw) {
  const map = new Map();
  services.forEach(s => {
    const c = s.category || "Others";
    if (!map.has(c)) map.set(c, { name: c, count: 0, min: Infinity });
    const o = map.get(c);
    o.count++;
    o.min = Math.min(o.min, Number(s.rate));
  });
  let arr = [...map.values()];
  if (kw) arr = arr.filter(c => c.name.toLowerCase().includes(kw.toLowerCase()));
  return arr;
}

function sendFlow(api, event, msg, data, react = false) {
  return api.sendMessage(msg, event.threadID, (err, info) => {
    if (err || !info) return;
    const d = {
      name: module.exports.config.name,
      messageID: info.messageID,
      author: event.senderID || event.userID,
      ...data
    };
    global.client.handleReply.push(d);
    if (react) global.client.handleReaction.push(d);
  }, event.messageID);
}

function sendList(api, event, list, title, page = 1) {
  const p = paginate(list, page);
  let msg = `🚀 ${BRAND} • ${title}\n`;
  msg += `📦 Total: ${list.length}  ┃  📄 Page ${p.page}/${p.total}\n\n`;
  p.items.forEach(s => {
    msg += `╭─❯ ${s.service}. ${cut(s.name, 50)}\n`;
    msg += `├ 💰 Price : ${money(s.rate)}/1K\n`;
    msg += `╰ 📊 Limit : ${num(s.min)} - ${num(s.max)}\n\n`;
  });
  msg += `💬 Reply a service ID to order\n`;
  msg += `↪️ next · prev · p2   😍 React = next page`;
  return sendFlow(api, event, msg, { type: "list", list, title, page: p.page, total: p.total }, true);
}

function sendCats(api, event, cats, page = 1) {
  const p = paginate(cats, page);
  const off = (p.page - 1) * PER_PAGE;
  let msg = `🚀 ${BRAND} • CATEGORIES\n`;
  msg += `📂 Total: ${cats.length}  ┃  📄 Page ${p.page}/${p.total}\n\n`;
  p.items.forEach((c, i) => {
    msg += `╭─❯ ${off + i + 1}. ${cut(c.name, 45)}\n`;
    msg += `╰ 📦 ${c.count} services  ·  from ${money(c.min)}/1K\n\n`;
  });
  msg += `💬 Reply a category number\n`;
  msg += `↪️ next · prev · p2   😍 React = next page`;
  return sendFlow(api, event, msg, { type: "cats", cats, page: p.page, total: p.total }, true);
}

function showService(api, event, s) {
  const plat = platformOf(s);
  let msg =
    `╭─「 SERVICE DETAILS 」\n` +
    `│\n` +
    `│ ✧ ID: ${s.service}\n` +
    `│ ✧ Name: ${s.name}\n` +
    `│ ✧ Category: ${s.category}\n` +
    `│ ✧ Type: ${s.type || "Default"}\n` +
    `│\n` +
    `│ 💰 Price: ${money(s.rate)} / 1000\n` +
    `│ 📉 Min: ${num(s.min)}\n` +
    `│ 📈 Max: ${num(s.max)}\n` +
    `│ ♻️ Refill: ${s.refill ? "✅ Yes" : "❌ No"}\n` +
    `│ 🚫 Cancel: ${s.cancel ? "✅ Yes" : "❌ No"}\n` +
    `│\n`;
  if (!isAdmin(event.senderID || event.userID))
    return api.sendMessage(msg + `╰─➤ 🔒 Order: admin only`, event.threadID, event.messageID);
  msg += `╰─➤ 🔗 Reply with your ${plat ? plat + " " : ""}link\n` +
         `     (e.g. https://...)\n` +
         `     ✖️ Reply "cancel" to stop`;
  return sendFlow(api, event, msg, { type: "link", service: s });
}

function askQty(api, event, s, link) {
  const msg =
    `╭─「 ORDER QUANTITY 」\n` +
    `│\n` +
    `│ ✧ Service: ${s.service}. ${cut(s.name, 45)}\n` +
    `│ ✧ Link: ${cut(link, 45)}\n` +
    `│\n` +
    `│ 📉 Min: ${num(s.min)}\n` +
    `│ 📈 Max: ${num(s.max)}\n` +
    `│ 💰 Rate: ${money(s.rate)} / 1000\n` +
    `│\n` +
    `╰─➤ 🔢 Reply with quantity`;
  return sendFlow(api, event, msg, { type: "qty", service: s, link });
}

function sendConfirm(api, event, s, link, qty) {
  const cost = (Number(s.rate) * qty) / 1000;
  const msg =
    `╭─「 CONFIRM ORDER 」\n` +
    `│\n` +
    `│ ✧ Service: ${s.service}. ${cut(s.name, 45)}\n` +
    `│ ✧ Link: ${cut(link, 45)}\n` +
    `│ ✧ Quantity: ${num(qty)}\n` +
    `│\n` +
    `│ 💰 Total: ${money(cost)}\n` +
    `│\n` +
    `╰─➤ 😮 React Wow to confirm\n` +
    `     ✖️ Reply "cancel" to stop`;
  return sendFlow(api, event, msg, { type: "confirm", service: s, link, qty, done: false }, true);
}

async function placeOrder(api, event, h) {
  try {
    const d = await apiCall({ action: "add", service: h.service.service, link: h.link, quantity: h.qty });
    if (d.error) {
      h.done = false;
      return api.sendMessage(`❌ Order failed: ${d.error}`, event.threadID, event.messageID);
    }
    return api.sendMessage(
      `╭─「 ORDER PLACED 」\n` +
      `│\n` +
      `│ ✅ Order successful!\n` +
      `│\n` +
      `│ ✧ Order ID: ${d.order}\n` +
      `│ ✧ Service: ${h.service.service}. ${cut(h.service.name, 40)}\n` +
      `│ ✧ Quantity: ${num(h.qty)}\n` +
      `│ ✧ Link: ${cut(h.link, 45)}\n` +
      `│\n` +
      `╰─➤ Status: smm -st ${d.order}`,
      event.threadID, event.messageID
    );
  } catch (e) {
    h.done = false;
    return api.sendMessage(`❌ API error: ${e.message}`, event.threadID, event.messageID);
  }
}

function askSetup(api, event) {
  return sendFlow(
    api, event,
    `⚙️ ${BRAND} Setup\n\n╭─❯ API Key : ❌ Not set\n╰ Reply with your API Key to save`,
    { type: "setup" }
  );
}

module.exports.run = async function ({ api, event, args }) {
  const { threadID, messageID, senderID } = event;

  if (!loadCfg().key) {
    if (!isAdmin(senderID))
      return api.sendMessage("⚠️ SMM API setup kora nei. Admin ke setup korte bolo.", threadID, messageID);
    return askSetup(api, event);
  }

  if (!args[0]) {
    const [bal, svc] = await Promise.allSettled([apiCall({ action: "balance" }), getServices()]);
    const b = bal.status === "fulfilled" && !bal.value?.error
      ? `${bal.value.balance} ${bal.value.currency || ""}` : "—";
    const list = svc.status === "fulfilled" ? svc.value : [];
    return api.sendMessage(
      `╭─❯ 🚀 ${BRAND} Dashboard\n` +
      `├ 💳 Balance : ${b}\n` +
      `├ 📦 Services : ${list.length ? num(list.length) : "—"}\n` +
      `╰ 📂 Categories : ${list.length ? num(buildCats(list).length) : "—"}\n\n` +
      `╭─❯ smm -c\n╰ Browse by category\n\n` +
      `╭─❯ smm -Facebook\n╰ Search services by keyword\n\n` +
      `╭─❯ smm -s\n╰ All services list\n\n` +
      `╭─❯ smm -s <id>\n╰ Service details\n\n` +
      `╭─❯ smm -o <id> <link> <qty>\n╰ Quick order\n\n` +
      `╭─❯ smm -st <order id>\n╰ Order status\n\n` +
      `✰ Powered by ${BRAND}`,
      threadID, messageID
    );
  }

  if (!args[0].startsWith("-"))
    return api.sendMessage("❌ Wrong usage. Type: smm", threadID, messageID);

  const flag = args[0].slice(1);
  const lf = flag.toLowerCase();

  if (lf === "st") {
    if (!args[1]) return api.sendMessage("❌ Use: smm -st <order id>", threadID, messageID);
    try {
      const d = await apiCall({ action: "status", order: args[1] });
      if (d.error) return api.sendMessage(`❌ ${d.error}`, threadID, messageID);
      const st = String(d.status || "Unknown");
      return api.sendMessage(
        `╭─「 ORDER STATUS 」\n` +
        `│\n` +
        `│ ✧ Order ID: ${args[1]}\n` +
        `│ ✧ Status: ${STATUS_ICON[st.toLowerCase()] || "ℹ️"} ${st}\n` +
        `│\n` +
        `│ 💰 Charge: ${d.charge ?? "?"} ${d.currency || ""}\n` +
        `│ 🚀 Start Count: ${d.start_count ?? "?"}\n` +
        `│ ⏳ Remains: ${d.remains ?? "?"}\n` +
        `│\n` +
        `╰─➤ Check again: smm -st ${args[1]}`,
        threadID, messageID
      );
    } catch (e) {
      return api.sendMessage(`❌ API error: ${e.message}`, threadID, messageID);
    }
  }

  let services;
  try { services = await getServices(); } catch (e) {
    return api.sendMessage(`❌ API error: ${e.message}`, threadID, messageID);
  }

  if (lf === "o") {
    if (!isAdmin(senderID))
      return api.sendMessage("⚠️ Order dewar permission shudhu admin er.", threadID, messageID);
    const [, id, link, qtyRaw] = args;
    const qty = parseInt(qtyRaw);
    if (!id || !link || !qty)
      return api.sendMessage("❌ Use: smm -o <service id> <link> <quantity>", threadID, messageID);
    const sv = services.find(x => String(x.service) === String(id));
    if (!sv) return api.sendMessage(`❌ No service found with ID: ${id}`, threadID, messageID);
    if (qty < Number(sv.min) || qty > Number(sv.max))
      return api.sendMessage(`❌ Quantity must be ${num(sv.min)} - ${num(sv.max)}`, threadID, messageID);
    return sendConfirm(api, event, sv, link, qty);
  }

  if (lf === "c") {
    const cats = buildCats(services, args.slice(1).join(" "));
    if (!cats.length) return api.sendMessage("❌ No category found.", threadID, messageID);
    return sendCats(api, event, cats);
  }

  if (lf === "s") {
    if (args[1]) {
      const s = services.find(x => String(x.service) === String(args[1]));
      if (!s) return api.sendMessage(`❌ No service found with ID: ${args[1]}`, threadID, messageID);
      return showService(api, event, s);
    }
    return sendList(api, event, services, "ALL SERVICES");
  }

  const keyword = (flag + " " + args.slice(1).join(" ")).trim().toLowerCase();
  const results = services.filter(s => `${s.name} ${s.category}`.toLowerCase().includes(keyword));
  if (!results.length)
    return api.sendMessage(`❌ No service found for: ${keyword}`, threadID, messageID);
  return sendList(api, event, results, `${keyword.toUpperCase()} SERVICES`);
};

module.exports.handleReply = async function ({ api, event, handleReply: h }) {
  if (event.senderID !== h.author) return;
  const body = (event.body || "").trim();
  const t = body.toLowerCase();
  const { threadID, messageID } = event;

  if (h.type === "setup") {
    if (!isAdmin(event.senderID)) return;
    const key = body.split(/\s+/)[0];
    if (!key) return;
    try {
      const r = await apiCall({ action: "balance" }, key);
      if (r?.error)
        return api.sendMessage(`❌ API Key invalid: ${r.error}\n↪️ Abar smm likhe key dao.`, threadID, messageID);
      saveCfg({ key });
      return api.sendMessage(
        `╭─「 ${BRAND} API 」\n│\n│ ✅ API Key saved!\n` +
        `│ 💳 Balance: ${r?.balance ?? "?"} ${r?.currency || ""}\n│\n╰─➤ Use: smm`,
        threadID, messageID
      );
    } catch (e) {
      saveCfg({ key });
      return api.sendMessage(`✅ Key saved, kintu verify kora gelo na (${e.message}).\n📌 smm -s diye test koro.`, threadID, messageID);
    }
  }

  if (h.type === "list") {
    const pg = parsePage(t, h.page);
    if (pg !== null) {
      if (pg < 1 || pg > h.total)
        return api.sendMessage(`❌ Page ${pg} not found. (1 - ${h.total})`, threadID, messageID);
      return sendList(api, event, h.list, h.title, pg);
    }
    if (/^\d+$/.test(t)) {
      let services;
      try { services = await getServices(); } catch (e) {
        return api.sendMessage(`❌ API error: ${e.message}`, threadID, messageID);
      }
      const s = services.find(x => String(x.service) === t);
      if (!s) return api.sendMessage(`❌ No service found with ID: ${t}`, threadID, messageID);
      return showService(api, event, s);
    }
    return;
  }

  if (h.type === "cats") {
    const pg = parsePage(t, h.page);
    if (pg !== null) {
      if (pg < 1 || pg > h.total)
        return api.sendMessage(`❌ Page ${pg} not found. (1 - ${h.total})`, threadID, messageID);
      return sendCats(api, event, h.cats, pg);
    }
    if (/^\d+$/.test(t)) {
      const c = h.cats[parseInt(t) - 1];
      if (!c) return api.sendMessage(`❌ Category ${t} not found. (1 - ${h.cats.length})`, threadID, messageID);
      let services;
      try { services = await getServices(); } catch (e) {
        return api.sendMessage(`❌ API error: ${e.message}`, threadID, messageID);
      }
      return sendList(api, event, services.filter(s => (s.category || "Others") === c.name), c.name.toUpperCase());
    }
    return;
  }

  if (h.type === "link" || h.type === "qty" || h.type === "confirm") {
    if (["cancel", "no", "stop"].includes(t)) {
      if (h.type === "confirm") h.done = true;
      return api.sendMessage("❌ Order cancelled.", threadID, messageID);
    }
  }

  if (h.type === "link") {
    if (!isAdmin(event.senderID)) return;
    if (!/^\S{3,}$/.test(body))
      return api.sendMessage("❌ Please send a valid link (no spaces).", threadID, messageID);
    return askQty(api, event, h.service, body);
  }

  if (h.type === "qty") {
    const qty = parseInt(body.replace(/,/g, ""));
    if (!qty || qty < 1)
      return api.sendMessage("❌ Please send a valid number.", threadID, messageID);
    if (qty < Number(h.service.min) || qty > Number(h.service.max))
      return api.sendMessage(`❌ Quantity must be ${num(h.service.min)} - ${num(h.service.max)}`, threadID, messageID);
    return sendConfirm(api, event, h.service, h.link, qty);
  }
};

module.exports.handleReaction = async function ({ api, event, handleReaction: h }) {
  if (event.userID !== h.author || !event.reaction) return;

  if (h.type === "confirm") {
    if (!WOW.includes(event.reaction) || h.done) return;
    if (!isAdmin(event.userID)) return;
    h.done = true;
    return placeOrder(api, event, h);
  }

  if (h.type === "list" || h.type === "cats") {
    const next = h.page + 1;
    if (next > h.total) return api.sendMessage("✅ This is the last page.", event.threadID);
    return h.type === "list"
      ? sendList(api, event, h.list, h.title, next)
      : sendCats(api, event, h.cats, next);
  }
};
