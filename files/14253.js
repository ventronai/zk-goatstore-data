// code from goatstore
// api: https://store.agi.bd
module.exports = {
 config: {
 name: "mention",
 version: "3.3",
 author: "〲MAMUNツ࿐",
 countDown: 5,
 role: 2,
 shortDescription: "Auto mention spam",
 longDescription: "Reply করে mention spam করে",
 category: "fun",
 guide: {
 en: "{pn} 5"
 }
 },

 onStart: async function ({ api, event, args }) {
 try {
 if (!event.messageReply) {
 return api.sendMessage("❌ | কারো মেসেজের রিপ্লাই দাও।", event.threadID, event.messageID);
 }

 let amount = parseInt(args[0]);
 if (isNaN(amount) || amount < 1) amount = 5;
 if (amount > 25) amount = 25;

 const uid = event.messageReply.senderID;
 let name = "User";

 try {
 const info = await api.getUserInfo(uid);
 name = info[uid]?.name || "User";
 } catch (e) {}

 // EryXenX fca এর জন্য @ সহ tag
 const tagName = `@${name}`;

 api.sendMessage(`⏳ | ${name} কে ${amount} বার মেনশন শুরু করছি...`, event.threadID, event.messageID);

 for (let i = 0; i < amount; i++) {
 try {
 await api.sendMessage({
 body: tagName,
 mentions: [{
 id: uid,
 tag: tagName,
 fromIndex: 0
 }]
 }, event.threadID);

 // delay (humanizer এর সাথে মিল রেখে)
 await new Promise(r => setTimeout(r, 1500));
 } catch (err) {
 console.log("Mention send error:", err.message || err);
 }
 }

 api.sendMessage(`✅ | ${amount} টা মেনশন সম্পন্ন!`, event.threadID);

 } catch (e) {
 console.log(e);
 api.sendMessage("❌ | Error হয়েছে।", event.threadID, event.messageID);
 }
 }
};