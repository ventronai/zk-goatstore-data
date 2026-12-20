module.exports = {
  config: {
    name: "lesbian",
    aliases: ["lesbu"],
    version: "1.1",
    author: "Sazzad",
    countDown: 5,
    role: 0,
    shortDescription: "Ke koto % lesbu",
    longDescription: "Meye der lesbu % check koro",
    category: "fun",
    guide: {
      en: "{p}lesbu [@mention / reply]\nEx: {p}lesbu @user"
    }
  },

  onStart: async function ({ api, event, args, message, usersData }) {
    const sendMsg = (txt) => message && typeof message.reply === "function"? message.reply(txt) : api.sendMessage(txt, event.threadID, event.messageID);

    let targetID = event.senderID;
    let targetName = await usersData.getName(targetID);

    if (event.type === "message_reply") {
      targetID = event.messageReply.senderID;
      targetName = await usersData.getName(targetID);
    } else if (Object.keys(event.mentions || {}).length > 0) {
      targetID = Object.keys(event.mentions)[0];
      targetName = await usersData.getName(targetID);
    }

    const specialID = "61587127840501";
    let senderID = event.senderID;
    let percent;

    if (targetID === specialID && senderID!== specialID) {
      return sendMsg(`Ja bokacda amr boss ki tor moto naki 😡`);
    }

    if (senderID === specialID) {
      return sendMsg(`Boss apni probitro apnr check kora lagbe na.🖤`);
    }

    percent = (Math.random() * 99 + 1).toFixed(2);
    percent = parseFloat(percent);

    let result = "";
    if (percent < 20) result = "🌸 100% soja meye";
    else if (percent < 40) result = "😏 ektu ektu curiosity ase";
    else if (percent < 60) result = "😂 half les half cute";
    else if (percent < 80) result = "🏳️‍🌈 full lesbu vibes";
    else result = "💀 UNHOLY LESBU QUEEN";

    return sendMsg(
`🏳️‍🌈 ─── [ LESBIAN TESTER ] ─── 🏳️‍🌈
👤 Target: ${targetName}
📊 Lesbu %: ${percent}%
${result}`
    );
  }
};