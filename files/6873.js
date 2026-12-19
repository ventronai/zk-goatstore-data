// code from goatstore
// api: https://store.agi.bd
module.exports = {
  config: {
    name: "autoreply",
    version: "1.0",
    author: "Rayhan Edit",
    category: "auto",
  },
  onChat: async function({ api, event }) {
    const msg = event.body?.toLowerCase() || "";

    const replies = {
      "hi": "Hello Jan! 🫰 কেমন আছো?",
      "hello": "Hi! 👋 বলো কি লাগবে?",
      "hlw": "Hlw! 😍",
      "kire": "Kire ki khobor? 😎",
      "কিরে": "কিরে বল! 😼",
      "ভালো": "আলহামদুলিল্লাহ ভালো আছি! তুমি?",
      "bhalo": "Alhamdulillah bhalo! ❤️",
      "bot": "হ্যাঁ বস ডাকছো? আমি আছি! 👑",
      "বট": "হ্যাঁ জান বলো! 🌸",
      "jui": "জুঁই আপু এখন ব্যস্ত আছে! 🌸",
      "rayhan": "বস রায়হান বিজি আছে! 👑",
      "sabbir": "Sabbir ভাই আসবে একটু পর! 💙",
      "assalamu alaikum": "Walaikum Assalam! 🕌",
      "আসসালামু আলাইকুম": "ওয়ালাইকুম আসসালাম! 🤲",
      "bye": "Bye! আবার আইসো! 👋",
      "love you": "Love you too Jan! 🥰",
      "miss you": "Miss you too! 🥺❤️",
      "haha": "হাসো কেন? আমিও হাসি 😂",
      "😂": "😂😂😂",
      "❤️": "❤️🫰",
    };

    for (let key in replies) {
      if (msg.includes(key)) {
        return api.sendMessage(replies[key], event.threadID, event.messageID);
      }
    }
  },
  onStart: async function() {}
};