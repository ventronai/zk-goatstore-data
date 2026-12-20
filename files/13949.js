// code from goatstore
// api: https://store.agi.bd
module.exports = {
 config: {
 name: "truthordare",
 aliases: ["tod", "td", "tord"],
 version: "3.0.0",
 author: "Maidul",
 role: 0,
 countDown: 3,
 shortDescription: "বাংলা Truth or Dare",
 longDescription: "বাংলায় ট্রুথ অর ডেয়ার খেলুন",
 category: "GAMES",
 guide: {
 en: "{pn}"
 }
 },

 onStart: async function ({ message, event }) {
 return message.reply(
 "╭──『 𝚃𝚁𝚄𝚃𝙷 𝙾𝚁 𝙳𝙰𝚁𝙴 』──╮\n" +
 "│\n" +
 "│ 1. 🤍 ট্রুথ (সত্যি কথা)\n" +
 "│ 2. 🔥 ডেয়ার (চ্যালেঞ্জ)\n" +
 "│\n" +
 "╰──────────────────╯\n" +
 "💬 ১ অথবা ২ লিখে এই মেসেজে Reply দিন।",
 (err, info) => {
 if (err || !info) return;
 global.GoatBot.onReply.set(info.messageID, {
 commandName: "truthordare",
 author: event.senderID
 });
 }
 );
 },

 onReply: async function ({ event, message, Reply }) {
 if (
 !Reply ||
 String(event.senderID) !== String(Reply.author)
 ) return;

 const choice = event.body?.trim();
 const normalized = {
 "১": "1",
 "২": "2"
 }[choice] || choice;

 if (normalized !== "1" && normalized !== "2") {
 return message.reply(
 "❌ সঠিক অপশন দিন!\n\n" +
 "1️⃣ = ট্রুথ 🤍\n" +
 "2️⃣ = ডেয়ার 🔥"
 );
 }

 const truths = [
 "তোমার জীবনের সবচেয়ে বড় গোপন কথা কী?",
 "তুমি কি কখনো কাউকে মিথ্যা বলেছ?",
 "তোমার সবচেয়ে প্রিয় মানুষ কে?",
 "তোমার জীবনের সবচেয়ে মজার ঘটনা কী?",
 "তুমি কি কখনো কারো ওপর ক্রাশ খেয়েছ?",
 "তোমার সবচেয়ে বড় ভয় কী?",
 "তোমার সবচেয়ে কাছের বন্ধু কে?",
 "তুমি কি কখনো বন্ধুর কাছে কিছু লুকিয়েছ?",
 "তোমার জীবনের সবচেয়ে সুন্দর স্মৃতি কী?",
 "তোমার নিজের কোন অভ্যাসটা সবচেয়ে ভালো লাগে?",
 "তুমি কাকে সবচেয়ে বেশি বিশ্বাস করো?",
 "তোমার জীবনের সবচেয়ে বিব্রতকর ঘটনা কী?",
 "তুমি কি কখনো কাউকে মিস করেও বলোনি?",
 "তোমার সবচেয়ে বড় স্বপ্ন কী?",
 "তোমার প্রিয় মানুষকে তিনটি শব্দে বর্ণনা করো।"
 ];

 const dares = [
 "গ্রুপে নিজের সবচেয়ে মজার ডাকনাম বলো।",
 "একটি মজার ইমোজি দিয়ে নিজের মুড বোঝাও।",
 "নিজের সম্পর্কে তিনটি মজার তথ্য বলো।",
 "গ্রুপের সবাইকে একটি সুন্দর প্রশংসা করো।",
 "নিজের নাম দিয়ে একটি মজার ছড়া বানাও।",
 "পরের মেসেজে শুধু ইমোজি দিয়ে উত্তর দাও।",
 "নিজের জীবনের সবচেয়ে হাসির ঘটনা বলো।",
 "একটি মজার বাংলা ডায়লগ লিখো।",
 "নিজেকে নিয়ে একটি ফানি ক্যাপশন দাও।",
 "গ্রুপে সবাইকে একটি করে ভালো কথা বলো।",
 "তোমার প্রিয় গানের নাম লেখো।",
 "এক লাইনে নিজের পরিচয় মজার করে দাও।",
 "তোমার পছন্দের তিনটি খাবারের নাম বলো।",
 "একটি মজার ধাঁধা লিখে সবাইকে জিজ্ঞেস করো।",
 "আজকের মুড তিনটি শব্দে প্রকাশ করো।"
 ];

 const list = normalized === "1" ? truths : dares;
 const question = list[Math.floor(Math.random() * list.length)];

 return message.reply(
 `╭──『 ${
 normalized === "1" ? "🤍 ট্রুথ" : "🔥 ডেয়ার"
 } 』──╮\n\n` +
 `💬 ${question}\n\n` +
 "╰──────────────────╯\n" +
 "🎮 আবার খেলতে লিখুন: tod"
 );
 }
};