const fs = require("fs-extra");
const path = require("path");

module.exports = {
 config: {
 name: "restart",
 version: "2.0.0",
 author: "𝐌𝐚𝐑𝐮𝐅",
 countDown: 5,
 role: 2,
 description: { en: "Restart the bot" },
 category: "admin",
 guide: { en: "{pn}" }
 },

 onLoad: async function ({ api }) {
 const filePath = path.join(__dirname, "tmp", "restart.txt");
 if (fs.existsSync(filePath)) {
 const [threadID, startTime] = fs.readFileSync(filePath, "utf8").split(" ");
 const timeTaken = ((Date.now() - parseInt(startTime)) / 1000).toFixed(2);
 
 api.sendMessage(
 `✅ | 𝐼'𝑚 𝐵𝑎𝑐𝑘 😘🪽
𝑅𝑒𝑠𝑡𝑎𝑟𝑡 𝑇𝑖𝑚𝑒\n⏰ | 𝑅𝑒𝑠𝑡𝑎𝑟𝑡 𝑇𝑖𝑚𝑒 : ${timeTaken}s`,
 threadID
 );
 fs.unlinkSync(filePath);
 }
 },

 onStart: async function ({ message, event }) {
 const filePath = path.join(__dirname, "tmp", "restart.txt");
 fs.writeFileSync(filePath, `${event.threadID} ${Date.now()}`);
 
 await message.reply("☢️ | 𝐸𝑘𝑡𝑢 𝑊𝑎𝑖𝑡 𝐾𝑜𝑟𝑜 𝑅𝑒𝑠𝑡𝑎𝑟𝑡 𝐻𝑜𝑖𝑡𝑒𝑐𝑕𝑖'𝑕𝑕 -)☺️💫");
 
 process.exit(2);
 }
};