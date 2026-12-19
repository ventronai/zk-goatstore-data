// code from goatstore
// api: https://store.agi.bd
module.exports = {
  config: {
    name: "ssk",
    version: "2.1.0",
    author: "Goat Bot V2",
    countDown: 10,
    role: 2,
    shortDescription: {
      en: "Send romantic messages to a mentioned person"
    },
    longDescription: {
      en: "Sends a series of romantic messages to the mentioned person."
    },
    category: "love",
    guide: {
      en: "{pn} @mention"
    }
  },

  onStart: async function ({ api, event }) {
    const { threadID, mentions } = event;

    // ───────────── Mention Check ─────────────
    const mentionID = Object.keys(mentions || {})[0];

    if (!mentionID) {
      return api.sendMessage(
        "💚 যাকে ভালোবাসেন তাকে অবশ্যই @mention করতে হবে।",
        threadID
      );
    }

    const name = mentions[mentionID];

    const mentionData = [
      {
        id: mentionID,
        tag: name
      }
    ];

    // ───────────── Message List ─────────────
    const messages = [
      {
        time: 0,
        text: "তোমাকে দেখলেই আমার মনটা ভালো হয়ে যায়। 🥰❤️"
      },
      {
        time: 5000,
        text: "তুমি আমার কাছে সত্যিই অনেক স্পেশাল। 💖"
      },
      {
        time: 10000,
        text: "তোমার হাসিটা আমার খুব ভালো লাগে। 😊❤️"
      },
      {
        time: 15000,
        text: "তোমার সাথে কথা বললেই সময় কীভাবে চলে যায় বুঝতেই পারি না। 🥹"
      },
      {
        time: 20000,
        text: "তোমাকে হারানোর কথা ভাবলেই মনটা খারাপ হয়ে যায়। 💔"
      },
      {
        time: 25000,
        text: "তাই সময় থাকতে ভালোবাসার মানুষকে আপন করে নিতে হয়। ❤️"
      },
      {
        time: 30000,
        text: "তুমি পাশে থাকলে সবকিছুই যেন সুন্দর লাগে। 🫶"
      },
      {
        time: 35000,
        text: "তোমার একটা মেসেজের অপেক্ষায় অনেকক্ষণ বসে থাকতে পারি। 📱❤️"
      },
      {
        time: 40000,
        text: "তোমার সাথে কাটানো ছোট ছোট মুহূর্তগুলোও আমার কাছে অনেক মূল্যবান। 🥰"
      },
      {
        time: 45000,
        text: "তুমি আমার জীবনের সুন্দর একটা অধ্যায়। ❤️"
      },
      {
        time: 50000,
        text: "তোমাকে যতটা ভালোবাসি, সেটা কথায় প্রকাশ করা কঠিন। 🥹❤️"
      },
      {
        time: 55000,
        text: "তুমি শুধু আমার প্রিয় মানুষ নও, তুমি আমার শান্তি। 🫶"
      },
      {
        time: 60000,
        text: "সবশেষে শুধু একটা কথাই বলবো—তোমাকে অনেক ভালোবাসি। ❤️🥰"
      },
      {
        time: 65000,
        text: "আমার সাথে সবসময় এভাবেই থেকো। 🥹🫶"
      },
      {
        time: 70000,
        text: "তোমাকে নিয়ে আমার অনেক স্বপ্ন আছে। ❤️"
      },
      {
        time: 75000,
        text: "জীবনের শেষ দিন পর্যন্ত তোমাকে পাশে চাই। 🥰❤️"
      },
      {
        time: 80000,
        text: "তুমি থাকলেই আমার পৃথিবীটা পূর্ণ মনে হয়। 🌸❤️"
      },
      {
        time: 85000,
        text: "তোমার জন্য আমার ভালোবাসা সবসময় একই থাকবে। 🫶❤️"
      },
      {
        time: 90000,
        text: "ভালোবাসি তোমাকে, আজও... আগামীকালও... সবসময়। ❤️🥹"
      },
      {
        time: 95000,
        text: "তুমি আমার খুব আপন একজন। কখনো দূরে যেও না। 💔❤️"
      },
      {
        time: 100000,
        text: "তোমার হাসি সবসময় এমনই সুন্দর থাকুক। 😊❤️"
      },
      {
        time: 105000,
        text: "তোমার সাথে সারাজীবন গল্প করতে চাই। 🥰"
      },
      {
        time: 110000,
        text: "তোমাকে নিয়ে আমার এই ভালোবাসা কখনো শেষ হবে না। ❤️"
      },
      {
        time: 115000,
        text: "তুমি আমার কাছে সবসময়ই অনেক বেশি গুরুত্বপূর্ণ। 🫶"
      },
      {
        time: 120000,
        text: "শেষ একটা কথা—নিজের যত্ন নিও, আর আমাকে ভুলে যেও না। 🥹❤️"
      },
      {
        time: 125000,
        text: "ভালোবাসা রইলো তোমার জন্য। ❤️🌸"
      }
    ];

    // ───────────── Send Messages ─────────────
    for (const msg of messages) {
      setTimeout(() => {
        api.sendMessage(
          {
            body: `${msg.text}\n\n💌 ${name}`,
            mentions: mentionData
          },
          threadID
        );
      }, msg.time);
    }

    // ───────────── Start Message ─────────────
    return api.sendMessage(
      {
        body: `💖 ${name}-এর জন্য ভালোবাসার মেসেজ শুরু হলো... 🥰`,
        mentions: mentionData
      },
      threadID
    );
  }
};
