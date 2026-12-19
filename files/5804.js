// code from goatstore
// api: https://store.agi.bd
const os = require("os");
const pidusage = require("pidusage");

module.exports = {
  config: {
    name: "rtm",
    version: "1.7",
    author: "Ariyan bb'z",
    countDown: 10,
    role: 0,
    category: "system"
  },
  onStart: async function ({ message, api, event, threadsData, usersData }) {
    let sent = await message.reply("a");
    const frames = ["a","ar","ari","ariYa'n","ariYa'n bb'z","ariYa'n bb'z rtm"];
    for (let f of frames) {
      await new Promise(r => setTimeout(r, 200));
      await api.editMessage(`>🎀 ${f}`, sent.messageID);
    }

    const stats = await pidusage(process.pid);
    const totalMem = (os.totalmem() / 1024 / 1024).toFixed(2);
    const freeMem = (os.freemem() / 1024 / 1024).toFixed(2);
    const usedMem = (stats.memory / 1024 / 1024).toFixed(2);
    const cpuUsage = stats.cpu.toFixed(2);
    const botUptime = Math.floor(process.uptime() / 60) + "m";
    const totalUsers = (await usersData.getAll()).length;
    const totalGroups = (await threadsData.getAll()).length;

    const info = `>🎀 ariYa'n bb'z rtm\n\nUSERS: ${totalUsers}\nGROUPS: ${totalGroups}\nRAM: ${usedMem}/${totalMem} MB\nFREE: ${freeMem} MB\nCPU: ${cpuUsage}%\nUPTIME: ${botUptime}`;

    await api.editMessage(info, sent.messageID);
  }
};

function formatTime(ms) {
  const d = Math.floor(ms / 86400000);
  const h = Math.floor(ms / 3600000) % 24;
  const m = Math.floor(ms / 60000) % 60;
  const s = Math.floor(ms / 1000) % 60;
  return `${d}d ${h}h ${m}m ${s}s`;
}