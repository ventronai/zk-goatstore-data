// code from goatstore
// api: https://store.agi.bd

module.exports = {
  config: {
    name: "c",
    aliases: ["clearnick", "resetnick"],
    version: "1.0.0",
    author: "saju_islam",
    countDown: 10,
    role: 1,
    category: "admin",
    guide: {
      en: "Use: {pn} — Clear everyone's nickname in this group."
    }
  },

  onStart: async function ({ api, event, message }) {
    const threadID = event.threadID;

    if (!threadID) {
      return message.reply("❌ Group ID not found.");
    }

    // Get group information
    const getThreadInfo = () =>
      new Promise((resolve, reject) => {
        api.getThreadInfo(threadID, (err, info) => {
          if (err) return reject(err);
          resolve(info);
        });
      });

    // Reset one member's nickname
    const clearNickname = (uid) =>
      new Promise((resolve, reject) => {
        api.changeNickname("", threadID, uid, (err) => {
          if (err) return reject(err);
          resolve();
        });
      });

    const sleep = (ms) =>
      new Promise(resolve => setTimeout(resolve, ms));

    try {
      const info = await getThreadInfo();

      if (!info || !info.participantIDs) {
        return message.reply(
          "❌ Could not get the group member list."
        );
      }

      const members = [...new Set(info.participantIDs.map(String))];

      if (members.length === 0) {
        return message.reply("❌ No group members found.");
      }

      let success = 0;
      let failed = 0;

      await message.reply(
        `⏳ Clearing nicknames...\n👥 Members: ${members.length}`
      );

      for (const uid of members) {
        try {
          await clearNickname(uid);
          success++;
        } catch (err) {
          failed++;
        }

        // Small delay to reduce request bursts
        await sleep(300);
      }

      return message.reply(
        "╭━━━〔 𝐍𝐈𝐂𝐊𝐍𝐀𝐌𝐄 𝐑𝐄𝐒𝐄𝐓 〕━━━╮\n" +
        `│ ✅ Cleared: ${success}\n` +
        `│ ❌ Failed: ${failed}\n` +
        `│ 👥 Total: ${members.length}\n` +
        "╰━━━━━━━━━━━━━━━━━━━━╯"
      );

    } catch (err) {
      return message.reply(
        "❌ Failed to reset nicknames.\n" +
        `Error: ${err.message || err}`
      );
    }
  }
};
