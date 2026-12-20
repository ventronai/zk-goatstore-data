// code from goatstore
// api: https://store.agi.bd
module.exports = {
  config: {
    name: "uid",
    version: "1.0",
    author: "𝐑𝐀𝐘𝐇𝐀𝐍-𝐒𝐀𝐁𝐁𝐈𝐑",
    role: 0,
    category: "utility"
  },
  onStart: async function ({ api, event, args }) {
    const uid = event.senderID;
    let targetID = uid;

    // যদি কাউকে রিপ্লাই দাও, তার UID দেখাবে
    if (event.type === "message_reply") {
      targetID = event.messageReply.senderID;
    }
    // যদি মেনশন করো
    else if (Object.keys(event.mentions).length > 0) {
      targetID = Object.keys(event.mentions)[0];
    }
    // যদি গ্রুপ ID লাগে
    else if (args[0] === "box" || args[0] === "group") {
      return api.sendMessage(`📦 Group UID / গ্রুপ আইডি:\n${event.threadID}`, event.threadID, event.messageID);
    }

    return api.sendMessage(
      `👑 Your UID / তোমার আইডি:\n${targetID}\n\n💡 এটা কপি করে botLogger এ বসাও বস\n👑 𝐑𝐀𝐘𝐇𝐀𝐍-𝐒𝐀𝐁𝐁𝐈𝐑`,
      event.threadID, event.messageID
    );
  }
};