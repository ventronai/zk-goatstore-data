// code from goatstore
// api: https://store.agi.bd
module.exports = {
 config: {
 name: "out",
 version: "2.0",
 author: "—͞𝐏ʀɪᴍᴇ́",
 countDown: 5,
 role: 1,
 shortDescription: "Bot will leave the group",
 longDescription: "Bot will leave the group with a stylish goodbye",
 category: "group",
 guide: "{pn}"
 },
 onStart: async function ({ api, event }) {
 const { threadID, messageID } = event;

 const stylishMsg = 
`✨ 𝐆𝐨𝐨𝐝𝐛𝐲𝐞 𝐆𝐮𝐲𝐬! ✨
━━━━━━━━━━━━━━━
💔 তোমাদের গ্রুপটা অনেক মিস করবো
🙏 সবাই ভালো থেকো, আবার দেখা হবে!

🤖 𝐁𝐨𝐭 𝐢𝐬 𝐥𝐞𝐚𝐯𝐢𝐧𝐠 𝐧𝐨𝐰...`;

 await api.sendMessage(stylishMsg, threadID, async () => {
 await api.removeUserFromGroup(api.getCurrentUserID(), threadID);
 }, messageID);
 }
};