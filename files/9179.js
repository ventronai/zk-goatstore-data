// code from goatstore
// api: https://store.agi.bd
// update on 06/11/2026
// portfolio : https://rx.agi.bd

const os = require("os");

// Messenger "send effects" (power_up_style). Avatar effects render the sender's
// avatar with an emotion; text effects are the seasonal ones. The effect is
// carried on the MQTT /ls_req payload, so the message must be sent over MQTT
// (a plain HTTP fallback would drop it and deliver the text only).
const STATUS_EFFECTS = ["avatar_love", "avatar_cry", "avatar_laugh", "avatar_angry"];

let lastEffect = null;

function pickStatusEffect() {
  let pool = STATUS_EFFECTS.filter(e => e !== lastEffect);
  if (!pool.length) pool = STATUS_EFFECTS;
  const effect = pool[Math.floor(Math.random() * pool.length)];
  lastEffect = effect;
  return effect;
}

function formatUptime(totalSeconds) {
  totalSeconds = Math.max(0, Math.floor(totalSeconds));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const parts = [];
  if (days) parts.push(`${days}d`);
  if (days || hours) parts.push(`${hours}h`);
  if (days || hours || minutes) parts.push(`${minutes}m`);
  parts.push(`${seconds}s`);
  return parts.join(" ");
}

function formatBytes(bytes) {
  if (!bytes || bytes < 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit++;
  }
  return `${value.toFixed(value >= 100 || unit === 0 ? 0 : 1)} ${units[unit]}`;
}

function getMqttClient() {
  return (
    global.mqttClient ||
    (global.GoatBot && global.GoatBot.fcaApi && global.GoatBot.fcaApi.ctx && global.GoatBot.fcaApi.ctx.mqttClient) ||
    (global.GoatBot && global.GoatBot.fcaApi && global.GoatBot.fcaApi.mqttClient) ||
    null
  );
}

function mqttStatus() {
  const client = getMqttClient();
  if (!client) return { label: "🔴 Offline", connected: false };
  const connected = typeof client.connected === "boolean" ? client.connected : true;
  return { label: connected ? "🟢 Online" : "🟡 Reconnecting", connected };
}

function botRegion() {
  const cfg = (global.GoatBot && global.GoatBot.config) || {};
  return (
    (global.GoatBot && global.GoatBot.fcaApi && global.GoatBot.fcaApi.ctx && global.GoatBot.fcaApi.ctx.region) ||
    (cfg.optionsFca && cfg.optionsFca.region) ||
    "N/A"
  );
}

function buildReport(event) {
  const cfg = (global.GoatBot && global.GoatBot.config) || {};
  const totalMem = os.totalmem();
  const usedMem = totalMem - os.freemem();
  const botMem = process.memoryUsage().rss;

  const cpuCount = (os.cpus() || []).length;
  const load = os.loadavg ? os.loadavg()[0] : 0;
  const cpuText = cpuCount && load > 0
    ? `${Math.min(100, (load / cpuCount) * 100).toFixed(1)}%`
    : "N/A";

  const latency = event && event.timestamp ? Math.max(0, Date.now() - Number(event.timestamp)) : 0;
  const commandCount = (global.GoatBot && global.GoatBot.commands && global.GoatBot.commands.size) || 0;
  const botName = cfg.nickNameBot || "Bot";
  const prefix = cfg.prefix || "!";
  const version = require("../../package.json").version || "N/A";
  const mqtt = mqttStatus();

  return [
    "╭─ BOT STATUS",
    `├ State     : ${mqtt.label}`,
    `├ Uptime    : ${formatUptime(process.uptime())}`,
    `├ Account   : ${botName}`,
    `├ Prefix    : ${prefix}`,
    `├ Commands  : ${commandCount}`,
    `├ Ping      : ${latency}ms`,
    `├ Region    : ${botRegion()}`,
    "├─ Server",
    `│  ⎙ RAM     : ${formatBytes(usedMem)} / ${formatBytes(totalMem)}`,
    `│  ⎙ Bot RAM : ${formatBytes(botMem)}`,
    `│  ⎙ CPU     : ${cpuText}`,
    `│  ⎙ Node    : ${process.version}`,
    `│  ⎙ MQTT    : ${mqtt.connected ? "Online" : "Offline"}`,
    "├─ Bot",
    `│  ⎙ Version : v${version}`,
    "╰─ Author: rX"
  ].join("\n");
}

module.exports = {
  config: {
    name: "upt2",
    aliases: ["up2", "runtime2", "status2"],
    version: "1.4.0",
    author: "rX",
    countDown: 5,
    role: 0,
    shortDescription: "Show bot status with a random Messenger avatar effect",
    longDescription: "Show uptime, RAM, CPU, MQTT state and ping, sent with a random Messenger avatar effect (requires MQTT).",
    category: "system",
    guide: "{pn}"
  },
  langs: {
    en: {
      failed: "❌ | Failed to send status: %1"
    }
  },

  onStart: async function ({ api, event, message, getLang }) {
    const { threadID, messageID } = event;
    const effect = pickStatusEffect();
    const report = buildReport(event);

    try {
      // Effect send: body + textEffect (avatar effect uploads its GIF on send).
      return await api.sendMessage({ body: report, textEffect: effect }, threadID);
    } catch (err) {
      try {
        return await api.sendMessage(report, threadID, messageID);
      } catch (e) {
        return message.reply(getLang("failed", (e && e.message) || e));
      }
    }
  }
};
