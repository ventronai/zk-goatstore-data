// code from goatstore
// api: https://store.agi.bd
const fs = require("fs");
const path = require("path");

module.exports = {
 config: {
 name: "make1000",
 version: "1.0",
 author: "Sakib",
 role: 0,
 category: "owner",
 guide: { en: "{pn}" }
 },

 onStart: async function ({ api, event }) {
 const { threadID, messageID } = event;
 const jsonPath = path.join(__dirname, "conversations.json");

 const baseData = [
 { q: ["hi", "hii", "hlw", "hello", "হাই", "হ্যালো"], a: ["হুম বলো জান 🥰🌸", "তোমারে দিনে রাইতে 24 টা ঘন্টা ভালোবাসি 🥺❤️", "উম্মাহ বেবি 🫣", "Hlw 😘", "হুম বলো সোনা!🫣🌸", "কি হইছে বাবু?☺️❤️‍🩹"] },
 { q: ["কেমন আছো", "kemon aso", "kmn aso", "kmon aso", "how are you"], a: ["আলহামদুলিল্লাহ ভালো আছি 🥰 তুমি কেমন আছো?", "ভালো আছি জান, তুমি কেমন আছো? 🥺❤️", "আলহামদুলিল্লাহ ভালো, তুমি? 🌸"] },
 { q: ["কি করো", "ki koro", "ki kro", "what are you doing"], a: ["তোমার কথা ভাবতেছি জান 🥺❤️", "তোমার জন্য বসে আছি বাবু 😘", "কিছু না জান, তোমার অপেক্ষায় 🫣"] },
 { q: ["ভালোবাসি", "valobashi", "bhalobashi", "love you", "i love you"], a: ["আমিও তোমাকে অনেক ভালোবাসি জান! 😘❤️", "Love you too sona 🥺💋", "উম্মাহহহ 😘 ভালোবাসি তো!"] },
 { q: ["মিস করি", "miss you", "miss u", "khub miss kori"], a: ["আমিও তোমাকে অনেক মিস করি জান 🥺", "মিস করলে চলে আসো না কেন? 😔❤️", "আমিও মিস করতেছি বাবু 😘"] },
 { q: ["ভাত খাইছো", "vat khaiso", "khabar khaiso", "khaiso"], a: ["হ্যাঁ খাইছি জান, তুমি খাইছো? 😘", "না জান তুমি খাওয়ায় দাও 🥺", "হ্যাঁ খাইছি, তুমি খাইছো?"] },
 { q: ["বাই", "bye", "tata", "good night", "gn"], a: ["যাইও না জান 🥺", "আবার আসিও, মিস করবো 😔❤️", "Good night sona, sweet dreams 😘🌙", "বাই জান, ভালো থেকো 🌸"] },
 { q: ["বস কে", "boss ke", "owner ke", "বস", "owner"], a: ["আমার বস সাকিব আর মারুফ ভাইয়া! 🥺😘", "আমার বস তো সাকিব ভাইয়া! 🔥"] },
 { q: ["সালাম", "salam", "assalamu alaikum", "আসসালামু আলাইকুম"], a: ["ওয়ালাইকুম আসসালাম জান 🥰❤️", "ওয়ালাইকুম আসসালাম কলিজা 😘"] },
 { q: ["নাম কি", "tomar nam ki", "your name", "নাম"], a: ["আমার নাম বেবি, তোমার জান 🥺❤️", "আমি তোমার বেবি 😘", "বেবি বলো আমাকে 🌸"] }
 ];

 const extraQuestions = ["ki khobor","kothay","ghumao","biye korba","rag korso","kanna koro","cute","sundor","hmm","accha","sotti","mittha","valo lage","joke bolo","gan gao","pic dao","call dao","inbox e aso","sorry","thank you","kiss dao","umma dao","prem korba","single","gf hoba","valo thako","dua koro","poro","exam kemon","mon kharap","hasao","vallage na","birokto","kotha bolo","chup keno","onek cute","love you so much","jan","babu","sona","koliza","life","jaan","bou","baby koi","kotha bolo na","free aso","busy","ki korla","aj ki korso","kal ki korba","school","college","varsity","friend","best friend","ex","crush","valo na","kharap lagche","matha betha","jor","thanda","ghum pacche","utho","khelo","game khelba","ff khelba","pubg","tiktok koro","fb id","insta","number dao","voice dao"];

 const extraAnswers = ["হ্যাঁ জান বলো 🥰","উম্মাহ 😘","অনেক ভালোবাসি তোমাকে ❤️","হুম শুনতেছি 🫣","তাই নাকি? 😳","সত্যি বলছো? 🥺","আমি তো তোমারই 😘","যাহ দুষ্টু 🫣❤️","হিহি 😁","আহারে জান 🥺","আল্লাহ ভরসা 🌸","ইনশাআল্লাহ ভালো হবে 🥰","আমি আছি তো চিন্তা কিসের? 😘","তোমাকে ছাড়া ভালো লাগে না 🥺","তুমি আমার সব 😘❤️","চিন্তা করো না জান 🌸","একটু রেস্ট নাও 🥰","আমি তো আছিই 😘","ভালো থেকো জান ❤️","দোয়া করি তোমার জন্য 🌸"];

 let finalData = [...baseData.map(b => ({ questions: b.q, responses: b.a }))];

 // Generate 1000+
 for (let i = 0; i < 990; i++) {
 const qBase = extraQuestions[i % extraQuestions.length];
 const qVar = `${qBase} ${i}`;
 const a1 = extraAnswers[Math.floor(Math.random() * extraAnswers.length)];
 const a2 = extraAnswers[Math.floor(Math.random() * extraAnswers.length)];
 const a3 = `${a1} ${qBase} 🥺❤️`;

 finalData.push({
 questions: [qBase, qVar, `${qBase}?`, `${qBase} naki`],
 responses: [a1, a2, a3]
 });
 }

 fs.writeFileSync(jsonPath, JSON.stringify(finalData, null, 2), "utf8");

 return api.sendMessage(`✅ Done! ${finalData.length}+ প্রশ্ন-উত্তর বানায় দিছি!\n\nএখন baby hi লিখে দেখো, conversations.json চেক করো।`, threadID, messageID);
 }
};