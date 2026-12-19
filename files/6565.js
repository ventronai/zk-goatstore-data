// code from goatstore
// api: https://store.agi.bd
module.exports = {
 config: {
 name: "autoreact",
 aliases: ["ar"],
 version: "1.1",
 author: "—͞𝐏ʀɪᴍᴇ́",
 countDown: 5,
 role: 2,
 description: {
 en: "autoreact toggle"
 },
 category: "owner",
 guide: {
 en: "{pn} [on/off]"
 }
 },

 onStart: async function ({ api, event, args }) {
 const { threadID, messageID } = event;
 global.__autoReactStatus??= {};
 if (global.__autoReactStatus[threadID] === undefined) global.__autoReactStatus[threadID] = false;

 const cmd = args[0]?.toLowerCase();
 if (cmd === "on") {
 global.__autoReactStatus[threadID] = true;
 return api.sendMessage("◈ 𝙰𝚞𝚝𝚘𝚁𝚎𝚊𝚌𝚝 𝙾𝙽 ✅\n◈ 𝙱𝚘𝚝 𝚎𝚔𝚑𝚘𝚗 𝚜𝚘𝚋 𝚖𝚜𝚐 𝚎 𝚛𝚎𝚊𝚌𝚝 𝚍𝚒𝚋𝚎", threadID, messageID);
 } else if (cmd === "off") {
 global.__autoReactStatus[threadID] = false;
 return api.sendMessage("◈ 𝙰𝚞𝚝𝚘𝚁𝚎𝚊𝚌𝚝 𝙾𝙵𝙵 ❌\n◈ 𝙱𝚘𝚝 𝚊𝚛 𝚛𝚎𝚊𝚌𝚝 𝚍𝚒𝚋𝚎 𝚗𝚊", threadID, messageID);
 } else {
 return api.sendMessage("◈ 𝚄𝚜𝚊𝚐𝚎: autoreact on/off", threadID, messageID);
 }
 },

 onChat: async function ({ api, event }) {
 const { messageID, senderID, threadID } = event;
 if (!messageID) return;
 if (senderID === api.getCurrentUserID()) return;

 global.__autoReactStatus??= {};
 if (global.__autoReactStatus[threadID] === undefined) global.__autoReactStatus[threadID] = false;
 if (!global.__autoReactStatus[threadID]) return;

 const reacts = ["😚","😙","😘","🥰","😍","🤩","🥳","🫠","👻","☃️","⛄","😻","😽","🙀","🙊","💫","✨","💥","🔥","🎉","🎊","❤️","🧡","💛","💚","🩵","💙","💜","🤍","🩷","💝","💖","💗","💓","💞","💕","❤️‍🩹","❤️‍🔥","💦","👏🏻","🫶🏻","👊🏻","✊🏻","👌🏻","🤙🏻","✌🏻","🤟🏻","🤞🏻","🫰🏻","🤦🏻‍♀️","🤷🏻‍♀️","🙅🏻‍♀️","🙆🏻‍♀️","🙎🏻‍♀️","🧟‍♀️","💐","🌹","🥀","🌺","🌷","🪷","🌸","💮","🏵️","🪻","🌻","🌼","🍂","🍁","🍄","🌾","🌱","🌿","🍃","☘️","🍀","🪴","🌈","🌀","🐍","🐸","🦎","🦖","🐣","🐥","🦜","🕊️","🦋","🐾","🍒","🥂","🔪","🎀","🎁","🎗️","🥇","💸","👑"];
 const react = reacts[Math.floor(Math.random() * reacts.length)];
 api.setMessageReaction(react, messageID);
 }
};