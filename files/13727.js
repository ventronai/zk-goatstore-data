// code from goatstore
// api: https://store.agi.bd
const { config } = global.GoatBot;
const { writeFileSync } = require("fs-extra");
const moment = require("moment-timezone");

module.exports = {
  config: {
    name: "wl",
    version: "2.5",
    author: "𝐑𝐀𝐘𝐇𝐀𝐍-𝐒𝐀𝐁𝐁𝐈𝐑",
    countDown: 5,
    role: 2,
    category: "owner",
    shortDescription: "Manage whitelist",
    longDescription: "Manage whiteListIds - Only whitelisted users can use bot",
    guide: {
      en: "{pn} add <uid | @tag>\n{pn} remove <uid | @tag>\n{pn} list\n{pn} on / off"
    }
  },

  langs: {
    en: {
      added: "» 👑𝐑𝐀𝐘𝐇𝐀𝐍-𝐒𝐀𝐁𝐁𝐈𝐑👑\n───────────────\n» ✅ 𝐀𝐝𝐝𝐞𝐝:\n%1\n───────────────\n» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧",
      removed: "» 👑𝐑𝐀𝐘𝐇𝐀𝐍-𝐒𝐀𝐁𝐁𝐈𝐑👑\n───────────────\n» ✅ 𝐑𝐞𝐦𝐨𝐯𝐞𝐝:\n%1\n───────────────\n» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧",
      listAdmin: "» 👑𝐑𝐀𝐘𝐇𝐀𝐍-𝐒𝐀𝐁𝐁𝐈𝐑👑\n───────────────\n» 👑 𝐖𝐡𝐢𝐭𝐞𝐋𝐢𝐬𝐭 𝐔𝐬𝐞𝐫𝐬:\n%1\n───────────────\n» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧",
      missingIdAdd: "» ⚠️ UID বা Mention দাও বস!\nEx: wl add @tag",
      missingIdRemove: "» ⚠️ UID বা Mention দাও বস!\nEx: wl remove @tag",
      noUsers: "» ❌ কোনো WhiteList ইউজার নেই",
      guide: "» 📖 Guide:\n• wl add @tag - add\n• wl remove @tag - remove\n• wl list - see list\n• wl on/off - enable/disable"
    }
  },

  onStart: async function ({ message, args, usersData, event, getLang }) {
    const whiteList = config.whiteListMode.whiteListIds;

    switch (args[0]) {
      // ================= ADD =================
      case "add":
      case "-a": {
        if (!args[1] && Object.keys(event.mentions).length === 0 && !event.messageReply) {
          return message.reply(getLang("missingIdAdd"));
        }
        let uids = [];
        if (Object.keys(event.mentions).length > 0) uids = Object.keys(event.mentions);
        else if (event.messageReply) uids.push(event.messageReply.senderID);
        else uids = args.slice(1).filter(arg => !isNaN(arg));

        const added = [];
        for (const uid of uids) {
          if (!whiteList.includes(uid)) {
            whiteList.push(uid);
            added.push(uid);
          }
        }
        writeFileSync(global.client.dirConfig, JSON.stringify(config, null, 2));

        if (added.length === 0) return message.reply("» ⚠️ Already in whitelist");

        const names = await Promise.all(
          added.map(async uid => {
            const name = await usersData.getName(uid).catch(() => uid);
            return `• ${name} (${uid})`;
          })
        );
        return message.reply(getLang("added", names.join("\n")));
      }

      // ================= REMOVE =================
      case "remove":
      case "-r": {
        if (!args[1] && Object.keys(event.mentions).length === 0) {
          return message.reply(getLang("missingIdRemove"));
        }
        let uids = [];
        if (Object.keys(event.mentions).length > 0) uids = Object.keys(event.mentions);
        else uids = args.slice(1).filter(arg => !isNaN(arg));

        const removed = [];
        for (const uid of uids) {
          if (whiteList.includes(uid)) {
            whiteList.splice(whiteList.indexOf(uid), 1);
            removed.push(uid);
          }
        }
        writeFileSync(global.client.dirConfig, JSON.stringify(config, null, 2));

        if (removed.length === 0) return message.reply("» ⚠️ User not in whitelist");

        const names = await Promise.all(
          removed.map(async uid => {
            const name = await usersData.getName(uid).catch(() => uid);
            return `• ${name} (${uid})`;
          })
        );
        return message.reply(getLang("removed", names.join("\n")));
      }

      // ================= LIST =================
      case "list":
      case "-l": {
        if (whiteList.length === 0) return message.reply(getLang("noUsers"));
        const names = await Promise.all(
          whiteList.map(async uid => {
            const name = await usersData.getName(uid).catch(() => "Unknown");
            return `• ${name} (${uid})`;
          })
        );
        return message.reply(getLang("listAdmin", names.join("\n") || "Empty"));
      }

      // ================= ON =================
      case "on": {
        config.whiteListMode.enable = true;
        writeFileSync(global.client.dirConfig, JSON.stringify(config, null, 2));
        const time = moment().tz("Asia/Dhaka").format("hh:mm A");
        const date = moment().tz("Asia/Dhaka").format("DD MMMM YYYY");
        return message.reply(
          `👑 𝐑𝐀𝐘𝐇𝐀𝐍-𝐒𝐀𝐁𝐁𝐈𝐑 👑\n🔐 𝐖𝐇𝐈𝐓𝐄𝐋𝐈𝐒𝐓 𝐎𝐍\n───────────────\n🔒 এখন শুধু বস 𝐑𝐀𝐘𝐇𝐀𝐍-𝐒𝐀𝐁𝐁𝐈𝐑 বট ব্যবহার করতে পারবে\n\n📅 ${date}\n⏰ ${time}\n👑 𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧 𝗕𝗢𝗧`
        );
      }

      // ================= OFF =================
      case "off": {
        config.whiteListMode.enable = false;
        writeFileSync(global.client.dirConfig, JSON.stringify(config, null, 2));
        const time = moment().tz("Asia/Dhaka").format("hh:mm A");
        const date = moment().tz("Asia/Dhaka").format("DD MMMM YYYY");
        return message.reply(
          `👑 𝐑𝐀𝐘𝐇𝐀𝐍-𝐒𝐀𝐁𝐁𝐈𝐑 👑\n🌐 𝐖𝐇𝐈𝐓𝐄𝐋𝐈𝐒𝐓 𝐎𝐅𝐅\n───────────────\n🎉 এখন সবাই বট ব্যবহার করতে পারবে\n\n📅 ${date}\n⏰ ${time}\n👑 𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧 𝗕𝗢𝗧`
        );
      }

      default: {
        return message.reply(getLang("guide"));
      }
    }
  }
};