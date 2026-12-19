// code from goatstore
// api: https://store.agi.bd
function formatUptime(s) {
 const d = Math.floor(s / 86400);
 const h = Math.floor((s % 86400) / 3600);
 const m = Math.floor((s % 3600) / 60);
 const sec = Math.floor(s % 60);
 return `${d}𝐃 ${h}𝐇 ${m}𝐌 ${sec}𝐒`;
}

module.exports = {
 config: {
 name: "runtime",
 aliases: ["rtm"],
 version: "1.3",
 author: "—͞𝐏ʀɪᴍᴇ́",
 countDown: 3,
 role: 0,
 shortDescription: "Runtime",
 category: "system",
 },

 onStart: async function ({ api, event }) {
 const start = Date.now();
 const botName = global.GoatBot.config.nickNameBot || global.GoatBot.config.botName || "Bot";

 return api.sendMessage("✨ 𝐋𝐨𝐚𝐝𝐢𝐧𝐠...", event.threadID, (err, info) => {
 const ping = Date.now() - start;
 const uptime = formatUptime(process.uptime());
 const dhaka = new Date().toLocaleString("en-BD", {
 timeZone: "Asia/Dhaka",
 hour12: false,
 hour: "2-digit",
 minute: "2-digit",
 second: "2-digit",
 day: "2-digit",
 month: "2-digit",
 year: "numeric"
 });

 api.editMessage(
`✦━━━━━━━ 𝐑𝐓𝐌 ━━━━━━━✦

🌟 𝐁𝐨𝐭 » ${botName}
⏰ 𝐔𝐩𝐭𝐢𝐦𝐞 » ${uptime}
🚀 𝐏𝐢𝐧𝐠 » ${ping}𝐦𝐬
🕰️ 𝐃𝐡𝐚𝐤𝐚 » ${dhaka}

✦━━━━━━━━━━━━━━━━━━✦`,
 info.messageID
 );
 });
 }
};