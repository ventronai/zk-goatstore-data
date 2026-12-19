// code from goatstore
// api: https://store.agi.bd
module.exports = {
 config: {
 name: "daily",
 aliases: ["day", "quote"],
 version: "1.0",
 author: "Sakib",
 countDown: 5,
 role: 0,
 shortDescription: "Send a random daily message",
 longDescription: "Send a random motivational message",
 category: "fun",
 guide: "{pn}"
 },

 onStart: async function ({ api, event, message }) {
 const messages = [
 "🌸 আজকের দিনটা তোমার জন্য সুন্দর হোক।",
 "✨ ছোট ছোট চেষ্টা থেকেই বড় সাফল্য আসে।",
 "💫 নিজের উপর বিশ্বাস রাখো, তুমি পারবে।",
 "🌿 ধৈর্য ধরো, ভালো সময় আসবেই।",
 "🔥 হাল ছেড়ো না—তোমার গল্প এখনো শেষ হয়নি।",
 "🖤 চুপচাপ নিজের লক্ষ্যের দিকে এগিয়ে যাও।",
 "🌈 খারাপ দিন মানেই খারাপ জীবন নয়।",
 "🚀 আজকের পরিশ্রমই আগামীকালের ফলাফল।",
 "👑 নিজের জীবনের গল্পের নায়ক নিজেই হও।",
 "💖 হাসতে থাকো, সুন্দর কিছু অপেক্ষা করছে।"
 ];

 const random =
 messages[Math.floor(Math.random() * messages.length)];

 await message.reply(
 `╭─────── ✦ ───────╮\n` +
 ` 🌟 DAILY 🌟\n` +
 `╰─────── ✦ ───────╯\n\n` +
 `${random}\n\n` +
 `🌷 Have a beautiful day!`
 );
 }
};