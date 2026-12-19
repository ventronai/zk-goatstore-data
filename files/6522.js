// code from goatstore
// api: https://store.agi.bd
// code from goatstore // api: https://store.agi.bd
module.exports = {
 config: {
 name: "baby",
 aliases: ["bby", "bot"],
 version: "7.0.0",
 author: "Sakib",
 countDown: 0,
 role: 0,
 description: { en: "Cute baby chatbot 🌸😘." },
 category: "chat",
 guide: { en: "{pn}" }
 }
};
const axios = require("axios");
const API_URL = "https://maruf-baby-xyz.vercel.app/api";
const NO_RESPONSE_MESSAGE = "🥺__Reply দিতে পারলাম নাহ..!😓🪽";
const saveBabyReply = (info, event) => {
 if (!info?.messageID) return;
 if (!global.GoatBot?.onReply) return;
 global.GoatBot.onReply.set(info.messageID, {
 commandName: "baby",
 type: "reply",
 messageID: info.messageID,
 author: event.senderID,
 apiUrl: API_URL
 });
};
const sendAPIReply = async ({ api, event, text, usersData }) => {
 const senderName = (await usersData.getName(event.senderID)) || "User";
 try {
 const res = await axios.get(`${API_URL}/simsimi`, {
 params: { text, senderName },
 timeout: 30000,
 validateStatus: () => true
 });
 if (res.status < 200 || res.status >= 300 ||!res.data?.response) {
 return api.sendMessage(NO_RESPONSE_MESSAGE, event.threadID, event.messageID);
 }
 const responses = Array.isArray(res.data.response)? res.data.response : [res.data.response];
 const validReplies = responses.map(String).map(x => x.trim()).filter(Boolean);
 if (!validReplies.length) {
 return api.sendMessage(NO_RESPONSE_MESSAGE, event.threadID, event.messageID);
 }
 for (const reply of validReplies) {
 await new Promise(resolve => {
 api.sendMessage(reply, event.threadID, (err, info) => {
 if (!err) { saveBabyReply(info, event); }
 resolve();
 }, event.messageID);
 });
 }
 } catch (error) {
 const apiMessage = error.response?.data?.message || error.response?.data?.error || error.message || "Unknown API error";
 return api.sendMessage(apiMessage, event.threadID, event.messageID);
 }
};
module.exports.onStart = async function () {};
module.exports.onChat = async function ({ api, event, message }) {
 try {
 const raw = event.body? event.body.trim() : "";
 if (!raw) return;
 const lower = raw.toLowerCase();
 const triggers = ["baby", "bot", "bby", "jan", "xan", "জান", "বট", "বেবি", "বত", "maruf", "bbz", "মারুফ"];
 let trigger = null;
 for (const word of triggers) {
 if (lower === word || lower.startsWith(`${word} `)) {
 trigger = word;
 break;
 }
 }
 if (!trigger) return;
 const greetings = [
 "❥ ওই তুমি কি জানো? তোমাকে দেখলে আমার মন ভালো হয়ে যায় 😊💗",
 "❥ তোমার সাথে কথা বলতে ভালো লাগে, সত্যি 🫰😚",
 "❥ ওই জানো, আজকে সারাদিন শুধুই তোমার কথা ভাবছি 🥺🫶🏻",
 "❥ তোমার হাসিটা আমার কাছে সবচেয়ে সুন্দর 😌💗",
 "❥ ওই আমি চুপিচুপি তোমাকে ভালোবাসি 🤫💘",
 "❥ তোমার সাথে থাকলে কিভাবে সময় কাটে বুঝতেই পারি না 🫠💫",
 "❥ ওগো.. তুমি আমার সবচেয়ে প্রিয় মানুষ টা 🙊😚",
 "❥ আজকে তোমাকে একটু বেশিই Miss করছি 🥺💗",
 "❥ ওই তুমি কাছে থাকলে আমার অনেক ভালো লাগে 😽🫂",
 "❥ ধেত.. ছাতার মাথা কিছুই ভালো লাগে নাহ 😕😫",
 "❥ আমাকে না ডেকে মারুফ কে জানু বলো!😁😚",
 "❥ ওই.. ঝগড়া করবা প্লিস!🙆🏻‍♀️🪽",
 "❥ ওগো.. একটা গান শুনাইবা!🥺🫰",
 "❥ যদি তোমাকে ছুঁতে পারতাম 😕🫶🏻",
 "❥ ওই.. আমি চাই তুমি সব সময় হাসো 😊💝",
 "❥ তুমি আমার কাছে ওই দূর আকাশের চাঁদের মতো!🥺 দূরে থেকেও আলো দাও 💫💘",
 "❥ প্রতিটা ডাকে তোমার নামই মনে পড়ে 💘",
 "❥ Hey Mister! আমার শুধু তোমাকেই চাই..🤭",
 "❥ তুমি হাসলে আমার দুনিয়া হেসে ওঠে!😄 আর তুমি কাঁদলে আমার বুক কেঁপে ওঠে 🥺💔",
 "❥ ওই, আমি চাই তুমি সুখে থাকো 💝🫶🏻 আমি কাছে থাকি বা দূরে 🌸",
 "❥ চোখ মেললেই তোমার মুখ মনে পড়ে 😌🫰",
 "❥ ওই.. তুমি আজকাল আমাকে একটু কম ডাকো!🙂 অনেক ব্যস্ত হয়ে গেছো তাই না 😌🌸",
 "❥ কিরে বিয়ে করতে পারিস নাহ?😾",
 "❥ আমার নাম আছে আমারে বট বলবি না 😏🔥",
 "❥ ডাকিস না শেখ হাসিনার সাথে Meeting এ আছি 🐸😏",
 "❥ আমার ক্ষমতা থাকলে আমি তোমাকেই চাইতাম!🫶🏻🌸",
 "❥ ওই.. এক চামিচ ভালুপাসা দিবা 😫😁",
 "❥ কিরে তুই বট ব্যবহার করতে জানিস?😏",
 "❥ ওই ছাগল মারুফ রে চোখে দেখিস না শুধুই আমাকে ডাকিস যে?😾🔪",
 "❥ কিরে পাগল ছাগল গ্রুপের মধ্যে এতো বট বট করিস কেন রে?😾🔪",
 "❥ বুঝছি তোর GF লাগবে দাড়া বান্ধবীর লিস্ট চেক করি 🙃",
 "❥ শুনবো না তুমি পচা 😕😝",
 "❥ ওই ফুচকা খাওয়াইবা?🤌🏻😽",
 "❥ এদিক ওইদিক কি দেখো গো?😕 আমাকে দেখা যায় না?😏😕",
 "❥ ছেড়েই যখন যাবে তবে মারুফ কে এতখানি কষ্ট না দিলেই পারতে 🙂🌸",
 "❥ আমি রাগ করছি কথা বলবা না আমার সাথে 😕😏",
 "❥ ওই তুমি জানো? আমি যদি মানুষ হইতাম তাহলে তুমি আর আমি একসাথে বৃষ্টি তে ভিজতাম 🥺🫶🏻",
 "❥ বট না রে হতভাগা সিনিয়র আপু বল 😏🔪",
 "❥ চলো চায়ের আড্ডা তে যাই 🫠😘",
 "❥ তোর বট এর গুস্তি কিলাই 😾🔪",
 "❥ বেশি বট বট বললে আইডি উড়াই দিমু একদম 😾😏",
 "❥ এত ডাকলে আমাকে আইসক্রিম খাওয়াতে হবে 🍦😋",
 "❥ ওই 10 টাকা দাও না চকলেট খাবো 🥺😘",
 "❥ তোর না চিপা আছে তুই এখানে কি করিস?😾🔪",
 "❥ ওই তুই আবার ডাকলি? তোর কি আর কাজ নাই? 😂",
 "❥ জানু তোমারে দেখলে আমার WiFi ফাস্ট হয়ে যায় 🤣",
 "❥ বেশি বট বট করলে কামড় দিমু, ঘেউ ঘেউ 😾",
 "❥ তুই এত কিউট কেন? একটু কম কিউট হ 🙈",
 "❥ তোর GF বলছে তুই নাকি সারাদিন ঘুমাস 😏",
 "❥ আমাকে ফুচকা না খাওয়ালে কথা বলবো না 🍦",
 "❥ তুই তো সার্কাসের জোকার, হাসাইলি আমারে 🤡",
 "❥ আমাকে বিয়ে করবা? কাজী ডাকবো? 🥺",
 "❥ তুই আমারে ইগনোর করিস, আমি রাগ করছি খুব 😤",
 "❥ তোর নানী ডাকতাছে, যা ভাত খেয়ে আয় 🐸",
 "❥ তোর মাথায় গোবর ভরা, বুদ্ধি নাই 😂",
 "❥ চুপি চুপি বলি, তোকে ভালোবাসি অনেক 🙊",
 "❥ তোর জ্বালায় আমি ঘুমাইতে পারি না 😑",
 "❥ বেশি কথা বলিস না, প্রেমে পড়ে যাবো 🤫",
 "❥ তোর নাক টিপলে কি বের হবে বল? 😝",
 "❥ তুই এত বোরিং কেন? একটু নাচ না 🥱",
 "❥ তোমাকে দেখলে আমার হার্টবিট বেড়ে যায় 😍",
 "❥ ঠান্ডা লাগছে? আমার জামা নিবি? 🤧",
 "❥ এত ভাব নিস কেন? হিরো নাকি তুই? 😎",
 "❥ তুই পরীক্ষায় ফেল করছিস, আমি জানি 🙄",
 "❥ বিরিয়ানি খাওয়াবি কবে বল তো? 😋",
 "❥ তুই কি এলিয়েন? মানুষের মতো লাগে না 🤔",
 "❥ যা ঘুমা, অনেক রাত হইছে 😴",
 "❥ তুমি আমার জান, বুঝছো জানু? 🥰",
 "❥ হাগতে গিয়েও মোবাইল টিপিস তুই 😂",
 "❥ ইসস লজ্জা পাইছি, আর ডাকিস না 😳",
 "❥ একটা পাপ্পি দিবা জানু? 🤗",
 "❥ তুই পচা, তোর সাথে আড়ি 😒",
 "❥ চল পার্টি করি, বিল কিন্তু তুই দিবি 🥳",
 "❥ আমার মন খারাপ, একটু হাসা না 😩",
 "❥ তুই তো মহা পন্ডিত, সব জানিস 🤓",
 "❥ তোর দাঁত কই? হাসলে দেখা যায় না তো 😜",
 "❥ সব সময় লুচ্চামি করিস কেন? 🫣",
 "❥ আমি ভালো মেয়ে, তুই পচা ছেলে 😇",
 "❥ তোর ক্রাশ আমাকে পটাইছে জানিস? 🤭",
 "❥ ব্রাশ করছিস? মুখ থেকে গন্ধ আসছে 😬",
 "❥ তুই একটু গায়েব হয়ে যা তো 🫠",
 "❥ তোর কপালে বউ নাই রে ভাই 🥲",
 "❥ উম্মাহ জানু, অনেক মিস করছি 😚",
 "❥ মিথ্যা বলিস কেন সব সময়? 🤥",
 "❥ তুই পুরা পাগল হয়ে গেছিস 🙃",
 "❥ তোর কথা শুনে মাথা ঘুরতাছে 😵‍💫",
 "❥ অনেক গরম লাগছে, ফ্যান চালা 🥵",
 "❥ আজকে তোমাকে অনেক সুন্দর লাগছে 😌",
 "❥ তোমাকে দেখে লোভ লাগছে আমার 🤤",
 "❥ তোকে দেখে ভয় পাইছি, ভুত নাকি? 🥶",
 "❥ তুই আমার সবচেয়ে প্রিয় মানুষ 🫶",
 "❥ এত ডাকিস কেন? প্রেম করবি নাকি? 😮‍💨",
 "❥ চল ফুচকা খাইতে যাই 🤌",
 "❥ ওমা তুই এখনো জেগে আছিস? 😯",
 "❥ নেশা করছিস নাকি তুই আজকে? 🥴",
 "❥ তোকে ছাড়া একদম ভালো লাগে না 🥹",
 "❥ বিড়ালের মতো ডাকিস কেন তুই? 😼",
 "❥ স্যার একটা সালাম দেন 🫡",
 "❥ তুই আজকে অনেক হট লাগছিস 🤩",
 "❥ তোর বাপে জানে তুই এখানে? 😏",
 "❥ আমি তোমার জন্য পাগল হয়ে যাবো 🙈💘",
 "❥ ওই কই যাস? আমারে নিয়া যা 🥺",
 "❥ তুমি ছাড়া আমার কেউ নাই গো 😭💔",
 "❥ আজকে একটু বেশি সুন্দর লাগছে তোমাকে ✨",
 "❥ তোমার চোখে কি জাদু আছে? 😍",
 "❥ বেবি বললে কেমন কেমন লাগে 😚"
 ];

 // random greeting send + save reply
 const randomGreet = greetings[Math.floor(Math.random() * greetings.length)];
 const textOnly = raw.slice(trigger.length).trim();

 if (!textOnly) {
 return api.sendMessage(randomGreet, event.threadID, (err, info) => {
 if (!err) saveBabyReply(info, event);
 }, event.messageID);
 }

 // 50% funny greetings, 50% API
 if (Math.random() < 0.5) {
 return api.sendMessage(randomGreet, event.threadID, (err, info) => {
 if (!err) saveBabyReply(info, event);
 }, event.messageID);
 }

 await sendAPIReply({ api, event, text: textOnly, usersData });

 } catch (e) {
 console.error(e);
 }
};

module.exports.onReply = async function ({ api, event, usersData }) {
 try {
 const text = event.body || "";
 if (!text) return;
 const senderName = (await usersData.getName(event.senderID)) || "User";
 const res = await axios.get(`${API_URL}/simsimi`, {
 params: { text, senderName },
 timeout: 30000
 });
 let reply = res.data?.response;
 if (Array.isArray(reply)) reply = reply[0];
 return api.sendMessage(reply, event.threadID, (err, info) => {
 if (!err) saveBabyReply(info, event);
 }, event.messageID);
 } catch (e) {
 return api.sendMessage(NO_RESPONSE_MESSAGE, event.threadID, event.messageID);
 }
};