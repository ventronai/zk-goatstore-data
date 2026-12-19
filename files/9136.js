// code from goatstore
// api: https://store.agi.bd
module.exports.config = {
  name: "groupname",
  aliases: ["gname", "setname", "gn"],
  version: "1.0.1",
  author: "RAYHAN",
  countDown: 5,
  role: 1,
  description: { bn: "Group er nam change koro" },
  category: "box chat",
  guide: { bn: " {pn}gname নতুন নাম" }
};

module.exports.onStart = async function({ api, event, args, message }) {
  const { threadID, isGroup } = event;
  if (!isGroup) return message.reply("❌ Eta sudhu group e kaj korbe");
  
  let newName = args.join(" ");
  if (!newName) return message.reply("❌ Nam dao: gname নতুন নাম");
  
  try {
    await api.setTitle(newName, threadID);
    return message.reply(`✅ Group er nam change: 👑 ${newName}`);
  } catch (e) {
    return message.reply("❌ Change korte pari nai. Bot admin kina check koro");
  }
};