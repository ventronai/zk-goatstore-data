// code from goatstore
// api: https://store.agi.bd
module.exports = {
  config: {
    name: "antileave",
    version: "3.2",
    author: "Mûñtåsîr Asif",
    category: "events"
  },

  onStart: async ({ api, event, usersData, message }) => {
    if (event.logMessageType !== "log:unsubscribe") return;

    const { threadID, logMessageData, author } = event;
    const leftID = logMessageData.leftParticipantFbId;

    // নিজে leave করলে শুধু roast message যাবে
    if (leftID !== author) return;

    try {
      const userName = await usersData.getName(leftID);

      let groupName = "Our Group";

      try {
        const threadInfo = await api.getThreadInfo(threadID);
        groupName = threadInfo.threadName || "Our Group";
      } catch (e) {}

      const boldMap = {
        A:"𝗔",B:"𝗕",C:"𝗖",D:"𝗗",E:"𝗘",F:"𝗙",G:"𝗚",H:"𝗛",I:"𝗜",J:"𝗝",
        K:"𝗞",L:"𝗟",M:"𝗠",N:"𝗡",O:"𝗢",P:"𝗣",Q:"𝗤",R:"𝗥",S:"𝗦",T:"𝗧",
        U:"𝗨",V:"𝗩",W:"𝗪",X:"𝗫",Y:"𝗬",Z:"𝗭",
        a:"𝗮",b:"𝗯",c:"𝗰",d:"𝗱",e:"𝗲",f:"𝗳",g:"𝗴",h:"𝗵",i:"𝗶",j:"𝗷",
        k:"𝗸",l:"𝗹",m:"𝗺",n:"𝗻",o:"𝗼",p:"𝗽",q:"𝗾",r:"𝗿",s:"𝘀",t:"𝘁",
        u:"𝘂",v:"𝘃",w:"𝘄",x:"𝘅",y:"𝘆",z:"𝘇"
      };

      const boldName = userName
        .split("")
        .map(c => boldMap[c] || c)
        .join("");

      await message.send({
        body:
`🚨 𝗟𝗘𝗔𝗩𝗘 𝗔𝗟𝗘𝗥𝗧 🚨

😂 ${boldName} 𝗵𝗮𝘀 𝗹𝗲𝗳𝘁!

🏠 𝗚𝗿𝗼𝘂𝗽: ${groupName}

📢 Breaking News:
একজন VIP ভাব নিয়ে বের হয়ে গেল! 😭

🤣 ${boldName}, 
তুই ভাবছিস group তোর জন্য কাঁদবে?
🥲 Sorry bro... শুধু ২ সেকেন্ড নীরবতা পালন করছি! 

🗿 Members:
"কে গেল?"
"ওহ... ${boldName}!"
"আচ্ছা চল, chat চালাও." 😭😂

🚪 Door খুলে দেওয়া হয়েছে...
👋 Exit সফল!
🧠 Drama level: 100%
😂 Importance level: 0%

━━━━━━━━━━━━━━━━━━
👑 𝗕𝘆: Mûñtåsîr Asif
💀 𝗔𝗻𝘁𝗶𝗟𝗲𝗮𝘃𝗲 𝗦𝘆𝘀𝘁𝗲𝗺`
      });

    } catch (err) {
      console.log("AntiLeave Error:", err);
    }
  }
};
