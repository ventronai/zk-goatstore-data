// code from goatstore
// api: https://store.agi.bd
async function formatNick(nick, uid, usersData) {
 try {
 if (nick.includes("{userName}")) nick = nick.replace(/{userName}/gi, await usersData.getName(uid));
 if (nick.includes("{userID}")) nick = nick.replace(/{userID}/gi, uid);
 } catch {}
 return nick;
}

function escapeRegex(str) {
 return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

module.exports = {
 config: {
 name: "setname",
 version: "4.1",
 author: "𝐌𝐚𝐑𝐮𝐅",
 role: 0,
 category: "group",
 guide: "{pn} <name> | reply + {pn} <name> | {pn} @mention <name>"
 },

 onStart: async function ({ api, event, args, message, usersData }) {
 let nick = args.join(" ").trim();
 if (!nick) return message.reply("❌ 𝐍𝐢𝐜𝐤𝐧𝐚𝐦𝐞 𝐝𝐚𝐨 ✨");

 let uids = [];
 const mentions = Object.keys(event.mentions);

 if (event.messageReply) {
 uids = [event.messageReply.senderID];
 } else if (mentions.length > 0) {
 uids = mentions;
 const names = Object.values(event.mentions).map(escapeRegex).join("|");
 if (names) nick = nick.replace(new RegExp(names, "g"), "").trim();
 } else {
 uids = [event.senderID];
 }

 if (!nick) return message.reply("❌ 𝐍𝐚𝐦𝐞 𝐞𝐦𝐩𝐭𝐲!");

 for (const uid of uids) {
 const finalNick = await formatNick(nick, uid, usersData);
 await api.changeNickname(finalNick, event.threadID, uid);
 }

 return message.reply(`✅ 𝐍𝐢𝐜𝐤𝐧𝐚𝐦𝐞 𝐂𝐡𝐚𝐧𝐠𝐞𝐝 🥂\n» ${nick}`);
 }
};