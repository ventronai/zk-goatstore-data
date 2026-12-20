// code from goatstore
// api: https://store.agi.bd

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

module.exports = {
  config: {
    name: "allad",
    aliases: ["addallfriends", "alladd"],
    version: "1.0.0",
    author: "saju_islam",
    countDown: 10,
    role: 1,
    category: "admin",
    guide: {
      en: "{pn} - Show bot friends\nReply YES to confirm adding friends"
    }
  },

  onStart: async function ({ api, event, message }) {
    const { threadID, senderID } = event;

    if (!event.isGroup) {
      return message.reply("❌ এই কমান্ড শুধু Group-এ কাজ করবে।");
    }

    // Check bot group admin
    let info;
    try {
      info = await new Promise((resolve, reject) => {
        api.getThreadInfo(threadID, (err, data) => {
          if (err) return reject(err);
          resolve(data);
        });
      });
    } catch (e) {
      return message.reply("❌ Group info পাওয়া যায়নি।");
    }

    const admins = info.adminIDs || [];
    const isBotAdmin = admins.some(a =>
      String(a.id || a) === String(api.getCurrentUserID())
    );

    if (!isBotAdmin) {
      return message.reply(
        "❌ Bot-কে আগে এই GC-তে Admin কর।"
      );
    }

    // Get bot friends
    let friends;
    try {
      friends = await new Promise((resolve, reject) => {
        api.getFriendsList((err, data) => {
          if (err) return reject(err);
          resolve(data);
        });
      });
    } catch (e) {
      return message.reply(
        "❌ Friends list পাওয়া যায়নি।\n" +
        "তোর FCA getFriendsList support করে কি না চেক কর।"
      );
    }

    if (!Array.isArray(friends) || !friends.length) {
      return message.reply("❌ কোনো Bot Friend পাওয়া যায়নি।");
    }

    const members = new Set(
      (info.participantIDs || []).map(String)
    );

    const targets = friends.filter(f =>
      f && f.userID &&
      !members.has(String(f.userID))
    );

    if (!targets.length) {
      return message.reply(
        "✅ সব Bot Friends আগে থেকেই এই GC-তে আছে।"
      );
    }

    const preview = targets.slice(0, 30).map((f, i) =>
      `${i + 1}. ${f.fullName || f.name || "Unknown"}`
    ).join("\n");

    const listText =
      `👑 𝐒𝐀𝐉𝐔 𝐁𝐎𝐓\n` +
      `━━━━━━━━━━━━━━\n` +
      `👥 Friends to add: ${targets.length}\n\n` +
      `${preview}` +
      (targets.length > 30
        ? `\n...আরও ${targets.length - 30} জন`
        : "") +
      `\n\n⚠️ Add করার আগে Group members-দের সম্মতি নে।` +
      `\n\nReply YES দিলে শুরু হবে।`;

    return message.reply(listText, (err, data) => {
      if (err || !data) return;

      global.GoatBot.onReply = global.GoatBot.onReply || {};

      global.GoatBot.onReply[data.messageID] = {
        commandName: "allad",
        messageID: data.messageID,
        author: senderID,
        threadID,
        targets: targets.map(f => ({
          userID: String(f.userID),
          name: f.fullName || f.name || "Friend"
        }))
      };
    });
  },

  onReply: async function ({ api, event, Reply, message }) {
    if (String(event.senderID) !== String(Reply.author)) {
      return;
    }

    if (String(event.threadID) !== String(Reply.threadID)) {
      return;
    }

    const answer = (event.body || "").trim().toUpperCase();

    delete global.GoatBot.onReply[Reply.messageID];

    if (answer !== "YES") {
      return message.reply("❎ Cancel করা হয়েছে।");
    }

    let info;
    try {
      info = await new Promise((resolve, reject) => {
        api.getThreadInfo(Reply.threadID, (err, data) => {
          if (err) return reject(err);
          resolve(data);
        });
      });
    } catch (e) {
      return message.reply("❌ Group info পাওয়া যায়নি।");
    }

    const admins = info.adminIDs || [];
    const isBotAdmin = admins.some(a =>
      String(a.id || a) === String(api.getCurrentUserID())
    );

    if (!isBotAdmin) {
      return message.reply("❌ Bot আর Group Admin নেই।");
    }

    const members = new Set(
      (info.participantIDs || []).map(String)
    );

    const queue = Reply.targets.filter(f =>
      !members.has(f.userID)
    );

    if (!queue.length) {
      return message.reply("✅ Add করার মতো Friend নেই।");
    }

    let success = 0;
    let failed = 0;

    for (const friend of queue) {
      try {
        await new Promise((resolve, reject) => {
          api.addUserToGroup(
            friend.userID,
            Reply.threadID,
            err => err ? reject(err) : resolve()
          );
        });

        success++;
      } catch (e) {
        failed++;
      }

      // Rate limiting
      await sleep(1200);
    }

    return message.reply(
      `👑 𝐒𝐀𝐉𝐔 𝐁𝐎𝐓\n` +
      `━━━━━━━━━━━━━━\n` +
      `✅ Added: ${success}\n` +
      `❌ Failed: ${failed}\n` +
      `👥 Total processed: ${success + failed}`
    );
  }
};
