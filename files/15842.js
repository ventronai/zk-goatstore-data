// code from goatstore
// api: https://store.agi.bd
// ===== TTY PATCH =====
if (!process.stderr.clearLine) process.stderr.clearLine = () => {};
if (!process.stderr.cursorTo) process.stderr.cursorTo = () => {};
if (!process.stdout.clearLine) process.stdout.clearLine = () => {};
if (!process.stdout.cursorTo) process.stdout.cursorTo = () => {};
// =====================

module.exports.config = {
  name: "groupemoji",
  aliases: ["emoji", "gemoji"],
  version: "1.0.0",
  author: "RAYHAN",
  countDown: 5,
  role: 1, // 1 = Admin only
  description: {
    en: "Change group emoji",
    bn: "Group er emoji change koro"
  },
  category: "box chat",
  guide: {
    en: " {pn}emoji 😂",
    bn: " {pn}emoji ❤️  - Group er emoji change hobe"
  }
};

module.exports.onStart = async function({ api, event, args, message }) {
  const { threadID, isGroup } = event;
  
  if (!isGroup) return message.reply("❌ Eta sudhu group e kaj korbe");
  
  let newEmoji = args[0];
  if (!newEmoji) return message.reply("❌ Emoji dao: emoji 😂");
  
  // শুধু 1 টা emoji নিবে
  newEmoji = [...newEmoji][0]; 
  
  try {
    await api.changeThreadEmoji(newEmoji, threadID);
    return message.reply(`✅ Group er emoji change hoye gese: ${newEmoji}`);
  } catch (e) {
    console.log(e);
    return message.reply("❌ Change korte pari nai. Bot admin kina check koro");
  }
};