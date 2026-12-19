const axios = require("axios");
const fs = require("fs");
const path = require("path");

const API_URL = "https://smmrx.bond/api/v2";
const BRAND = "SmmRx";
const COMMAND = "smm";
const DEFAULT_KEY = "";
const CONFIG_FILE = path.join(__dirname, "smm_config.json");
const PER_PAGE = 20;
const CACHE_MS = 5 * 60 * 1000;
const CURRENCY = "৳";
const WOW = ["😮", "😲"];

let cache = { time: 0, data: [] };

function loadCfg() {
  let saved = {};
  try { saved = JSON.parse(fs.readFileSync(CONFIG_FILE, "utf8")); } catch (e) {}
  return { key: saved.key || DEFAULT_KEY };
}

function saveCfg(cfg) {
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(cfg, null, 2));
  cache = { time: 0, data: [] };
}

const isAdmin = id => (global.GoatBot?.config?.adminBot || []).map(String).includes(String(id));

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

function sendFlow(message, event, msg, data, react = false) {
  return message.reply(msg, (err, info) => {
    if (err || !info) return;
    const d = {
      commandName: COMMAND,
      messageID: info.messageID,
      author: event.senderID || event.userID,
      ...data
    };
    global.GoatBot.onReply.set(info.messageID, d);
    if (react) global.GoatBot.onReaction.set(info.messageID, d);
  });
}

function sendList(message, event, list, title, page = 1) {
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
  return sendFlow(message, event, msg, { type: "list", list, title, page: p.page, total: p.total }, true);
}

function sendCats(message, event, cats, page = 1) {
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
  return sendFlow(message, event, msg, { type: "cats", cats, page: p.page, total: p.total }, true);
}

function showService(message, event, s) {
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
    return message.reply(msg + `╰─➤ 🔒 Order: admin only`);
  msg += `╰─➤ 🔗 Reply with your ${plat ? plat + " " : ""}link\n` +
         `     (e.g. https://...)\n` +
         `     ✖️ Reply "cancel" to stop`;
  return sendFlow(message, event, msg, { type: "link", service: s });
}

function askQty(message, event, s, link) {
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
  return sendFlow(message, event, msg, { type: "qty", service: s, link });
}

function sendConfirm(message, event, s, link, qty) {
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
  return sendFlow(message, event, msg, { type: "confirm", service: s, link, qty, done: false }, true);
}

async function placeOrder(message, h) {
  try {
    const d = await apiCall({ action: "add", service: h.service.service, link: h.link, quantity: h.qty });
    if (d.error) {
      h.done = false;
      return message.reply(`❌ Order failed: ${d.error}`);
    }
    return message.reply(
      `╭─「 ORDER PLACED 」\n` +
      `│\n` +
      `│ ✅ Order successful!\n` +
      `│\n` +
      `│ ✧ Order ID: ${d.order}\n` +
      `│ ✧ Service: ${h.service.service}. ${cut(h.service.name, 40)}\n` +
      `│ ✧ Quantity: ${num(h.qty)}\n` +
      `│ ✧ Link: ${cut(h.link, 45)}\n` +
      `│\n` +
      `╰─➤ Status: smm -st ${d.order}`
    );
  } catch (e) {
    h.done = false;
    return message.reply(`❌ API error: ${e.message}`);
  }
}

function askSetup(message, event) {
  return sendFlow(
    message, event,
    `⚙️ ${BRAND} Setup\n\n╭─❯ API Key : ❌ Not set\n╰ Reply with your API Key to save`,
    { type: "setup" }
  );
}

module.exports = {
  config: {
    name: "smm",
    version: "2.0.0",
    author: "SmmRx",
    countDown: 5,
    role: 2,
    description: {
      en: "SmmRx Dashboard - services, categories, order & status"
    },
    category: "tools",
    guide: {
      en: "{pn} | {pn} -s | {pn} -c | {pn} -<keyword> | {pn} -o <id> <link> <qty> | {pn} -st <order id>"
    }
  },

  onStart: async function ({ args, message, event }) {
    const senderID = event.senderID;

    if (!loadCfg().key) {
      if (!isAdmin(senderID))
        return message.reply("⚠️ SMM API setup kora nei. Admin ke setup korte bolo.");
      return askSetup(message, event);
    }

    if (!args[0]) {
      const [bal, svc] = await Promise.allSettled([apiCall({ action: "balance" }), getServices()]);
      const b = bal.status === "fulfilled" && !bal.value?.error
        ? `${bal.value.balance} ${bal.value.currency || ""}` : "—";
      const list = svc.status === "fulfilled" ? svc.value : [];
      return message.reply(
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
        `✰ Powered by ${BRAND}`
      );
    }

    if (!args[0].startsWith("-"))
      return message.reply("❌ Wrong usage. Type: smm");

    const flag = args[0].slice(1);
    const lf = flag.toLowerCase();

    if (lf === "st") {
      if (!args[1]) return message.reply("❌ Use: smm -st <order id>");
      try {
        const d = await apiCall({ action: "status", order: args[1] });
        if (d.error) return message.reply(`❌ ${d.error}`);
        const st = String(d.status || "Unknown");
        return message.reply(
          `╭─「 ORDER STATUS 」\n` +
          `│\n` +
          `│ ✧ Order ID: ${args[1]}\n` +
          `│ ✧ Status: ${STATUS_ICON[st.toLowerCase()] || "ℹ️"} ${st}\n` +
          `│\n` +
          `│ 💰 Charge: ${d.charge ?? "?"} ${d.currency || ""}\n` +
          `│ 🚀 Start Count: ${d.start_count ?? "?"}\n` +
          `│ ⏳ Remains: ${d.remains ?? "?"}\n` +
          `│\n` +
          `╰─➤ Check again: smm -st ${args[1]}`
        );
      } catch (e) {
        return message.reply(`❌ API error: ${e.message}`);
      }
    }

    let services;
    try { services = await getServices(); } catch (e) {
      return message.reply(`❌ API error: ${e.message}`);
    }

    if (lf === "o") {
      if (!isAdmin(senderID))
        return message.reply("⚠️ Order dewar permission shudhu admin er.");
      const [, id, link, qtyRaw] = args;
      const qty = parseInt(qtyRaw);
      if (!id || !link || !qty)
        return message.reply("❌ Use: smm -o <service id> <link> <quantity>");
      const sv = services.find(x => String(x.service) === String(id));
      if (!sv) return message.reply(`❌ No service found with ID: ${id}`);
      if (qty < Number(sv.min) || qty > Number(sv.max))
        return message.reply(`❌ Quantity must be ${num(sv.min)} - ${num(sv.max)}`);
      return sendConfirm(message, event, sv, link, qty);
    }

    if (lf === "c") {
      const cats = buildCats(services, args.slice(1).join(" "));
      if (!cats.length) return message.reply("❌ No category found.");
      return sendCats(message, event, cats);
    }

    if (lf === "s") {
      if (args[1]) {
        const s = services.find(x => String(x.service) === String(args[1]));
        if (!s) return message.reply(`❌ No service found with ID: ${args[1]}`);
        return showService(message, event, s);
      }
      return sendList(message, event, services, "ALL SERVICES");
    }

    const keyword = (flag + " " + args.slice(1).join(" ")).trim().toLowerCase();
    const results = services.filter(s => `${s.name} ${s.category}`.toLowerCase().includes(keyword));
    if (!results.length)
      return message.reply(`❌ No service found for: ${keyword}`);
    return sendList(message, event, results, `${keyword.toUpperCase()} SERVICES`);
  },

  onReply: async function ({ event, message, Reply: h }) {
    if (event.senderID !== h.author) return;
    const body = (event.body || "").trim();
    const t = body.toLowerCase();

    if (h.type === "setup") {
      if (!isAdmin(event.senderID)) return;
      const key = body.split(/\s+/)[0];
      if (!key) return;
      try {
        const r = await apiCall({ action: "balance" }, key);
        if (r?.error)
          return message.reply(`❌ API Key invalid: ${r.error}\n↪️ Abar smm likhe key dao.`);
        saveCfg({ key });
        return message.reply(
          `╭─「 ${BRAND} API 」\n│\n│ ✅ API Key saved!\n` +
          `│ 💳 Balance: ${r?.balance ?? "?"} ${r?.currency || ""}\n│\n╰─➤ Use: smm`
        );
      } catch (e) {
        saveCfg({ key });
        return message.reply(`✅ Key saved, kintu verify kora gelo na (${e.message}).\n📌 smm -s diye test koro.`);
      }
    }

    if (h.type === "list") {
      const pg = parsePage(t, h.page);
      if (pg !== null) {
        if (pg < 1 || pg > h.total)
          return message.reply(`❌ Page ${pg} not found. (1 - ${h.total})`);
        return sendList(message, event, h.list, h.title, pg);
      }
      if (/^\d+$/.test(t)) {
        let services;
        try { services = await getServices(); } catch (e) {
          return message.reply(`❌ API error: ${e.message}`);
        }
        const s = services.find(x => String(x.service) === t);
        if (!s) return message.reply(`❌ No service found with ID: ${t}`);
        return showService(message, event, s);
      }
      return;
    }

    if (h.type === "cats") {
      const pg = parsePage(t, h.page);
      if (pg !== null) {
        if (pg < 1 || pg > h.total)
          return message.reply(`❌ Page ${pg} not found. (1 - ${h.total})`);
        return sendCats(message, event, h.cats, pg);
      }
      if (/^\d+$/.test(t)) {
        const c = h.cats[parseInt(t) - 1];
        if (!c) return message.reply(`❌ Category ${t} not found. (1 - ${h.cats.length})`);
        let services;
        try { services = await getServices(); } catch (e) {
          return message.reply(`❌ API error: ${e.message}`);
        }
        return sendList(message, event, services.filter(s => (s.category || "Others") === c.name), c.name.toUpperCase());
      }
      return;
    }

    if (h.type === "link" || h.type === "qty" || h.type === "confirm") {
      if (["cancel", "no", "stop"].includes(t)) {
        if (h.type === "confirm") h.done = true;
        return message.reply("❌ Order cancelled.");
      }
    }

    if (h.type === "link") {
      if (!isAdmin(event.senderID)) return;
      if (!/^\S{3,}$/.test(body))
        return message.reply("❌ Please send a valid link (no spaces).");
      return askQty(message, event, h.service, body);
    }

    if (h.type === "qty") {
      const qty = parseInt(body.replace(/,/g, ""));
      if (!qty || qty < 1)
        return message.reply("❌ Please send a valid number.");
      if (qty < Number(h.service.min) || qty > Number(h.service.max))
        return message.reply(`❌ Quantity must be ${num(h.service.min)} - ${num(h.service.max)}`);
      return sendConfirm(message, event, h.service, h.link, qty);
    }
  },

  onReaction: async function ({ event, message, Reaction: h }) {
    if (event.userID !== h.author || !event.reaction) return;

    if (h.type === "confirm") {
      if (!WOW.includes(event.reaction) || h.done) return;
      if (!isAdmin(event.userID)) return;
      h.done = true;
      return placeOrder(message, h);
    }

    if (h.type === "list" || h.type === "cats") {
      const next = h.page + 1;
      if (next > h.total) return message.reply("✅ This is the last page.");
      return h.type === "list"
        ? sendList(message, event, h.list, h.title, next)
        : sendCats(message, event, h.cats, next);
    }
  }
};
