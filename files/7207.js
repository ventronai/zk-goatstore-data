module.exports.config = {
  name: "murgi",
  version: "1.0.0",
  author: "Robin-Ali",
  description: "উল্লেখ করা বন্ধুকে মজার বাংলা খোঁচা দেওয়া",
  category: "fun",
  usages: "/murgi @mention",
  countDown: 3,
  role: 0
};

const roasts = [
  "তুমি তো একেবারে গরম মাথার মুরগি! আগে ঠান্ডা হও, তারপর কুটকুট করো। 😂",
  "এই মুরগি, এত ভাব নিচ্ছো কেন? ডিমও দাও না, আবার হাঁকডাকও কম না! 🐔",
  "তোমার বুদ্ধি কি আজ ছুটিতে গেছে? তোমার কুটকুট শুনে পাড়ার মুরগিরাও লজ্জা পায়। 😆",
  "তুমি এমন এক মুরগি, তোমাকে দেখলে আয়নাও মুখ লুকায়। 😂",
  "মুরগি, আগে নিজের কাজকর্ম ঠিক করো, তারপর অন্যকে জ্ঞান দিতে এসো। 😏",
  "তোমার মাথায় বুদ্ধি ঢোকার রাস্তা আছে, কিন্তু দরজাটা মনে হয় বন্ধ। 🐔",
  "এই মুরগি, এত দৌড়াদৌড়ি কোরো না; শেষে নিজের পালকেই হোঁচট খাবে! 🔥"
];

module.exports.onStart = async function ({ api, event }) {
  const mentions = event.mentions ? Object.keys(event.mentions) : [];
  if (!mentions.length) {
    return api.sendMessage(
      "🐔 কাউকে mention করে ব্যবহার করো:\n/murgi @mention",
      event.threadID,
      event.messageID
    );
  }

  const targetID = mentions[0];
  const targetName = event.mentions[targetID]?.replace(/^@/, "") || "এই মুরগি";
  const roast = roasts[Math.floor(Math.random() * roasts.length)];

  const tag = `@${targetName}`;
  return api.sendMessage(
    {
      body: `${tag}, ${roast}`,
      mentions: [{ tag, id: targetID }]
    },
    event.threadID,
    event.messageID
  );
};
