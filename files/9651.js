// code from goatstore
// api: https://store.agi.bd
module.exports = {
  config: {
    name: "idea",
    version: "3.0.0",
    author: "Robin Ali",
    countDown: 10,
    role: 0,
    shortDescription: "বন্ধুকে ধারাবাহিকভাবে উপদেশ পাঠায়",
    longDescription: "একজন মেম্বারকে mention করে ধারাবাহিকভাবে উপদেশ/আইডিয়া পাঠায়।",
    category: "utility",
    guide: {
      en: "{pn} @mention"
    }
  },

  onStart: async function ({ api, event }) {
    try {
      const threadID = event.threadID;
      const mentions = event.mentions || {};

      // Mention করা হয়নি
      const ids = Object.keys(mentions);

      if (ids.length === 0) {
        return api.sendMessage(
          "❌ একজনকে অবশ্যই @mention করতে হবে।\n\nউদাহরণ:\n/idea @Robin",
          threadID
        );
      }

      // প্রথম mention নেওয়া হবে
      const targetID = ids[0];

      // Mention থেকে নাম নেওয়া
      let name = mentions[targetID];

      // কিছু version-এ mentions-এর value অন্যভাবে আসতে পারে
      if (!name || typeof name !== "string") {
        name = "বন্ধু";
      }

      // শুরুতে message
      await api.sendMessage(
        `📚 ${name}, তোমাকে কিছু উপদেশ দেওয়া হবে।\nমেনে চললে জীবনে অনেক উন্নতি করতে পারবে। 🙂`,
        threadID
      );

      const messages = [
        "বিপদ-আপদের সময় দুনিয়ার সকল দরজা বন্ধ হয়ে গেলেও আল্লাহ তায়ালার দরজা সবসময় খোলা থাকে। 🥰",

        "তার জন্য কাঁদো যে তোমার চোখের জল দেখে সেও কেঁদে ফেলে। কিন্তু এমন কারো জন্য কেঁদো না যে তোমার চোখের জল দেখে উপহাস করে। 🐰",

        "সবচেয়ে কঠিন কাজ হচ্ছে নিজেকে চেনা এবং সবচেয়ে সহজ কাজ হচ্ছে অন্যদেরকে উপদেশ দেওয়া। 💔",

        "টেনশন দূর করতে নেশা নয়—ভালো অভ্যাস, ইবাদত ও সুন্দর রুটিন ধরে রাখা কাজে দেয়। 🙂",

        "যা তুমি জানো, তার তুলনায় কম কথা বলা উচিত। 🤟",

        "বন্ধুত্ব হোক কিংবা ভালোবাসা—টিকিয়ে রাখার দায়িত্ব দুজনেরই। 🤝",

        "যদি স্বপ্ন দেখতে পারো, তবে তা বাস্তবায়নও করতে পারবে। ✨",

        "যে তোমাকে আজ অবহেলা করছে—ধৈর্য ধরো, একদিন তোমার মূল্য বুঝবে। ❤️",

        "অন্যকে গালি দেওয়া থেকে বিরত থাকুন। ❤️",

        "আল্লাহর দেখানো পথে চলুন। 🥰",

        "বড়দের সম্মান করতে শিখুন। 😍"
      ];

      // প্রতি ৩ সেকেন্ড পরপর একটি করে message
      let delay = 3000;

      for (const text of messages) {
        setTimeout(async () => {
          try {
            await api.sendMessage(
              {
                body: `${text}\n\n— ${name}`,
                mentions: [
                  {
                    tag: name,
                    id: targetID
                  }
                ]
              },
              threadID
            );
          } catch (err) {
            console.error("Idea message error:", err);
          }
        }, delay);

        delay += 3000;
      }

    } catch (error) {
      console.error("Idea command error:", error);

      return api.sendMessage(
        `❌ idea কমান্ডে সমস্যা হয়েছে।\n\n${error.message || error}`,
        event.threadID
      );
    }
  }
};
