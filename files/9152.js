// code from goatstore
// api: https://store.agi.bd
const fs = require("fs-extra");
const path = require("path");
const https = require("https");
const { utils } = global;

const BRAND = "🪶 Aʀɪʏᴀɴ ➝ 🌷🩶💋";
const GIF_URL = "https://i.imgur.com/GjdUc72.gif";
const PROFILE = "https://m.me/mohammadariyan404";

// হেল্পার ফাংশন: জিআইএফ ফাইল ডাউনলোড করার জন্য
function downloadGif(url, destination) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(destination);

    https.get(url, response => {
      if (response.statusCode !== 200) {
        file.close();
        fs.remove(destination);
        return reject(new Error("GIF download failed"));
      }

      response.pipe(file);
      file.on("finish", () => file.close(resolve));
    }).on("error", error => {
      file.close();
      fs.remove(destination);
      reject(error);
    });
  });
}

module.exports = {
	config: {
		name: "prefix",
		version: "2.3",
		author: "ARIYAN",
		countDown: 5,
		role: 0,
		description: "Cute premium prefix management system",
		category: "config",
		guide: {
			en:
				"🌷 {pn} <new prefix>\n" +
				"╰ Change group prefix\n\n" +
				"🌐 {pn} <new prefix> -g\n" +
				"╰ Change global prefix (Admin only)\n\n" +
				"🩶 {pn} reset\n" +
				"╰ Reset group prefix\n\n" +
				"💌 Type: prefix"
		}
	},

	langs: {
		en: {
			reset:
				"╭───〔 🌷 PREFIX RESET 〕───╮\n" +
				"│\n" +
				"│ ✅ Prefix reset successfully!\n" +
				"│ 🌐 Default: %1\n" +
				"│\n" +
				"╰────────────────╯\n\n" +
				BRAND,

			onlyAdmin:
				"🥺 Only bot admins can change the global prefix!",

			confirmGlobal:
				"╭───〔 🌐 GLOBAL PREFIX 〕───╮\n" +
				"│\n" +
				"│ 💗 New prefix: %1\n" +
				"│\n" +
				"│ React to confirm this change.\n" +
				"╰────────────────╯",

			confirmThisThread:
				"╭───〔 🌷 GROUP PREFIX 〕───╮\n" +
				"│\n" +
				"│ 🩶 New prefix: %1\n" +
				"│\n" +
				"│ React to confirm this change.\n" +
				"╰────────────────╯",

			successGlobal:
				"╭───〔 🌐 SUCCESS 〕───╮\n" +
				"│\n" +
				"│ 💗 Global prefix updated!\n" +
				"│ ✨ New prefix: %1\n" +
				"╰────────────────╯\n\n" +
				BRAND,

			successThisThread:
				"╭───〔 🌷 SUCCESS 〕───╮\n" +
				"│\n" +
				"│ 🩶 Group prefix updated!\n" +
				"│ ✨ New prefix: %1\n" +
				"╰────────────────╯\n\n" +
				BRAND,

			myPrefix:
				"╭───〔 🌷 PREFIX INFORMATION 〕───╮\n" +
				"│\n" +
				"│ 🪶 𝐁𝐫𝐚𝐧𝐝: Aʀɪʏᴀɴ\n" +
				"│ 🌐 𝐆𝐥𝐨𝐛𝐚𝐥: %1\n" +
				"│ 🛸 𝐆𝐫𝐨𝐮𝐩: %2\n" +
				"│\n" +
				"╰────────────────────╯\n\n" +
				"💌 𝐂𝐎𝐍𝐍𝐄𝐂𝐓 𝐖𝐈𝐓𝐇 𝐌𝐄\n" +
				"🌷 " + PROFILE + "\n\n" +
				BRAND
		}
	},

	onStart: async function ({
		message, role, args,
		commandName, event,
		threadsData, getLang
	}) {
		if (!args[0])
			return message.SyntaxError();

		if (args[0].toLowerCase() === "reset") {
			await threadsData.set(
				event.threadID,
				null,
				"data.prefix"
			);

			return message.reply(
				getLang("reset", global.GoatBot.config.prefix)
			);
		}

		const newPrefix = args[0];

		const setGlobal =
			args[1]?.toLowerCase() === "-g" ||
			args[1]?.toLowerCase() === "-ɢ";

		if (setGlobal && role < 2)
			return message.reply(getLang("onlyAdmin"));

		const confirmationMsg = setGlobal
			? getLang("confirmGlobal", newPrefix)
			: getLang("confirmThisThread", newPrefix);

		const formSet = {
			commandName,
			author: event.senderID,
			newPrefix,
			setGlobal
		};

		return message.reply(confirmationMsg, (err, info) => {
			if (err || !info) return;

			formSet.messageID = info.messageID;

			global.GoatBot.onReaction.set(
				info.messageID,
				formSet
			);
		});
	},

	onReaction: async function ({
		message, threadsData,
		event, Reaction, getLang
	}) {
		const { author, newPrefix, setGlobal } = Reaction;

		if (event.userID !== author)
			return;

		if (setGlobal) {
			global.GoatBot.config.prefix = newPrefix;

			fs.writeFileSync(
				global.client.dirConfig,
				JSON.stringify(
					global.GoatBot.config,
					null,
					2
				)
			);

			return message.reply(
				getLang("successGlobal", newPrefix)
			);
		}

		await threadsData.set(
			event.threadID,
			newPrefix,
			"data.prefix"
		);

		return message.reply(
			getLang("successThisThread", newPrefix)
		);
	},

	onChat: async function ({
		event, message, getLang
	}) {
		if (
			event.body &&
			event.body.trim().toLowerCase() === "prefix"
		) {
			const threadPrefix =
				utils.getPrefix(event.threadID);

			const textBody = getLang(
				"myPrefix",
				global.GoatBot.config.prefix,
				threadPrefix
			);

			const cacheFolder = path.join(__dirname, "cache");
			const filePath = path.join(cacheFolder, "prefix_anim.gif");

			try {
				await fs.ensureDir(cacheFolder);

				if (!(await fs.pathExists(filePath))) {
					await downloadGif(GIF_URL, filePath);
				}

				return message.reply({
					body: textBody,
					attachment: fs.createReadStream(filePath)
				});
			}
			catch (err) {
				console.error("[PREFIX GIF ERROR - Fallback to text]", err);
				return message.reply(textBody);
			}
		}
	}
};
