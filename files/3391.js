// code from goatstore
// api: https://store.agi.bd
// GoatBot v2 — BOT ID CONTROL PANEL
// Author: saju_islam

const OWNER_UID = "61595102226262";
const MAX_LIST = 20;

module.exports = {
  config: {
    name: "botidc",
    aliases: ["botcontrol", "botidcontrol"],
    version: "2.2.0",
    author: "saju_islam",
    countDown: 3,
    role: 0,
    category: "admin",
    guide: {
      en: "{pn} | {pn} fblist | {pn} pp (reply image) | {pn} bio <text> | {pn} info"
    }
  },

  onStart: async function ({ api, event, args, message }) {
    const threadID = event.threadID;
    const senderID = String(event.senderID);
    const action = String(args[0] || "").toLowerCase();

    if (senderID !== OWNER_UID) {
      return message.reply("⛔ Only the bot owner can use this command.");
    }

    // CONTROL PANEL
    if (!action) {
      return message.reply(
        "╭━━ 💗 BOT ID CONTROL PANEL ━━╮\n" +
        "┃ ♡ fblist - Show bot friends\n" +
        "┃ ♡ pp - Change profile picture\n" +
        "┃ ♡ bio - Change bot bio\n" +
        "┃ ♡ info - Show bot UID\n" +
        "╰━━━━━━━━━━━━━━━━━━━━━━╯\n\n" +
        "Examples:\n" +
        "botidc fblist\n" +
        "botidc pp (reply image)\n" +
        "botidc bio Hello everyone\n" +
        "botidc info\n\n" +
        "💗 Made for you, Saju Bby 🫶🏻😘"
      );
    }

    // BOT INFO
    if (action === "info") {
      return message.reply(
        "🤖 Bot UID: " + String(api.getCurrentUserID())
      );
    }

    // FRIEND LIST
    if (action === "fblist") {
      try {
        if (typeof api.getFriendsList !== "function") {
          return message.reply(
            "❌ Your FCA does not support getFriendsList()."
          );
        }

        const raw = await new Promise((resolve, reject) => {
          let finished = false;

          const timer = setTimeout(() => {
            if (finished) return;
            finished = true;
            reject(new Error("Friend list timeout"));
          }, 25000);

          const done = (...args) => {
            if (finished) return;
            finished = true;
            clearTimeout(timer);

            // Support common callback formats
            if (args.length >= 2) {
              if (args[0]) return reject(args[0]);
              return resolve(args[1]);
            }

            const value = args[0];

            if (value instanceof Error) return reject(value);
            resolve(value);
          };

          try {
            const result = api.getFriendsList(done);

            if (result && typeof result.then === "function") {
              result.then(done, reject);
            }
          } catch (err) {
            reject(err);
          }
        });

        // Different FCA versions return different structures
        let friends = [];

        if (Array.isArray(raw)) {
          friends = raw;
        } else if (Array.isArray(raw?.friends)) {
          friends = raw.friends;
        } else if (Array.isArray(raw?.data)) {
          friends = raw.data;
        } else if (Array.isArray(raw?.result)) {
          friends = raw.result;
        }

        if (!friends.length) {
          console.log("[BOTIDC] Friend list response:", raw);

          return message.reply(
            "🥹💔 Friend list is empty or FCA returned an unsupported format.\n\n" +
            "Please check your bot console for [BOTIDC] Friend list response."
          );
        }

        // Normalize friend IDs and names
        const normalized = [];
        const seen = new Set();
        const botID = String(api.getCurrentUserID());

        for (const user of friends) {
          if (!user || typeof user !== "object") continue;

          const id = String(
            user.userID ??
            user.id ??
            user.uid ??
            user.ID ??
            ""
          );

          const name = String(
            user.fullName ??
            user.name ??
            user.displayName ??
            user.firstName ??
            "Unknown Member"
          );

          if (!id || id === botID || seen.has(id)) continue;

          seen.add(id);
          normalized.push({ id, name });
        }

        if (!normalized.length) {
          console.log("[BOTIDC] Unsupported friend fields:", friends.slice(0, 3));

          return message.reply(
            "🥹💔 Friends were returned, but their IDs could not be recognized.\n" +
            "Please check the [BOTIDC] console output."
          );
        }

        // Get current group members
        const info = await new Promise((resolve, reject) => {
          api.getThreadInfo(threadID, (err, data) => {
            if (err) return reject(err);
            resolve(data || {});
          });
        });

        const members = new Set(
          (info.participantIDs || []).map(String)
        );

        // Keep all friends; do not remove existing group members
        const selected = normalized.slice(0, MAX_LIST).map(user => ({
          ...user,
          alreadyInGroup: members.has(user.id)
        }));

        let output = "╭━━ 💗 BOT FRIEND LIST 💗 ━━╮\n\n";

        selected.forEach((user, index) => {
          output +=
            `${index + 1}. ${user.name}\n` +
            `   ${user.alreadyInGroup ? "💚 Already in group" : "✨ Available"}\n`;
        });

        output +=
          "\n╰━━━━━━━━━━━━━━━━━━╯\n" +
          `💕 Showing: ${selected.length}/${normalized.length}\n` +
          `👥 Group members: ${members.size}\n\n` +
          "🫶🏻 Reply with a number to select a friend, bby 😘";

        return message.reply(output, (err, sent) => {
          if (err || !sent?.messageID) {
            console.error("[BOTIDC] Reply registration failed:", err);
            return;
          }

          if (!global.GoatBot) global.GoatBot = {};
          if (!global.GoatBot.onReply) {
            global.GoatBot.onReply = new Map();
          }

          global.GoatBot.onReply.set(sent.messageID, {
            commandName: "botidc",
            author: OWNER_UID,
            threadID: String(threadID),
            friends: selected
          });
        });

      } catch (err) {
        console.error("[BOTIDC FRIEND LIST]", err);

        return message.reply(
          "🥹💔 𝑺𝒂𝒋𝒖 𝑩𝒃𝒚, I couldn't load the friend list. Check FCA support. 🫶🏻"
        );
      }
    }

    // CHANGE BIO
    if (action === "bio") {
      const bio = args.slice(1).join(" ").trim();

      if (!bio) {
        return message.reply("Usage: botidc bio Your new bio");
      }

      if (typeof api.changeBio !== "function") {
        return message.reply("❌ FCA does not support changeBio().");
      }

      try {
        await new Promise((resolve, reject) => {
          api.changeBio(bio, err => err ? reject(err) : resolve());
        });

        return message.reply(
          "💗✨ Bio change request completed, bby! 🫶🏻😘"
        );
      } catch (err) {
        console.error("[BOTIDC BIO]", err);
        return message.reply("❌ Bio change failed.");
      }
    }

    // CHANGE PROFILE PICTURE
    if (action === "pp") {
      const attachments = event.messageReply?.attachments || [];
      const attachment = attachments.find(item =>
        item &&
        ["photo", "animated_image"].includes(item.type) &&
        item.url
      );

      if (!attachment) {
        return message.reply(
          "💗 Reply to an image with: botidc pp"
        );
      }

      if (typeof api.changeAvatar !== "function") {
        return message.reply("❌ FCA does not support changeAvatar().");
      }

      try {
        const stream = await global.utils.getStreamFromURL(
          attachment.url
        );

        await new Promise((resolve, reject) => {
          api.changeAvatar(stream, err => err ? reject(err) : resolve());
        });

        return message.reply(
          "💗✨ Profile picture change request completed, bby! 🫶🏻😘"
        );
      } catch (err) {
        console.error("[BOTIDC AVATAR]", err);
        return message.reply("❌ Profile picture change failed.");
      }
    }

    return message.reply(
      "❌ Unknown option. Type botidc to see the panel."
    );
  },

  // FRIEND LIST REPLY
  onReply: async function ({ api, event, Reply, message }) {
    if (!Reply || String(event.senderID) !== OWNER_UID) return;

    if (String(event.threadID) !== String(Reply.threadID)) return;

    const choice = String(event.body || "").trim();

    if (!/^\d+$/.test(choice)) {
      return message.reply("💗 Reply with a number from the list, bby.");
    }

    const friend = Reply.friends?.[Number(choice) - 1];

    if (!friend) {
      return message.reply("❌ Invalid number.");
    }

    try {
      const info = await new Promise((resolve, reject) => {
        api.getThreadInfo(event.threadID, (err, data) => {
          if (err) return reject(err);
          resolve(data || {});
        });
      });

      const members = (info.participantIDs || []).map(String);

      if (members.includes(String(friend.id))) {
        return message.reply(
          "💚 This friend is already in the group, bby."
        );
      }

      const botID = String(api.getCurrentUserID());

      const admins = (info.adminIDs || []).map(item =>
        String(typeof item === "object" ? item.id : item)
      );

      if (!admins.includes(botID)) {
        return message.reply(
          "❌ Bot must be a group admin to add members."
        );
      }

      await new Promise((resolve, reject) => {
        api.addUserToGroup(friend.id, event.threadID, err =>
          err ? reject(err) : resolve()
        );
      });

      return message.reply(
        "💗✨ Add request sent, bby! 🫶🏻😘\n\n" +
        `💕 Name: ${friend.name}\n` +
        `🆔 UID: ${friend.id}`
      );

    } catch (err) {
      console.error("[BOTIDC ADD FRIEND]", err);

      return message.reply(
        "🥹💔 I couldn't add this friend. Privacy restrictions or FCA compatibility may be the cause."
      );
    }
  }
};
