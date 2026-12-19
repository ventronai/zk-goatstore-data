// code from goatstore
// api: https://store.agi.bd
const os = require("os");

module.exports = {
 config: {
 name: "runtime",
 aliases: ["rtm"],
 version: "8.0.0",
 author: "𝐌𝐚𝐑𝐮𝐅",
 countDown: 3,
 role: 0,

 shortDescription: {
 en: "Show bot running time."
 },

 longDescription: {
 en: "Shows bot running time."
 },

 description: {
 en: "Show bot runtime."
 },

 category: "system",

 guide: {
 en: "{pn}"
 }
 },

 onStart: async function ({ message }) {
 try {
 const uptime = process.uptime();

 const totalHours = Math.floor(uptime / 3600);
 const minutes = Math.floor((uptime % 3600) / 60);
 const seconds = Math.floor(uptime % 60);

 const msg =
 "⏰ 𝗥𝘂𝗻𝗻𝗶𝗻𝗴 𝗧𝗶𝗺𝗲 » " +
 totalHours + "h " +
 minutes + "m " +
 seconds + "s » 🌷✌️";

 return message.reply(msg);

 } catch (error) {
 console.error("Runtime Error:", error);
 return message.reply("Runtime error!");
 }
 }
};