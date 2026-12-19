// code from goatstore
// api: https://store.agi.bd
module.exports = {
  config: {
    name: "fyt",
    version: "2.0.0",
    author: "Long LTD → Goat Bot V2",
    countDown: 7,
    role: 0,
    shortDescription: "FYTER command",
    longDescription: "Send a series of messages with delay.",
    category: "wargroup",
    guide: {
      en: "{pn} @mention"
    }
  },

  onStart: async function ({ api, event, args }) {
    const { threadID, messageID, mentions } = event;

    // একজনকে Tag করা বাধ্যতামূলক
    const mentionID = Object.keys(mentions)[0];

    if (!mentionID) {
      return api.sendMessage(
        "❌ একজনকে Tag করে ব্যবহার করুন!\n\nউদাহরণ: fyt @Rakib",
        threadID,
        messageID
      );
    }

    // এখানে তোমার message গুলো রাখবে
    const messages = [
      "73R! 83H4N K4 9HUD4 M4RO9 😝😂❤️",

      "TERY BAJI KE CHUT KISI RANDI MA KA BACHY 😂😈",

      "KI51 RA9D1 M9 K9 BA5H6Y 73R6Y M9 K3 5HU7 LU9 😘🌍😈✨",

      "T3RY AM9 K9 BH9SD9 F9DU 😈💩",

      "HERAA MANDI KE.UALD TERY MA KA 4THA YAR HO MEIN 😂😈💩",

      "BBBBBBBBBBAAAAAAHHHHHHHHHH 😂😂😂❤️❤️❤️",

      "NON STOP FYTER AP KA MAMA KA YAR 😂🌍😘",

      "😈 BHEAN KA LODA 💩",

      "GGGGGGHHHHHAAAAASSSSSHHHHTTTIIII KISI GANDU MA KA BACHY 😈",

      "😂😂😂 TTTTTTEEEEERRRRRRIIIIIIIIIIIII",

      "AAAAAA JAAAA TERYYY BAJI 😆🦋🧸",

      "K4R 9A T6YP3 :-* 😀🦋",

      "TERY BAI KE CHUT 😆😈",

      "TTTTEEEXXXXXIIIII KKKKKKKAAAAAAAA BBBBBAAACCCCHHHAAAAA 😂❤️",

      "TERYYY BABAHIIIII KEEE GANDDD KAAAA SORAKHH 😈😂",

      "BETAAAAAAAAA NIKALLL JAAA 😆😂😈",

      "𝗞𝗜𝗦𝗜𝗜𝗜𝗜𝗜𝗜 𝗕𝗛𝗘𝗔𝗡𝗡𝗡 𝗞𝗔𝗔𝗔𝗔 𝗟𝗢𝗗𝗔𝗔𝗔𝗔 😝👿🥵🤣",

      "//G⃠A⃠N⃠D⃠U⃠U⃠U⃠ K⃠A⃠A⃠ B⃠A⃠C⃠H⃠Y⃠Y⃠Y⃠ 🤣🥱😅",

      "🅃🄴🅁🅈🅈🅈🅈 🄰🄼🄸🄸🄸🄸 🄺🄴🄴🄴 🅑🅡🅐🅩🅔🅡 😝🤣",

      "KISI GANDU MA KA BACHY :-) 🧸😈",

      "😈 BHEAN KA LODA 💩",

      "NON STOP FYTER 😂🌍😘",

      "TERY BAI KE CHUT 😆😈",

      "T3RY AM9 K9 BH9SD9 F9DU 😈💩",

      "AAAAAA JAAAA TERYYY MAAA 😆🦋🧸",

      "BETAAAAAAAAA NIKALLL JAAA 😆😂😈"
    ];

    // প্রতিটি message নির্দিষ্ট delay-তে পাঠাবে
    const delays = [
      0,
      1000,
      2000,
      3000,
      4000,
      5000,
      6000,
      7000,
      8000,
      9000,
      10000,
      12000,
      14000,
      16000,
      18000,
      20000,
      22000,
      25000,
      27000,
      30000,
      34000,
      38000,
      40000,
      43000,
      46000
    ];

    for (let i = 0; i < messages.length; i++) {
      setTimeout(() => {
        api.sendMessage(
          {
            body: messages[i],
            mentions: [
              {
                tag: mentions[mentionID],
                id: mentionID
              }
            ]
          },
          threadID
        );
      }, delays[i] || i * 1000);
    }
  }
};
