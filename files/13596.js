// code from goatstore
// api: https://store.agi.bd
const axios = require("axios");
const sessions = new Map();

module.exports = {
  config: {
    name: "ollforkk",
    aliases: ["allfork", "allforkk", "allrepo"],
    version: "3.1.0",
    author: "saju_islam",
    countDown: 5,
    role: 0,
    shortDescription: {
      en: "Browse public GitHub repositories"
    },
    description: {
      en: "Find GoatBot and Messenger bot repositories and select by number"
    },
    category: "Information",
    guide: {
      en: "{pn} [all/goatbot/messenger]"
    }
  },

  onStart: async function ({ api, event, args }) {
    const { threadID, messageID, senderID } = event;
    const type = (args[0] || "all").toLowerCase();

    const queries = {
      all: "GoatBot OR Goat-Bot OR messenger-chatbot OR facebook-messenger-bot",
      goatbot: "GoatBot OR Goat-Bot",
      messenger: "messenger-chatbot OR facebook-messenger-bot"
    };

    if (!queries[type]) {
      return api.sendMessage(
        "╭━━〔 💗 REPOSITORY SEARCH 💗 〕━━╮\n\n" +
        "♡ ollforkk\n" +
        "♡ ollforkk goatbot\n" +
        "♡ ollforkk messenger\n\n" +
        "╰━━━━━━━━━━━━━━━━━━━━╯",
        threadID,
        messageID
      );
    }

    try {
      const response = await axios.get(
        "https://api.github.com/search/repositories",
        {
          params: {
            q: queries[type] + " fork:true",
            sort: "updated",
            order: "desc",
            per_page: 30
          },
          headers: {
            Accept: "application/vnd.github+json",
            "User-Agent": "Saju-Islam-Messenger-Bot"
          },
          timeout: 20000
        }
      );

      const repos = response.data.items || [];

      if (!repos.length) {
        return api.sendMessage(
          "🥺💔 No public repositories found, bby. Please try again later. 💗",
          threadID,
          messageID
        );
      }

      const sessionKey = `${threadID}_${senderID}`;

      let text =
        "💌 𝙍𝙚𝙥𝙡𝙮 𝙒𝙞𝙩𝙝 𝘼𝙣𝙮 𝙉𝙪𝙢𝙗𝙚𝙧 𝙏𝙤 𝙂𝙚𝙩 𝙔𝙤𝙪𝙧 𝙁𝙖𝙫𝙤𝙪𝙧𝙞𝙩𝙚 𝙊𝙣𝙚! 🫶🏻🥰💞\n\n" +
        "👑 𝙎𝘼𝙅𝙐_𝙄𝙎𝙇𝘼𝙈 | 𝙋𝙐𝘽𝙇𝙄𝘾 𝙍𝙀𝙋𝙊𝙎\n" +
        `🔎 𝘾𝙖𝙩𝙚𝙜𝙤𝙧𝙮: ${type.toUpperCase()}\n` +
        `📚 𝙁𝙤𝙪𝙣𝙙: ${repos.length}\n\n`;

      repos.forEach((repo, index) => {
        text +=
          `【${index + 1}】 ${repo.full_name}\n` +
          `⭐ ${repo.stargazers_count} | 🍴 ${repo.forks_count}\n\n`;
      });

      text +=
        "╰━━━━━━━━━━━━━━━━━━━━╯\n\n" +
        "💌 𝙍𝙚𝙥𝙡𝙮 𝙒𝙞𝙩𝙝 𝘼𝙣𝙮 𝙉𝙪𝙢𝙗𝙚𝙧 𝙏𝙤 𝙂𝙚𝙩 𝙔𝙤𝙪𝙧 𝙁𝙖𝙫𝙤𝙪𝙧𝙞𝙩𝙚 𝙊𝙣𝙚! 🫶🏻🥰💞\n\n" +
        "🌸 𝙋𝙡𝙚𝙖𝙨𝙚 𝙏𝙧𝙮 𝙏𝙤 𝙁𝙞𝙣𝙙 𝙈𝙤𝙧𝙚, 𝘽𝙗𝙮 🥹💖😘\n\n" +
        "🧸💕 𝙎𝙤 𝙈𝙖𝙣𝙮 𝙇𝙤𝙫𝙚𝙡𝙮 𝙍𝙚𝙥𝙤𝙨 𝘼𝙧𝙚 𝙒𝙖𝙞𝙩𝙞𝙣𝙜 𝙁𝙤𝙧 𝙔𝙤𝙪, 𝘽𝙗𝙮! 🌷✨\n\n" +
        "➖➖➖➖➖➖➖➖➖➖➖➖➖➖➖➖➖➖➖➖➖\n\n" +
        "🎀 𝙅𝙪𝙨𝙩 𝙋𝙞𝙘𝙠 𝘼 𝙉𝙪𝙢𝙗𝙚𝙧, 𝘼𝙣𝙙 𝙇𝙚𝙩 𝙏𝙝𝙚 𝙈𝙖𝙜𝙞𝙘 𝘽𝙚𝙜𝙞𝙣! 🦋💗\n\n" +
        "╰┈➤ 💋 𝙇𝙤𝙫𝙚 𝙔𝙤𝙪, 𝘽𝙗𝙮! 😘❤️\n\n" +
        "🔢 Reply to THIS list message with a number, e.g. 3.\n" +
        "🔎 More: ollforkk goatbot | ollforkk messenger";

      return api.sendMessage(
        text,
        threadID,
        (err, info) => {
          if (err || !info) {
            console.error(
              "[ollforkk] Failed to send repository list."
            );
            return;
          }

          sessions.set(sessionKey, {
            repos,
            listMessageID: info.messageID,
            senderID,
            threadID
          });

          // Register reply handler when available in GoatBot v2
          if (
            global.GoatBot &&
            global.GoatBot.onReply &&
            typeof global.GoatBot.onReply.set === "function"
          ) {
            global.GoatBot.onReply.set(info.messageID, {
              commandName: "ollforkk",
              messageID: info.messageID,
              author: senderID,
              threadID
            });
          }
        },
        messageID
      );
    } catch (error) {
      console.error(
        "[ollforkk] GitHub API error:",
        error.response?.data?.message || error.message
      );

      return api.sendMessage(
        "❌ GitHub থেকে repository আনা যায়নি।\n" +
        "নেটওয়ার্ক বা GitHub API rate limit চেক করে পরে চেষ্টা করো। 💗",
        threadID,
        messageID
      );
    }
  },

  onReply: async function ({ api, event }) {
    const {
      threadID,
      messageID,
      senderID,
      body,
      messageReply
    } = event;

    const sessionKey = `${threadID}_${senderID}`;
    const session = sessions.get(sessionKey);

    if (!session || !session.repos) return;

    // Only accept replies to the repository list message
    if (
      !messageReply ||
      messageReply.messageID !== session.listMessageID
    ) {
      return;
    }

    const input = String(body || "").trim();

    if (!/^\d+$/.test(input)) {
      return api.sendMessage(
        "💗 Bby, please reply with a number only. Example: 26 🫶🏻",
        threadID,
        messageID
      );
    }

    const number = Number(input);

    if (number < 1 || number > session.repos.length) {
      return api.sendMessage(
        `🥺 Please choose a number from 1 to ${session.repos.length}, bby. 💕`,
        threadID,
        messageID
      );
    }

    const repo = session.repos[number - 1];

    const result =
      "꧁༺ 💗 𝓢𝓮𝓵𝓮𝓬𝓽𝓮𝓭 𝓡𝓮𝓹𝓸𝓼𝓲𝓽𝓸𝓻𝔂 💗 ༻꧂\n\n" +
      `🔢 𝙉𝙪𝙢𝙗𝙚𝙧: ${number}\n` +
      `📦 𝙉𝙖𝙢𝙚: ${repo.full_name}\n\n` +
      `📝 𝘿𝙚𝙨𝙘𝙧𝙞𝙥𝙩𝙞𝙤𝙣:\n` +
      `${repo.description || "No description available"}\n\n` +
      `⭐ 𝙎𝙩𝙖𝙧𝙨: ${repo.stargazers_count}\n` +
      `🍴 𝙁𝙤𝙧𝙠𝙨: ${repo.forks_count}\n` +
      `🌐 𝙇𝙖𝙣𝙜𝙪𝙖𝙜𝙚: ${repo.language || "Unknown"}\n\n` +
      `💌 𝙔𝙤𝙪𝙧 𝙇𝙞𝙣𝙠, 𝘽𝙗𝙮:\n${repo.html_url}\n\n` +
      "╰┈➤ 💋 𝙀𝙣𝙟𝙤𝙮, 𝙈𝙮 𝙇𝙤𝙫𝙚! 🫶🏻😘❤️";

    return api.sendMessage(
      result,
      threadID,
      messageID
    );
  }
};
