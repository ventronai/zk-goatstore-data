// code from goatstore
// api: https://store.agi.bd
const fs = require("fs-extra");
module.exports = {
 config: {
 name: "restart",
 version: "1.0",
 author: "—͞𝐏ʀɪᴍᴇ́",
 role: 2,
 category: "owner",
 guide: "{pn}"
 },
 onLoad({ api }) {
 const p = `${__dirname}/tmp/restart.txt`;
 if (fs.existsSync(p)) {
 setTimeout(() => {
 const [tid, t] = fs.readFileSync(p, "utf-8").split(" ");
 api.sendMessage(`◈ 𝙳𝚘𝚗𝚎 ✅ ${((Date.now()-t)/1000).toFixed(2)}s`, tid);
 fs.unlinkSync(p);
 }, 1500);
 }
 },
 onStart({ api, event }) {
 const dir = `${__dirname}/tmp`;
 if (!fs.existsSync(dir)) fs.mkdirSync(dir);
 fs.writeFileSync(`${dir}/restart.txt`, `${event.threadID} ${Date.now()}`);
 api.sendMessage("◈ 𝚁𝚎𝚜𝚝𝚊𝚛𝚝𝚒𝚗𝚐...", event.threadID, () => process.exit(2), event.messageID);
 }
};