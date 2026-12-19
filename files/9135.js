// code from goatstore
// api: https://store.agi.bd
// code from goatstore
// updated & fixed by Hasan
const axios = require("axios");

module.exports = {
 config: {
 name: "lyrics",
 version: "1.1",
 author: "MILAN (Fixed by Hasan)",
 countDown: 5,
 role: 0,
 shortDescription: {
 vi: "Nhận lời bài hát",
 en: "Get song lyrics"
 },
 longDescription: {
 vi: "Nhận lời bài hát với Hình ảnh của họ",
 en: "Get song lyrics with their Images"
 },
 category: "info",
 guide: {
 en: "{pn} <song name>"
 }
 },
 
 onStart: async function ({ api, event, args, message }) {
 try {
 const songName = args.join(' ');
 if (!songName) {
 return message.reply("⚠️ Please provide a song name!");
 }

 const waitingMessage = await message.reply(`🔍 Searching lyrics for "✦ ${songName} ✦"...`);

 const { data } = await axios.get(`https://store.agi.bd/api/lyrics`, {
 params: { query: songName }
 });

 if (!data || !data.lyrics) {
 return message.reply("❌ No lyrics found for this song!");
 }

 const formattedBody = 
 `🎵 𝗟𝗬𝗥𝗜𝗖𝗦 𝗙𝗜𝗡𝗗𝗘𝗥\n` +
 `━━━━━━━━━━━━━━━━━━━━━\n` +
 `› 𝗧𝗶𝘁𝗹𝗲 : ✦ ${data.title || 'Unknown'} ✦\n` +
 `› 𝗔𝗿𝘁𝗶𝘀𝘁 : ✦ ${data.artist || 'Unknown'} ✦\n` +
 `━━━━━━━━━━━━━━━━━━━━━\n\n` +
 `${data.lyrics}`;

 const messageData = {
 body: formattedBody,
 attachment: data.image ? await global.utils.getStreamFromURL(data.image) : undefined
 };

 // পুরানো সার্চ মেসেজটি ডিলিট করে রিমাল্ট পাঠানো বা সরাসরি সেন্ড করা
 if (waitingMessage && waitingMessage.messageID) {
 try { await api.unsendMessage(waitingMessage.messageID); } catch (e) {}
 }

 return api.sendMessage(messageData, event.threadID, event.messageID);
 } catch (error) {
 console.error(error);
 return message.reply("❌ An error occurred while fetching lyrics! Try again later.");
 }
 }
};