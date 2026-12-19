// code from goatstore
// api: https://store.agi.bd
module.exports = {
 config: {
 name: "setallnick",
 version: "4.0",
 role: 2,
 author: "𝐌𝐚𝐑𝐮𝐅",
 category: "admin",
 guide: "{pn} <nickname>"
 },

 onStart: async function ({ api, event, args, threadsData }) {
 const nick = args.join(" ");
 if (!nick) return api.sendMessage("𝐏𝐥𝐞𝐚𝐬𝐞 𝐠𝐢𝐯𝐞 𝐚 𝐧𝐢𝐜𝐤𝐧𝐚𝐦𝐞 ✨\n𝐄𝐱: setallnick </> ♡⃝ 💫𝐈𝐬𝐡𝐫𝐚𝐭🌸♡⃝", event.threadID);

 const threads = await threadsData.getAll();
 const botID = api.getCurrentUserID();
 
 let ok = 0;
 for (const t of threads) {
 try {
 await api.changeNickname(nick, t.threadID, botID);
 ok++;
 } catch {}
 }

 return api.sendMessage(
 `✅ 𝐍𝐢𝐜𝐤𝐧𝐚𝐦𝐞 𝐔𝐩𝐝𝐚𝐭𝐞𝐝 🥂\n\n» 𝐍𝐞𝐰 𝐍𝐢𝐜𝐤: ${nick}\n» 𝐓𝐨𝐭𝐚𝐥: ${threads.length}\n» 𝐃𝐨𝐧𝐞: ${ok} 𝐠𝐫𝐨𝐮𝐩𝐬`,
 event.threadID
 );
 }
};